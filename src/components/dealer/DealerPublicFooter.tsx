import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { OptimizedImage } from '@/components/OptimizedImage';
import FooterCompanyDetails from '@/components/FooterCompanyDetails';
import { pandaLogoUrl as pandaProtectLogo } from '@/lib/pandaLogo';
import { PANDA_WHATSAPP_URL } from '@/lib/pandaContact';
import { usePublicContact } from '@/lib/publicContact';
import { CLAIMS_PHONE, CLAIMS_PHONE_TEL } from '@/lib/contactNumbers';

const SALES_PHONE = '0330 229 6547';
const CLAIMS_EMAIL = 'claims@pandaprotect.co.uk';
const SUPPORT_EMAIL = 'support@pandaprotect.co.uk';

const DealerPublicFooter: React.FC = () => {
  const contact = usePublicContact();
  return (
    <footer className="dealer-public-footer">
      <div className="dealer-footer-shell">
        {/* Contact strip */}
        <div className="dealer-footer-contact-strip">
          <h2>Need advice? Have any questions?</h2>
          <div className="dealer-footer-strip-actions">
            {contact.phones && (
              <a href="tel:03302296547" className="dealer-footer-strip-action">
                <Phone /> Call us: {SALES_PHONE}
              </a>
            )}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="dealer-footer-strip-action">
              <Mail /> {SUPPORT_EMAIL}
            </a>
            {contact.whatsapp && (
              <a
                href={PANDA_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="dealer-footer-strip-action"
              >
                <MessageCircle /> WhatsApp Us
              </a>
            )}
          </div>
        </div>

        <div className="dealer-footer-grid">
          <div className="dealer-footer-brand">
            <OptimizedImage src={pandaProtectLogo} alt="Panda Protect trade warranty solutions" width={1226} height={594} />
            <p className="dealer-footer-blurb">
              Panda Protect – Get fast, affordable cover tailored to your car, van, SUV or motorbike. 'Panda Protect'
              vehicle warranty plans are designed to suit your driving needs – with simple online quotes, flexible
              options, and reliable protection. If your vehicle is under 15 years old and has fewer than 150,000 miles,
              you're eligible for comprehensive warranty cover with Panda Protect today.
            </p>
          </div>

          <div>
            <h2>Quick Links</h2>
            <ul>
              <li><Link to="/">Home</Link></li>
              <li><Link to="/dealer-portal/login">Trade Login</Link></li>
              <li><Link to="/make-a-claim/">Make a Claim</Link></li>
              <li><Link to="/contact-us/">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h2>Warranty Types</h2>
            <ul>
              <li><Link to="/warranty-types/">Car Warranty</Link></li>
              <li><Link to="/van-warranty/">Van Warranty</Link></li>
              <li><Link to="/ev-warranty/">EV Warranty</Link></li>
              <li><Link to="/motorcycle-warranty/">Motorbike Warranty</Link></li>
              <li><Link to="/car-extended-warranty/">Extended Warranty</Link></li>
            </ul>
          </div>

          <div>
            <h2>Legal</h2>
            <ul>
              <li><Link to="/privacy/">Privacy Policy</Link></li>
              <li><Link to="/terms/">Terms & Conditions</Link></li>
              <li><Link to="/cookies/">Cookie Policy</Link></li>
              <li><Link to="/complaints/">Complaints Procedure</Link></li>
              <li><Link to="/cancel-warranty">Cancel a warranty</Link></li>
            </ul>
          </div>

          <div>
            <h2>Warranty Hub</h2>
            <ul>
              <li><Link to="/used-car-warranty-uk/">Used Car Warranty UK</Link></li>
              <li><Link to="/thewarrantyhub/">Content Hub</Link></li>
            </ul>
          </div>

          <div>
            <h2>Help</h2>
            <ul>
              <li><Link to="/faq/traders/">FAQs</Link></li>
              <li><Link to="/faq/">FAQs for Customers</Link></li>
              <li><Link to="/faq/traders/">FAQs for Trade Dealers</Link></li>
            </ul>
          </div>
        </div>

        <div className="dealer-footer-contact-row">
          {contact.phones && <a href="tel:03302296547"><Phone /><span><strong>Sales enquiries</strong>{SALES_PHONE}</span></a>}
          {contact.phones && <a href={CLAIMS_PHONE_TEL}><Phone /><span><strong>Claims helpline</strong>{CLAIMS_PHONE}</span></a>}
          <a href={`mailto:${CLAIMS_EMAIL}`}><Mail /><span><strong>Contact claims</strong>{CLAIMS_EMAIL}</span></a>
          <a href={`mailto:${SUPPORT_EMAIL}`}><Mail /><span><strong>Email support</strong>{SUPPORT_EMAIL}</span></a>
        </div>

        <FooterCompanyDetails />

        <div className="dealer-footer-bottom">
          <div>© {new Date().getFullYear()} Panda Protect. All rights reserved.</div>
          <div>A trade warranty provider for a stronger tomorrow.</div>
        </div>
      </div>
    </footer>
  );
};

export default DealerPublicFooter;
