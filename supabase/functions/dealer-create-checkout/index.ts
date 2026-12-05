// Dealer multi-step checkout: handles "Pay Now" (Stripe) and "Add to Invoice" (direct insert).
// Either path produces a single row in `customers` tagged with dealer_id + purchase_source='dealer'.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import Stripe from 'https://esm.sh/stripe@14.21.0?target=denonext';
import { validateAnnualPlan } from '../_shared/dealerAnnualValidation.ts';
import { calculateDealerPromo } from '../_shared/dealerPromoValidation.ts';
import { dealerCheckoutState } from '../_shared/dealerCheckoutState.ts';
import { normalizeCheckoutEmail, normalizeCheckoutPlate, dealerCheckoutReuseError, dealerFreeCheckoutReuseError, type DealerEarlierCardSession } from '../_shared/dealerCheckoutDuplicate.ts';
import { displayWarrantyPlanName } from '../_shared/warrantyPlanDisplay.ts';
import { dealerQuoteStatusForMethod, notifyDealerSale, syncDealerSale } from '../_shared/dealerSaleFulfilment.ts';
import { dealerStripeSecret, dealerUsesEmbeddedStripe } from '../_shared/dealerStripeMode.ts';
import { trackDealerCheckoutKlaviyo } from '../_shared/klaviyoDealer.ts';
import { dealerQuoteCheckoutError } from '../_shared/dealerQuoteStatus.ts';
import { waitForDealerFreeNotification } from '../_shared/dealerFreeNotification.ts';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { isRelaunchPaused, RELAUNCH_DEALER_MESSAGE, SALES_PAUSED_CODE } from '../_shared/relaunchPause.ts';

interface VehiclePayload {
  reg: string;
  make?: string;
  model?: string;
  year?: string;
  mileage?: string;
  fuel_type?: string;
  fuelType?: string;
  transmission?: string;
}

interface CustomerPayload {
  name: string;
  email: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  town: string;
  postcode: string;
}

interface PlanPayload {
  plan_type: 'basic' | 'gold' | 'platinum';
  duration_months: number;
  retail_price: number;
  dealer_price: number;
  claim_limit?: number;
  excess?: number;
  labour_rate?: number;
  product_id?: string;
  pricing_version?: string;
  boost?: boolean;
}

interface RequestBody {
  quote_id?: string;
  dealer_id: string;
  payment_method: 'pay_now' | 'invoice' | 'worldpay' | 'intro_free';
  vehicle: VehiclePayload;
  customer: CustomerPayload;
  plan: PlanPayload;
  discount_pct: number;
  promo_code?: string;
  preview_only?: boolean;
  expected_free?: boolean;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');
    if (!SUPABASE_URL || !SERVICE_KEY || !ANON_KEY) throw new Error('Checkout configuration unavailable.');

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Validate the calling user
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body: RequestBody = await req.json();
    const { quote_id, dealer_id, payment_method, vehicle, customer, plan, discount_pct } = body;
    const assisted = Boolean(customer?.address_line2?.startsWith('[Pending: Panda Protect to complete via '));

    // Basic validation
    if (!dealer_id || !payment_method || !vehicle?.reg || !customer || (!customer.email && !assisted) || !plan?.plan_type) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (!['pay_now', 'invoice', 'worldpay', 'intro_free'].includes(payment_method)) {
      return new Response(JSON.stringify({ error: 'Invalid payment_method' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify dealer belongs to this user
    const adminClient = createClient(SUPABASE_URL, SERVICE_KEY);
    const { data: dealer, error: dealerErr } = await adminClient
      .from('dealers')
      .select('id, user_id, company_name, email, name, first_name, last_name, phone, status, is_test')
      .eq('id', dealer_id)
      .maybeSingle();

    if (dealerErr || !dealer || dealer.user_id !== user.id || dealer.status !== 'active') {
      return new Response(JSON.stringify({ error: 'Dealer not authorized' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Relaunch pause: no new warranty (paid, invoiced or free) is started while it is on.
    if (await isRelaunchPaused(adminClient)) {
      return new Response(JSON.stringify({ error: RELAUNCH_DEALER_MESSAGE, code: SALES_PAUSED_CODE }), {
        status: 409,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // A stale tab must not attach another payment/customer to an already issued quote.
    if (quote_id) {
      const { data: quote, error: quoteError } = await adminClient.from('dealer_quotes')
        .select('status, paid_at').eq('id', quote_id).eq('dealer_id', dealer.id).maybeSingle();
      if (quoteError) throw new Error('Your quote status could not be checked. Please try again.');
      const processedError = dealerQuoteCheckoutError(quote);
      if (processedError) return new Response(JSON.stringify({ error: processedError }), {
        status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let STRIPE_KEY: string | undefined;

    if (plan.pricing_version === 'annual-v1') {
      const { data: config } = await adminClient.from('dealer_admin_plans').select('pricing_matrix, coverage_details')
        .eq('id', plan.product_id || '').eq('is_active', true).single();
      const matrix = config?.pricing_matrix;
      const product = matrix?.brand === 'pandaprotect' ? matrix.terms?.find((p: { months: number }) => p.months === plan.duration_months) : undefined;
      const coverClaim = Number(config?.coverage_details?.claim);
      const validation = validateAnnualPlan(plan, product, { claim: Number.isFinite(coverClaim) && coverClaim > 0 ? coverClaim : undefined, boost: matrix?.boost ?? null });
      if (validation) return new Response(JSON.stringify({ error: validation }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    } else if (plan.duration_months === 48) {
      return new Response(JSON.stringify({ error: 'Four-year warranty sales are awaiting approval.' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const { data: bogofRemaining, error: bogofError } = await adminClient.rpc('dealer_bogof_remaining', { p_dealer_id: dealer.id });
    if (bogofError) throw new Error('Unable to verify the free warranty offer. Please try again.');
    const introFreeAvailable = Number(bogofRemaining || 0) > 0 && plan.duration_months >= 1 && plan.duration_months <= 36;
    if ((payment_method === 'intro_free' && !introFreeAvailable) || (body.expected_free !== undefined && (typeof body.expected_free !== 'boolean' || body.expected_free !== introFreeAvailable))) {
      return new Response(JSON.stringify({ error: 'Your trade benefits have changed. Check them again before continuing; no warranty was issued and no payment was taken.', code: 'FREE_OFFER_CHANGED' }), {
        status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!introFreeAvailable && dealer.is_test && payment_method === 'worldpay') throw new Error('Use test card checkout for a test dealer account.');

    const promoCode = String(body.promo_code || '').trim().toUpperCase();
    let promo: { code: string; discount_amount: number; total: number; redemption_id?: string } | null = null;
    if (promoCode && !introFreeAvailable) {
      // Discounts can only use a server-validated product price; legacy caller totals are not eligible.
      if (plan.pricing_version !== 'annual-v1') throw new Error('Refresh your quote to apply a promo code to the current warranty pricing.');
      if (payment_method === 'worldpay') throw new Error('Promo codes are available for card or dealer account checkout.');
      const { data: settings, error: settingsError } = await adminClient.from('dealer_admin_discount_codes').select('*').eq('code', promoCode).maybeSingle();
      if (settingsError || !settings) throw new Error('Promo code is unavailable.');
      calculateDealerPromo(plan.dealer_price, settings);
      const { data, error } = await adminClient.rpc('dealer_promo_amount', { p_code: promoCode, p_dealer_id: dealer.id, p_base: plan.dealer_price });
      if (error) throw new Error(error.message);
      promo = data;
    }
    if (body.preview_only) return new Response(JSON.stringify(introFreeAvailable
      ? { code: 'BOGOF FREE', discount_amount: plan.dealer_price, total: 0, intro_free: true }
      : promo || { total: plan.dealer_price, discount_amount: 0, intro_free: false }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    const { data: latestTerms } = await adminClient.from('dealer_trade_terms_versions')
      .select('version').order('created_at', { ascending: false }).limit(1).maybeSingle();
    const currentTermsVersion = latestTerms?.version || '2026-11-15-v1';
    const { data: termsAcceptance, error: termsError } = await adminClient.from('dealer_trade_terms_acceptances')
      .select('dealer_id').eq('dealer_id', dealer.id).eq('terms_version', currentTermsVersion).maybeSingle();
    if (termsError) throw new Error('Unable to verify trade terms acceptance. Please try again.');
    if (!termsAcceptance) {
      return new Response(JSON.stringify({ error: 'Please review and accept the Trade Terms & Conditions before issuing this warranty.', code: 'TRADE_TERMS_REQUIRED' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (payment_method === 'invoice' && !introFreeAvailable) {
      const { data: eligible, error } = await userClient.rpc('get_dealer_paylater_eligibility', { p_dealer_id: dealer.id });
      if (error || !eligible?.eligible) throw new Error('Dealer account billing is unavailable. Please pay by card.');
    }
    const payable = introFreeAvailable ? 0 : promo?.total ?? plan.dealer_price;
    // The legacy `gold` code is retained for pricing and metadata, but the product is Platinum everywhere customers see it.
    const planDisplayName = displayWarrantyPlanName(plan.plan_type).toUpperCase();

    // Build the customer row payload (shared by both paths)
    const now = new Date();
    const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    const customerRow = {
      name: customer.name,
      email: normalizeCheckoutEmail(customer.email),
      phone: customer.phone,
      first_name: customer.name.split(' ')[0] || customer.name,
      last_name: customer.name.split(' ').slice(1).join(' ') || null,
      street: customer.address_line1,
      building_name: customer.address_line2 || null,
      town: customer.town,
      postcode: customer.postcode.toUpperCase(),
      country: 'United Kingdom',
      registration_plate: normalizeCheckoutPlate(vehicle.reg),
      vehicle_make: vehicle.make || null,
      vehicle_model: vehicle.model || null,
      vehicle_year: vehicle.year || null,
      vehicle_fuel_type: vehicle.fuel_type || vehicle.fuelType || null,
      vehicle_transmission: vehicle.transmission || null,
      mileage: vehicle.mileage ? parseInt(vehicle.mileage, 10) : null,
      plan_type: plan.plan_type,
      payment_type: String(plan.duration_months),
      claim_limit: Number.isFinite(Number(plan.claim_limit)) && plan.claim_limit ? Number(plan.claim_limit) : null,
      voluntary_excess: Number.isFinite(Number(plan.excess)) && plan.excess != null ? Number(plan.excess) : null,
      labour_rate: Number.isFinite(Number(plan.labour_rate)) && plan.labour_rate ? Number(plan.labour_rate) : null,
      final_amount: payable,
      original_amount: introFreeAvailable ? plan.dealer_price : plan.retail_price,
      discount_amount: introFreeAvailable ? plan.dealer_price : +(plan.retail_price - payable).toFixed(2),
      discount_code: introFreeAvailable ? 'BOGOF FREE' : promo?.code || null,
      ...dealerCheckoutState(introFreeAvailable || payment_method === 'intro_free' ? 'pay_now' : payment_method),
      purchase_source: 'dealer',
      dealer_id: dealer.id,
      signup_date: startDate.toISOString(),
      is_manual_entry: false,
      brand: 'pandaprotect',
      is_test: dealer.is_test === true,
    } as Record<string, unknown>;

    // Helper: upsert dealer customer row by (email, registration_plate) for this dealer.
    // Reuses an existing dealer-owned pending row instead of failing on the unique index.
    const findExistingCustomer = async () => {
      // Match the database's global normalized key, then enforce ownership before reuse.
      const emailPattern = (customerRow.email as string).replace(/[\\%_]/g, '\\$&');
      const platePattern = (customerRow.registration_plate as string).replace(/[\\%_]/g, '\\$&').split('').join('%');
      const { data, error } = await adminClient
        .from('customers')
        .select('id, email, registration_plate, payment_status, dealer_id, brand, purchase_source, payment_verified, stripe_session_id')
        .ilike('email', emailPattern)
        .ilike('registration_plate', `%${platePattern}%`)
        .in('status', ['Active', 'Pending', 'active', 'pending'])
        .or('is_deleted.is.null,is_deleted.eq.false');
      if (error) throw new Error('Unable to check the existing warranty record. Please try again.');
      return data?.find(row => normalizeCheckoutEmail(row.email || '') === customerRow.email && normalizeCheckoutPlate(row.registration_plate || '') === customerRow.registration_plate);
    };

    const upsertDealerCustomer = async (retry = true): Promise<{ id: string } | { error: { message: string } }> => {
      const existing = await findExistingCustomer();

      if (existing?.id) {
        const reuseError = dealerCheckoutReuseError(existing, dealer.id);
        if (reuseError) return { error: { message: reuseError } };
        if (existing.stripe_session_id && STRIPE_KEY) {
          const previous = new Stripe(STRIPE_KEY, { apiVersion: '2024-11-20.acacia' });
          const session = await previous.checkout.sessions.retrieve(existing.stripe_session_id);
          if (session.status === 'complete') return { error: { message: 'Payment already completed. Open the existing warranty.' } } as const;
          if (session.status === 'open') await previous.checkout.sessions.expire(session.id);
          await adminClient.from('dealer_promo_redemptions').update({ status: 'cancelled' }).eq('stripe_session_id', session.id).eq('status', 'reserved');
        }
        const { error: updErr } = await adminClient
          .from('customers')
          .update(customerRow)
          .eq('id', existing.id);
        if (updErr) return { error: updErr } as const;
        return { id: existing.id } as const;
      }

      const { data: inserted, error: insertErr } = await adminClient
        .from('customers')
        .insert(customerRow)
        .select('id')
        .single();
      if (insertErr?.code === '23505' && retry) return upsertDealerCustomer(false);
      if (insertErr) return { error: { message: insertErr.code === '23505' ? 'This warranty is being processed. Please wait a moment and try again.' : insertErr.message } };
      return { id: inserted.id } as const;
    };

    const notifyDealer = async (customerId: string, kind: 'invoice' | 'paid') => {
      try {
        await notifyDealerSale(adminClient, customerId, kind);
      } catch (e) {
        console.error('dealer-warranty-email notify failed', e);
      }
    };

    const reservePromo = async (customerId: string) => {
      if (!promo) return null;
      const { data, error } = await adminClient.rpc('dealer_promo_amount', { p_code: promoCode, p_dealer_id: dealer.id, p_base: plan.dealer_price, p_customer_id: customerId });
      if (error) throw new Error(error.message);
      if (Number(data.total) !== payable) {
        await adminClient.from('dealer_promo_redemptions').update({ status: 'cancelled' }).eq('id', data.redemption_id);
        throw new Error('Promo code changed. Please apply it again.');
      }
      return data.redemption_id as string;
    };

    // Customer, free slot, quote, warranty and portal policy commit atomically.
    if (introFreeAvailable) {
      // No card session is created for free cover. An earlier card attempt, if present,
      // must be safely closed before its pending customer can be reused atomically.
      const existing = await findExistingCustomer();
      if (existing) {
        let session: DealerEarlierCardSession = 'none';
        if (existing.stripe_session_id && !dealerCheckoutReuseError(existing, dealer.id)) {
          try {
            const previous = new Stripe(dealerStripeSecret(dealer.is_test, name => Deno.env.get(name)), { apiVersion: '2024-11-20.acacia' });
            const found = await previous.checkout.sessions.retrieve(existing.stripe_session_id);
            session = found.status === 'complete' ? 'complete' : found.status === 'expired' ? 'expired' : 'unknown';
            if (found.status === 'open') {
              const expired = await previous.checkout.sessions.expire(found.id);
              session = expired.status === 'expired' ? 'expired' : 'unknown';
            }
          } catch (e) {
            console.error('Earlier card checkout could not be checked before free issuance', e);
            session = 'unknown';
          }
        }
        const blocked = dealerFreeCheckoutReuseError(existing, dealer.id, session);
        if (blocked) return new Response(JSON.stringify({ error: blocked, code: 'FREE_ISSUE_FAILED' }), {
          status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
        // Service-only metadata: never copied from the caller's request. The RPC
        // locks and rechecks the pending row before reusing it, preserving it on failure.
        customerRow._reuse_customer_id = existing.id;
        customerRow._expired_stripe_session_id = existing.stripe_session_id || null;
      }
      const { data: issued, error: issueError } = await adminClient.rpc('issue_dealer_intro_free', {
        p_dealer_id: dealer.id,
        p_dealer_quote_id: quote_id || null,
        p_duration_months: plan.duration_months,
        p_original_amount: plan.dealer_price,
        p_customer: customerRow,
      });
      if (issueError || !issued?.customer_id) {
        console.error('Atomic free warranty issuance failed', issueError);
        const changed = issueError?.message?.includes('No free warranty available');
        return new Response(JSON.stringify({
          error: changed ? 'Your trade benefits have changed. Check them again before continuing; no warranty was issued and no payment was taken.'
            : issueError?.code === '23505' ? 'A warranty record already exists for this customer and vehicle. Open your warranties before trying again.'
              : 'Your free warranty could not be activated. No new warranty was issued or free entitlement used. Try again or contact dealer support.',
          code: changed ? 'FREE_OFFER_CHANGED' : 'FREE_ISSUE_FAILED',
        }), { status: changed || issueError?.code === '23505' ? 409 : 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      const runtime = (globalThis as unknown as { EdgeRuntime?: { waitUntil(task: Promise<unknown>): void } }).EdgeRuntime;
      const email = await waitForDealerFreeNotification(
        notifyDealerSale(adminClient, issued.customer_id, 'paid'),
        runtime ? task => runtime.waitUntil(task) : undefined,
      );
      return new Response(JSON.stringify({ customer_id: issued.customer_id, method: 'intro_free', intro_pending_approval: false, intro_free_slot: issued.slot, total: 0, email }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Free activation needs no Stripe configuration or card session.
    STRIPE_KEY = payment_method === 'pay_now' ? dealerStripeSecret(dealer.is_test, name => Deno.env.get(name)) : undefined;

    // === INVOICE PATH ===
    if (payment_method === 'invoice') {
      const existing = await findExistingCustomer();
      if (existing) {
        const reuseError = dealerCheckoutReuseError(existing, dealer.id);
        throw new Error(reuseError || 'An unpaid card checkout already exists for this quote. Complete the card payment or contact Panda Protect to change the billing method.');
      }
      // Reserve before issuance, then record this issued invoice as a completed use.
      const invoiceCustomerId = crypto.randomUUID();
      const redemptionId = await reservePromo(invoiceCustomerId);
      const { error: invoiceError } = await adminClient.from('customers').insert({ ...customerRow, id: invoiceCustomerId });
      if (invoiceError) {
        if (redemptionId) await adminClient.from('dealer_promo_redemptions').update({ status: 'cancelled' }).eq('id', redemptionId);
        throw new Error(invoiceError.code === '23505' ? 'A warranty record already exists for this customer and vehicle. Please refresh and review the existing warranty.' : invoiceError.message);
      }
      if (redemptionId) {
        const invoiceKey = `invoice:${invoiceCustomerId}`;
        const { error: linkError } = await adminClient.from('dealer_promo_redemptions').update({ stripe_session_id: invoiceKey }).eq('id', redemptionId);
        if (linkError) throw new Error(linkError.message);
        const { error } = await adminClient.rpc('complete_dealer_promo', { p_redemption_id: redemptionId, p_session_id: invoiceKey, p_amount: payable });
        if (error) throw new Error(error.message);
      }
      await syncDealerSale(adminClient, { customerId: invoiceCustomerId, quoteId: quote_id, stripeSessionId: `invoice:${invoiceCustomerId}`, quoteStatus: dealerQuoteStatusForMethod('invoice') });
      await notifyDealer(invoiceCustomerId, 'invoice');
      return new Response(JSON.stringify({ customer_id: invoiceCustomerId, method: 'invoice' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // === WORLDPAY PATH: create the pending customer row, frontend then opens the Worldpay page ===
    if (payment_method === 'worldpay') {
      const result = await upsertDealerCustomer();
      if ('error' in result) {
        console.error('Worldpay pending upsert error', result.error);
        return new Response(JSON.stringify({ error: result.error.message }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ customer_id: result.id, method: 'worldpay' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // === PAY NOW PATH (Stripe) ===
    if (!STRIPE_KEY) {
      return new Response(
        JSON.stringify({ error: 'Stripe is not configured. Add STRIPE_SECRET_KEY to enable Pay Now.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const stripe = new Stripe(STRIPE_KEY, { apiVersion: '2024-11-20.acacia' });

    // Upsert dealer customer row (handles re-attempts after a cancelled checkout)
    const result = await upsertDealerCustomer();
    if ('error' in result) {
      console.error('Pending customer upsert error', result.error);
      return new Response(JSON.stringify({ error: result.error.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const pendingCustomerId = result.id;
    const redemptionId = await reservePromo(pendingCustomerId);

    const origin = req.headers.get('origin') || 'https://www.pandaprotect.co.uk';
    const embedded = dealerUsesEmbeddedStripe(dealer.is_test, (body as { embedded?: boolean }).embedded === true);
    const returnUrl = `${origin}/dealer-portal/quote/confirmation?id=${pendingCustomerId}&method=pay_now&session_id={CHECKOUT_SESSION_ID}`;
    let session;
    try {
    session = await stripe.checkout.sessions.create({
      mode: 'payment',
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
      ...(embedded ? { ui_mode: 'embedded' as const, return_url: returnUrl } : { success_url: returnUrl, cancel_url: `${origin}/dealer-portal/quote/checkout` }),
      payment_method_types: ['card'],
      customer_email: dealer.email,
      line_items: [
        {
          price_data: {
            currency: 'gbp',
            product_data: {
              name: `Dealer Warranty · ${planDisplayName} · ${plan.duration_months}mo`,
              description: assisted ? `${vehicle.reg} · Panda Protect to complete customer details` : `${vehicle.reg} for ${customer.name}`,
            },
            unit_amount: Math.round(payable * 100),
          },
          quantity: 1,
        },
      ],
      metadata: {
        source: 'dealer_journey',
        dealer_quote_id: quote_id || '',
        dealer_id: dealer.id,
        customer_id: pendingCustomerId,
        plan_type: plan.plan_type,
        plan_id: plan.plan_type,
        duration_months: String(plan.duration_months),
        purchase_source: 'dealer',
        discount_pct: String(discount_pct),
        promo_redemption_id: redemptionId || '',
        dealer_promo_code: promo?.code || '',
        dealer_base_amount: String(plan.dealer_price),
        dealer_final_amount: String(payable),
        is_test: String(dealer.is_test === true),
      },
    });
    } catch (error) {
      if (redemptionId) await adminClient.from('dealer_promo_redemptions').update({ status: 'cancelled' }).eq('id', redemptionId);
      throw error;
    }
    const { error: sessionError } = await adminClient.from('customers').update({ stripe_session_id: session.id }).eq('id', pendingCustomerId);
    if (sessionError) { await stripe.checkout.sessions.expire(session.id); throw new Error(sessionError.message); }
    if (redemptionId) {
      const { error } = await adminClient.from('dealer_promo_redemptions').update({ stripe_session_id: session.id }).eq('id', redemptionId);
      if (error) { await stripe.checkout.sessions.expire(session.id); throw new Error(error.message); }
    }

    // Klaviyo "Started Checkout" (fire-and-forget; test dealers are skipped).
    trackDealerCheckoutKlaviyo(dealer, {
      sessionId: session.id,
      customerId: pendingCustomerId,
      amount: payable,
      planType: plan.plan_type,
      coverMonths: plan.duration_months,
      vehicleReg: vehicle.reg,
    });

    return new Response(
      JSON.stringify({
        checkout_url: session.url,
        client_secret: session.client_secret,
        customer_id: pendingCustomerId,
        session_id: session.id,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err: any) {
    console.error('dealer-create-checkout error', err);
    return new Response(JSON.stringify({ error: err?.message || 'Internal error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
