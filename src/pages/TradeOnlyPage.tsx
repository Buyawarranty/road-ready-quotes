import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  Check,
  ChevronDown,
  ArrowRight,
  Mail,
  Phone,
  Shield,
  TrendingUp,
  HandshakeIcon,
  Zap,
  PoundSterling,
  Wrench,
} from 'lucide-react';
import { DealerPublicHeader } from '@/components/dealer/DealerPublicHeader';
import { Button } from '@/components/ui/button';
import { PANDA_CONTACT_EMAIL, PANDA_CONTACT_MAILTO } from '@/lib/pandaContact';

/**
 * Generic trade-only landing page.
 *
 * Rendered for every former-retail public URL so that any traffic landing on
 * the old retail routes sees Panda Protect trade-focused content and is
 * directed to the dealer signup, not the retail funnel.
 *
 * Per-route title/intro is derived from the current pathname so the same
 * component serves /what-is-covered, /claims, /van-warranty, /warranty-types,
 * etc. Bespoke pages can be added later for the highest-traffic routes.
 */

type RouteCopy = {
  title: string;
  subtitle: string;
  intro: string;
};

const DEFAULT_COPY: RouteCopy = {
  title: 'Trade warranties for UK motor dealers',
  subtitle: 'Panda Protect is a trade-only warranty programme.',
  intro:
    'This section is part of the Panda Protect dealer programme. We work exclusively with franchised, independent and used-car dealers to provide branded warranty cover for the vehicles you sell. Retail customers cannot buy direct.',
};

const ROUTE_COPY: Record<string, RouteCopy> = {
  '/what-is-covered': {
    title: 'What dealer warranty cover includes',
    subtitle: 'Comprehensive mechanical and electrical cover for the cars you sell.',
    intro:
      'Panda Protect dealer warranties cover the major mechanical and electrical components of the vehicles on your forecourt — engine, gearbox, drivetrain, electrics, cooling, fuel and steering — with claim limits and labour rates designed for trade. Sign up to see the full cover schedule and dealer pricing.',
  },
  '/claims': {
    title: 'Dealer-handled claims, fast turnaround',
    subtitle: 'A claims process built around your workshop, not the end customer.',
    intro:
      'Our claims team works directly with your service department or chosen repairer. Funds are released on authorisation, not on completion, so you keep cars moving and customers happy. Become a Panda Protect dealer to access the claims portal.',
  },
  '/make-a-claim': {
    title: 'Already a Panda Protect dealer? Lodge a claim',
    subtitle: 'Dealer claims are submitted via the dealer portal.',
    intro:
      'If you sold a vehicle with a Panda Protect dealer warranty, please submit the claim through your dealer portal so we can dispatch funds straight to your workshop. Not yet on the programme? Apply below.',
  },
  '/cancel-warranty': {
    title: 'Cancel or amend a dealer-issued warranty',
    subtitle: 'For dealers managing their issued policies.',
    intro:
      `Dealer-issued warranty cancellations and amendments are handled inside the dealer portal. If you need help, email ${PANDA_CONTACT_EMAIL} with Panda Protect in the subject.`,
  },
  '/warranty-transfer': {
    title: 'Transfer cover when a vehicle changes hands',
    subtitle: 'Keep cover live when the car moves to its next owner.',
    intro:
      'Panda Protect warranties can be transferred between owners by the issuing dealer. The full transfer process is documented in the dealer portal — sign up or sign in below.',
  },
  '/contact-us': {
    title: 'Talk to the Panda Protect trade team',
    subtitle: 'We support UK motor dealers — not retail buyers.',
    intro:
      `Whether you want to join the programme, ask about cover, or need help on an existing policy, email ${PANDA_CONTACT_EMAIL} with Panda Protect in the subject.`,
  },
  '/complaints': {
    title: 'Complaints handling for dealers',
    subtitle: 'How to raise a concern with Panda Protect.',
    intro:
      `If you are a dealer or end customer with a concern about a Panda Protect product, please email ${PANDA_CONTACT_EMAIL} with Panda Protect and the policy or registration number. We acknowledge complaints within one working day and aim to resolve within 14 days.`,
  },
  '/warranty-plan': {
    title: 'Panda Protect dealer warranty plans',
    subtitle: 'Trade-only cover tiers for franchised and independent dealers.',
    intro:
      'We offer flexible cover tiers — Basic, Essential, Elite — designed for the kind of stock you sell, with dealer-friendly claim limits, labour rates and exclusions. Pricing is shown inside the dealer portal once you are approved.',
  },
  '/discount-promo-offers': {
    title: 'Dealer programme offers',
    subtitle: 'Volume pricing and onboarding offers for new dealers.',
    intro:
      'We run regular onboarding promotions for dealers joining the Panda Protect programme. Sign up and our team will share the current offers and your volume tier.',
  },
  '/buy-a-used-car-warranty-reliable-warranties': {
    title: 'Reliable used-car warranties for forecourts',
    subtitle: 'Branded warranty cover for the used cars you sell.',
    intro:
      'Add Panda Protect cover to every used car on your forecourt. Protect your margin from comeback costs and give customers confidence at handover. Trade only — not available to retail buyers.',
  },
  '/van-warranty': {
    title: 'Van warranties for dealers',
    subtitle: 'Light commercial vehicle cover for stock you sell.',
    intro:
      'Panda Protect offers van-specific cover for dealers selling LCVs — panel vans, crew vans and light commercials — with claim limits and labour rates set for commercial workshops.',
  },
  '/ev-warranty': {
    title: 'EV warranties for dealers',
    subtitle: 'Cover for the electric vehicles on your forecourt.',
    intro:
      'EV-specific cover including high-voltage components, drivetrain and charging systems. Designed for dealers selling battery-electric and PHEV stock.',
  },
  '/motorbike-repair-warranty-uk-warranties': {
    title: 'Motorbike warranties for dealers',
    subtitle: 'Trade cover for the bikes you sell.',
    intro:
      'Panda Protect offers motorbike-specific warranty cover for UK motorcycle dealers — road bikes, sports, adventure and scooters.',
  },
  '/motorcycle-warranty': {
    title: 'Motorcycle warranties for dealers',
    subtitle: 'Trade cover for the bikes you sell.',
    intro:
      'Panda Protect offers motorcycle-specific warranty cover for UK motorcycle dealers — road bikes, sports, adventure and scooters.',
  },
  '/car-extended-warranty': {
    title: 'Extended car warranties dealers can offer at point of sale',
    subtitle: 'White-labelled cover for the cars you sell.',
    intro:
      'Offer Panda Protect extended warranties to your customers at handover. Tiered cover, fast claims, dealer-friendly margins.',
  },
  '/used-car-warranty-uk': {
    title: 'Used-car warranties for UK dealers',
    subtitle: 'Trade-only warranty programme.',
    intro:
      'Panda Protect equips UK used-car dealers with branded warranty cover, dealer claims handling and margin-friendly volume pricing.',
  },
  '/warranty-types': {
    title: 'Warranty cover by vehicle type',
    subtitle: 'Cover designed for every kind of stock dealers sell.',
    intro:
      'From city runarounds to performance, vans, EVs, hybrids and motorbikes — Panda Protect tailors cover to the stock your forecourt sells. Sign up to see the cover schedule per vehicle type.',
  },
  '/faq': {
    title: 'Dealer FAQ',
    subtitle: 'Common questions from motor trade dealers.',
    intro:
      `Quick answers for dealers thinking about joining the Panda Protect programme. For anything specific to your business, email ${PANDA_CONTACT_EMAIL} with Panda Protect in the subject.`,
  },
};

const BENEFITS = [
  {
    icon: TrendingUp,
    title: 'Protect your margin',
    body: 'Eliminate comeback costs and after-sale workshop hits with cover that pays the repairer, not the customer.',
  },
  {
    icon: Zap,
    title: 'Fast claims',
    body: 'Funds released on authorisation — typically within 24 hours — so cars move and customers stay happy.',
  },
  {
    icon: HandshakeIcon,
    title: 'White-label friendly',
    body: 'Sell warranties under your forecourt brand. Your customer relationship, our underwriting.',
  },
  {
    icon: PoundSterling,
    title: 'Dealer-friendly margins',
    body: 'Volume tiers and onboarding offers keep your cost per car low while you add a high-margin revenue stream.',
  },
  {
    icon: Wrench,
    title: 'Workshop-friendly',
    body: 'Claims pay your workshop direct. No customer paperwork, no chasing reimbursements.',
  },
  {
    icon: Shield,
    title: 'FCA-aligned',
    body: 'Our cover and sales process aligns with FCA Consumer Duty expectations for warranty distribution.',
  },
];

// Bold coloured bars for FAQ accordions (matches dealer FAQs page)
const FAQ_BAR_STYLES = [
  { bar: 'bg-slate-700', text: 'text-white', chevron: 'text-white' },
  { bar: 'bg-orange-500', text: 'text-white', chevron: 'text-white' },
  { bar: 'bg-green-600', text: 'text-white', chevron: 'text-white' },
  { bar: 'bg-red-100', text: 'text-red-700', chevron: 'text-red-500' },
  { bar: 'bg-amber-100', text: 'text-orange-700', chevron: 'text-orange-500' },
  { bar: 'bg-blue-100', text: 'text-blue-800', chevron: 'text-blue-500' },
];

const WHY_US_FAQS: { q: string; a: string }[] = [
  {
    q: 'Why should our dealership choose Panda Protect?',
    a: 'Panda Protect is built exclusively for the motor trade. You get branded warranty packs, instant quotes, claims paid direct to your workshop, and dealer-friendly margins — with no retail competition from us, ever.',
  },
  {
    q: 'How does Panda Protect protect our margin?',
    a: 'Cover pays the repairer rather than the customer, eliminating comeback costs and after-sale workshop hits. Volume tiers and onboarding offers keep your cost per car low while you add a high-margin revenue stream.',
  },
  {
    q: 'How fast are claims settled?',
    a: 'Funds are released on authorisation — typically within 24 hours — not on completion. Cars keep moving, your workshop gets paid directly, and your customers stay happy.',
  },
  {
    q: 'Can we sell warranties under our own brand?',
    a: 'Yes. Panda Protect is white-label friendly: sell cover under your forecourt brand while we handle the underwriting, documentation and claims behind the scenes.',
  },
  {
    q: 'Is the programme compliant with FCA expectations?',
    a: 'Our cover and sales process aligns with FCA Consumer Duty expectations for warranty distribution, and we provide FCA-aligned sales and cover documentation as standard.',
  },
  {
    q: 'What does it cost to join?',
    a: 'Joining is free with no setup fees and no long-term contracts. Pricing is shown inside the dealer portal once your account is approved — usually within 24 hours of registering.',
  },
];

function copyForPath(pathname: string): RouteCopy {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  // direct hit
  if (ROUTE_COPY[cleaned]) return ROUTE_COPY[cleaned];
  // prefix hits (e.g. /warranty-types/bmw-warranty)
  if (cleaned.startsWith('/warranty-types/')) return ROUTE_COPY['/warranty-types'];
  if (cleaned.startsWith('/car-extended-warranty/')) return ROUTE_COPY['/car-extended-warranty'];
  return DEFAULT_COPY;
}

const TradeOnlyPage: React.FC = () => {
  const { pathname } = useLocation();
  const copy = copyForPath(pathname);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const isWhyUs = pathname.replace(/\/+$/, '') === '/warranty-plan';
  const staticInformationPaths = new Set([
    '/faq',
    '/what-is-covered',
    '/claims',
    '/make-a-claim',
    '/cancel-warranty',
    '/warranty-transfer',
    '/contact-us',
    '/complaints',
  ]);
  const isStaticInformationPage = staticInformationPaths.has(pathname.replace(/\/+$/, '') || '/');

  const canonical = `https://pandaprotect.co.uk${pathname.endsWith('/') ? pathname : pathname + '/'}`;

  return (
    <>
      <Helmet>
        <title>{`${copy.title} | Panda Protect`}</title>
        <meta name="description" content={copy.intro.slice(0, 155)} />
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={`${copy.title} | Panda Protect`} />
        <meta property="og:description" content={copy.intro.slice(0, 155)} />
        <meta property="og:url" content={canonical} />
        <meta property="og:type" content="website" />
        <meta name="robots" content="index, follow" />
      </Helmet>

      <DealerPublicHeader />

      <main className={`${isStaticInformationPage ? 'public-static-page public-trade-info-page' : 'public-landing-page public-warranty-landing'} bg-background min-h-screen`}>
        {/* Hero */}
        <section className="bg-gradient-to-br from-primary/5 via-background to-accent/5 py-16 sm:py-24">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs sm:text-sm font-medium mb-6">
              <Shield className="h-4 w-4" />
              Trade-only warranty programme
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold text-foreground mb-4 tracking-tight">
              {copy.title}
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground mb-6 max-w-3xl mx-auto">
              {copy.subtitle}
            </p>
            <p className="text-base sm:text-lg text-foreground/80 mb-10 max-w-3xl mx-auto leading-relaxed">
              {copy.intro}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button asChild size="lg" className="text-base">
                <Link to="/dealer-portal/signup">
                  Become a Panda Protect dealer
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="text-base border-white/70 bg-white text-foreground hover:bg-white/90">
                <a href={PANDA_CONTACT_MAILTO}>
                  <Mail className="mr-2 h-5 w-5" />
                  Email Panda Protect
                </a>
              </Button>
            </div>
          </div>
        </section>

        {/* Benefits grid */}
        <section className="py-16 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-2xl sm:text-4xl font-bold text-foreground mb-3">
                Why dealers choose Panda Protect
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                A warranty programme designed around how dealers actually sell cars.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {BENEFITS.map(({ icon: Icon, title, body }) => (
                <div
                  key={title}
                  className="bg-card border rounded-xl p-6 hover:shadow-lg transition-shadow"
                >
                  <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2 text-lg">{title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why Us FAQs — colourful accordion bars (only on /warranty-plan) */}
        {isWhyUs && (
          <section className="py-16 sm:py-20">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-10">
                <h2 className="text-2xl sm:text-4xl font-bold text-foreground mb-3">
                  Why us? Your questions answered
                </h2>
                <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                  The things dealers ask us most before joining the programme.
                </p>
              </div>

              <div className="space-y-3">
                {WHY_US_FAQS.map((item, idx) => {
                  const bar = FAQ_BAR_STYLES[idx % FAQ_BAR_STYLES.length];
                  const open = openFaq === idx;
                  return (
                    <div
                      key={item.q}
                      className={`rounded-xl overflow-hidden shadow-sm transition-shadow hover:shadow-md ${bar.bar}`}
                    >
                      <button
                        onClick={() => setOpenFaq(open ? null : idx)}
                        className="w-full text-left px-5 py-4 flex items-center justify-between gap-4"
                        aria-expanded={open}
                      >
                        <span className={`font-semibold pr-2 ${bar.text}`}>{item.q}</span>
                        <ChevronDown
                          className={`h-5 w-5 flex-shrink-0 transition-transform ${bar.chevron} ${
                            open ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      <div
                        className={`overflow-hidden transition-all duration-200 ease-out ${
                          open ? 'max-h-[600px] opacity-100' : 'max-h-0 opacity-0'
                        }`}
                      >
                        <div className="px-5 pb-5 pt-4 text-slate-700 leading-relaxed bg-white border-t border-slate-100">
                          {item.a}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="text-center mt-8">
                <Button asChild size="lg" className="bg-[#eb4b00] hover:bg-[#d63f00] text-white font-semibold">
                  <Link to="/faq/traders">
                    View all dealer FAQs
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* Checklist */}
        <section className="py-16 sm:py-20 bg-muted/30">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-card border rounded-2xl p-8 sm:p-12 shadow-sm">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-6 text-center">
                What dealers get on the programme
              </h2>
              <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
                {[
                  'Branded warranty packs ready at handover',
                  'Live dealer portal for quotes and policies',
                  'Claims paid direct to your workshop',
                  'Volume-tier pricing and onboarding offers',
                  'Same-working-day support from a trade team',
                  'FCA-aligned sales and cover documentation',
                  'No retail competition — we never sell to your customers direct',
                  'Optional warranty transfer between owners',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-0.5 h-6 w-6 rounded-full bg-primary/15 text-primary flex items-center justify-center flex-shrink-0">
                      <Check className="h-4 w-4" />
                    </span>
                    <span className="text-foreground/90">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-16 sm:py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-2xl sm:text-4xl font-bold text-foreground mb-4">
              Ready to add warranty revenue to every sale?
            </h2>
            <p className="text-muted-foreground text-lg mb-8 max-w-2xl mx-auto">
              Sign up in 60 seconds. Our trade team will be in touch the same working day with
              pricing and onboarding.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button asChild size="lg" className="text-base">
                <Link to="/dealer-portal/signup">
                  Become a Panda Protect dealer
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="text-base">
                <a href={PANDA_CONTACT_MAILTO}>
                  <Mail className="mr-2 h-5 w-5" />
                  Email the trade team
                </a>
              </Button>
            </div>
          </div>
        </section>

        {/* Footer note */}
        <footer className="border-t bg-muted/30 py-10">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-muted-foreground">
            <p className="mb-2">
              Panda Protect is a trade-only motor warranty programme for UK dealers.
            </p>
            <p>
              Dealer support:{' '}
              <a className="break-all text-primary hover:underline" href={PANDA_CONTACT_MAILTO}>
                {PANDA_CONTACT_EMAIL}
              </a>
            </p>
          </div>
        </footer>
      </main>
    </>
  );
};

export default TradeOnlyPage;
