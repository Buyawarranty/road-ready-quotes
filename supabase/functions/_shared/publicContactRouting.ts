import { BRANDS, brandFrom, type Brand } from './brand.ts';

// Explicit public-enquiry diversion; transactional email identities stay separate.
export const PANDA_CONTACT_EMAIL = BRANDS.buyawarranty.claimsEmail;
export const PANDA_CONTACT_MAILTO = `mailto:${PANDA_CONTACT_EMAIL}?subject=${encodeURIComponent('Panda Protect enquiry')}`;

export function publicContactEmail(brand: Brand): string {
  return brand.key === 'pandaprotect' ? PANDA_CONTACT_EMAIL : brand.supportEmail;
}

export function escapeContactHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character);
}

export function contactNotification(brand: Brand, submission: {
  id: string; name: string; email: string; phone?: string | null; message?: string | null;
  file_url?: string | null; file_name?: string | null;
}, callback = false) {
  const e = escapeContactHtml;
  return {
    from: brandFrom(brand, 'Contact team', 'support'),
    to: [publicContactEmail(brand)],
    reply_to: submission.email || publicContactEmail(brand),
    subject: `${brand.name} — ${callback ? 'Callback request' : 'Contact enquiry'} from ${submission.name}`,
    html: `<h1 style="font-family:Arial,sans-serif;font-size:32px;line-height:1.2;margin:0 0 20px;">${e(brand.name)}</h1>
      <h2>${callback ? 'Callback request' : 'Contact enquiry'}</h2>
      <p>This enquiry was submitted on the ${e(brand.name)} website.</p>
      <p><strong>Name:</strong> ${e(submission.name)}</p>
      ${submission.email ? `<p><strong>Email:</strong> ${e(submission.email)}</p>` : ''}
      ${submission.phone ? `<p><strong>Phone:</strong> ${e(submission.phone)}</p>` : ''}
      <p><strong>Message:</strong><br>${e(submission.message).replace(/\n/g, '<br>')}</p>
      ${submission.file_url ? `<p><a href="${e(submission.file_url)}">${e(submission.file_name || 'Attachment')}</a></p>` : ''}
      <p><small>Reference: ${e(submission.id)}</small></p>`,
  };
}