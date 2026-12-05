import { it } from 'node:test';
import assert from 'node:assert/strict';
import { BRANDS, transactionalEmailIdentity } from '../../../supabase/functions/_shared/brand';
import { contactNotification, publicContactEmail, PANDA_CONTACT_MAILTO } from '../../../supabase/functions/_shared/publicContactRouting';

it('Panda public enquiries reach the requested claims inbox', () => {
  assert.equal(publicContactEmail(BRANDS.pandaprotect), 'claims@buyawarranty.co.uk');
  assert.equal(contactNotification(BRANDS.pandaprotect, { id: 'one', name: 'Dealer', email: 'dealer@example.com' }).to[0], 'claims@buyawarranty.co.uk');
});
it('callback enquiries use the same requested destination', () => {
  assert.equal(contactNotification(BRANDS.pandaprotect, { id: 'two', name: 'Callback', email: '', phone: '07700900123' }, true).to[0], 'claims@buyawarranty.co.uk');
});
it('diversion preserves transactional routing and the other brand', () => {
  assert.equal(transactionalEmailIdentity(BRANDS.pandaprotect, 'warranty_purchase').reply_to, 'support@pandaprotect.co.uk');
  assert.equal(publicContactEmail(BRANDS.buyawarranty), 'support@buyawarranty.co.uk');
});
it('email links retain a Panda enquiry identity', () => {
  const link = new URL(PANDA_CONTACT_MAILTO);
  assert.equal(link.pathname, 'claims@buyawarranty.co.uk');
  assert.equal(link.searchParams.get('subject'), 'Panda Protect enquiry');
});