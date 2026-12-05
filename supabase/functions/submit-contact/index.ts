import { polishResend } from "../_shared/emailPolish.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { Resend } from "https://esm.sh/resend@2.0.0";
import { resolveBrand, brandFrom } from "../_shared/brand.ts";
import { contactNotification, escapeContactHtml, publicContactEmail } from '../_shared/publicContactRouting.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ContactSubmissionRequest {
  name: string;
  email?: string;
  phone?: string;
  message?: string;
  brand?: string;
  callback?: boolean;
  source?: string;
  file?: {
    name: string;
    size: number;
    type: string;
    data: string; // base64
  };
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    if (!supabaseUrl || !supabaseKey) throw new Error('Contact service unavailable');

    const supabase = createClient(supabaseUrl, supabaseKey);
    const resend = resendApiKey ? polishResend(new Resend(resendApiKey)) : null;

    const body: ContactSubmissionRequest = await req.json();
    const brand = resolveBrand(req, { brand: body.brand });
    const callback = body.callback === true;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    if (!name || name.length > 200 || (!callback && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
        (callback && !/^(?:0\d{9,10}|\+44\d{10})$/.test(phone.replace(/[\s-]/g, ''))) ||
        (body.message !== undefined && (typeof body.message !== 'string' || body.message.length > 20000))) {
      return new Response(JSON.stringify({ error: 'Please check your name and contact details.' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let fileUrl = null;
    let fileName = null;
    let fileSize = null;

    // Handle file upload if provided
    if (body.file) {
      try {
        // Convert base64 to Uint8Array
        const base64Data = body.file.data.split(',')[1];
        const fileBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
        
        // Generate unique filename
        const timestamp = Date.now();
        const uniqueFileName = `${timestamp}_${body.file.name}`;
        
        // Upload to Supabase Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('policy-documents')
          .upload(`contact-attachments/${uniqueFileName}`, fileBytes, {
            contentType: body.file.type,
          });

        if (uploadError) {
          console.error('File upload error:', uploadError);
        } else {
          // Get public URL
          const { data: urlData } = supabase.storage
            .from('policy-documents')
            .getPublicUrl(`contact-attachments/${uniqueFileName}`);
          
          fileUrl = urlData.publicUrl;
          fileName = body.file.name;
          fileSize = body.file.size;
          console.log('File uploaded successfully:', fileUrl);
        }
      } catch (fileError) {
        console.error('File processing error:', fileError);
        // Continue without file if upload fails
      }
    }

    // Insert into contact_submissions table
    const { data: submission, error: dbError } = await supabase
      .from('contact_submissions')
      .insert({
        name,
        email,
        phone: phone || null,
        message: body.message || null,
        file_url: fileUrl,
        file_name: fileName,
        file_size: fileSize,
        status: 'new',
        brand: brand.key,
      })
      .select()
      .single();

    if (dbError) {
      console.error('Database error:', dbError);
      return new Response(JSON.stringify({ error: 'Failed to save contact submission' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('Contact submission saved:', submission.id);

    // Keep existing callback alerts, with the actual source brand and no fake email.
    let callbackId: string | null = null;
    if (callback) {
      const { data: callbackRow, error: callbackError } = await supabase.from('abandoned_carts').insert({
        email, phone, full_name: name, brand: brand.key,
        step_abandoned: 0, contact_status: 'new', contact_notes: body.message || 'Callback requested',
        cart_metadata: { source: body.source === 'contact_page' ? 'contact_page' : 'homepage_callback',
          priority: 'urgent', request_type: 'callback', contact_submission_id: submission.id },
      }).select('id').single();
      if (callbackError) console.error('Callback alert copy failed:', callbackError.message);
      callbackId = callbackRow?.id ?? null;
    }

    let notified = false;
    // Storage succeeds even if notification delivery is temporarily unavailable.
    try {
      const payload = contactNotification(brand, submission, callback);
      const emailResponse = resend ? await resend.emails.send(payload, {
        idempotencyKey: `contact-${submission.id}`,
      }) : { data: null, error: { message: 'Email service not configured' } };
      notified = !!emailResponse.data?.id && !emailResponse.error;
      await supabase.from('email_logs').insert({
        recipient_email: publicContactEmail(brand), subject: payload.subject,
        status: notified ? 'sent' : 'failed', delivery_status: notified ? 'sent' : 'failed',
        sent_at: notified ? new Date().toISOString() : null,
        error_message: emailResponse.error?.message || null,
        metadata: { kind: 'public_contact_notification', brand: brand.key,
          submission_id: submission.id, resend_id: emailResponse.data?.id || null },
      });
      if (!notified) console.error('Contact notification failed:', emailResponse.error?.message);

      // Preserve the existing customer acknowledgement; callbacks have no email address.
      if (resend && !callback) {
      const e = escapeContactHtml;
      const confirmationEmailContent = `
        <h1 style="font-family:Arial,sans-serif;font-size:32px;">${e(brand.name)}</h1>
        <h2>Thank you for contacting us</h2>
        <p>Dear ${e(name)},</p>
        <p>We have received your ${e(brand.name)} enquiry.</p>
        ${body.message ? `<p><strong>Your message:</strong><br>${e(body.message).replace(/\n/g, '<br>')}</p>` : ''}
        <p>Email: ${publicContactEmail(brand)}. Please include ${e(brand.name)} and your warranty reference.</p>
        <p>Best regards,<br>The ${brand.name} Team</p>
        <hr>
        <p><small>Reference ID: ${submission.id}</small></p>
      `;

      const confirmationResponse = await resend.emails.send({
        from: brandFrom(brand, 'Customer Care', 'support'),
        to: [email],
        reply_to: publicContactEmail(brand),
        subject: `Thank you for contacting ${brand.name}`,
        html: confirmationEmailContent,
      }, { idempotencyKey: `contact-confirmation-${submission.id}` });
      if (confirmationResponse.error) console.error('Contact acknowledgement failed:', confirmationResponse.error.message);
      }
    } catch (emailError) {
      console.error('Email sending error:', emailError);
      // Continue even if email fails
    }

    return new Response(JSON.stringify({ 
      success: true, 
      id: submission.id,
      callback_id: callbackId,
      notified,
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Contact submission error:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'An unexpected error occurred' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
};

serve(handler);