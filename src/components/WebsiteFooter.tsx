import React from 'react';
import { Star, Phone, Mail } from 'lucide-react';
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon';
import { PANDA_WHATSAPP_URL, PANDA_CONTACT_EMAIL, PANDA_CONTACT_MAILTO } from '@/lib/pandaContact';
import { usePublicContact } from '@/lib/publicContact';
import { CLAIMS_PHONE, CLAIMS_PHONE_TEL } from '@/lib/contactNumbers';
import { Link, useLocation } from 'react-router-dom';
import { OptimizedImage } from '@/components/OptimizedImage';
import FooterCompanyDetails from '@/components/FooterCompanyDetails';

// Pages that have their own final CTA section
const pagesWithOwnCTA = ['/warranty-types/vans-warranty', '/warranty-types/vans-warranty/', '/faq/traders', '/faq/traders/', '/contact-us', '/contact-us/'];

const WebsiteFooter = () => {
  const contact = usePublicContact();
  const location = useLocation();
  const path = location.pathname.replace(/\/+$/, '') || '/';
  const staticFooterPaths = new Set([
    '/faq',
    '/faq/traders',
    '/terms',
    '/privacy',
    '/cookies',
    '/what-is-covered',
    '/claims',
    '/make-a-claim',
    '/cancel-warranty',
    '/warranty-transfer',
    '/contact-us',
    '/complaints',
  ]);
  const isInternalRoute = path.startsWith('/admin')
    || path.startsWith('/admin-dashboard')
    || path.startsWith('/dealer-widget')
    || path.startsWith('/customer-dashboard')
    || path.startsWith('/sales-login')
    || path.startsWith('/auth')
    || path.startsWith('/dealer-portal/login');
  // Public site chrome uses the refreshed look; internal apps keep their own.
  const usePublicStaticStyle = staticFooterPaths.has(path) || !isInternalRoute;
  const isDealerRoute = path === '/' || path.startsWith('/dealer-portal') || path.startsWith('/home');
  const isTradersFaq = path === '/faq/traders';
  const hideCtaSection = pagesWithOwnCTA.includes(location.pathname) || isTradersFaq || isDealerRoute;

  if (!contact.footer) return null;

  return (
    <div className={`relative ${usePublicStaticStyle ? 'public-static-footer' : ''}`}>
      {/* CTA Section */}
      {!hideCtaSection && (
      <section className="footer-cta-navy bg-[#1e3a5f] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
            Ready to Protect Your Vehicle?
          </h2>
          <p className="text-white/90 mb-6 max-w-2xl mx-auto">
            Get an instant quote and find the perfect warranty for your vehicle today.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button 
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="bg-[#eb4b00] hover:bg-[#d63f00] text-white font-semibold px-8 py-3 rounded-lg transition-colors animate-breathing"
            >
              Get your free quote
            </button>
            {contact.phones && <a 
              href="tel:03302296547" 
              className="text-white font-semibold text-lg hover:text-white/80 transition-colors flex items-center gap-2"
            >
              <Phone className="w-5 h-5" />
              0330 229 6547
            </a>}
          </div>
        </div>
      </section>
      )}

      {/* Main Footer */}
      <footer className="bg-white pt-0 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 pt-8">
            <h2 className="text-xl font-bold text-gray-900 mb-3">
              Need advice? Have any questions?
            </h2>
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-2 sm:space-y-0 sm:space-x-6">
              {contact.phones && <a 
                href="tel:03302296547" 
                className="flex items-center text-sm font-semibold text-[#eb4b00] hover:text-[#d63f00] transition-colors"
              >
                <Phone className="w-4 h-4 mr-1.5" />
                Call us: 0330 229 6547
              </a>}
              <a 
                href={PANDA_CONTACT_MAILTO}
                className="flex items-center text-sm font-semibold text-[#eb4b00] hover:text-[#d63f00] transition-colors"
              >
                <Mail className="w-4 h-4 mr-1.5" />
                {PANDA_CONTACT_EMAIL}
              </a>
              {contact.whatsapp && <a 
                href={PANDA_WHATSAPP_URL} 
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center text-sm font-semibold text-whatsapp hover:text-whatsapp-strong transition-colors"
              >
                <WhatsAppIcon size={16} className="mr-1.5" />
                WhatsApp Us
              </a>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
            {/* Quick Links */}
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-6">Quick Links</h3>
              <ul className="space-y-3 text-gray-600">
                <li><a href="/" className="hover:text-[#eb4b00] transition-colors">Home</a></li>
                <li><a href="/dealer-portal/login" className="hover:text-[#eb4b00] transition-colors font-semibold">Trade Login</a></li>
                <li><a href="/make-a-claim/" className="hover:text-[#eb4b00] transition-colors">Make a Claim</a></li>
                <li><a href="/contact-us/" className="hover:text-[#eb4b00] transition-colors">Contact Us</a></li>
                <li><a href="/buy-a-used-car-warranty-reliable-warranties/" className="hover:text-[#eb4b00] transition-colors">Car Warranty</a></li>
                <li><a href="/van-warranty/" className="hover:text-[#eb4b00] transition-colors">Van Warranty</a></li>
                <li><a href="/ev-warranty/" className="hover:text-[#eb4b00] transition-colors">EV Warranty</a></li>
                <li><a href="/motorcycle-warranty/" className="hover:text-[#eb4b00] transition-colors">Motorbike Warranty</a></li>
                <li><a href="/car-extended-warranty/" className="hover:text-[#eb4b00] transition-colors">Extended Warranty</a></li>
                <li><a href="/warranty-types/" className="hover:text-[#eb4b00] transition-colors">Warranty Types</a></li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-6">Legal</h3>
              <ul className="space-y-3 text-gray-600">
                <li><a href="/privacy/" className="hover:text-[#eb4b00] transition-colors">Privacy Policy</a></li>
                <li><a href="/terms/" className="hover:text-[#eb4b00] transition-colors">Terms & Conditions</a></li>
                <li><a href="/cookies/" className="hover:text-[#eb4b00] transition-colors">Cookie Policy</a></li>
                <li><a href="/complaints/" className="hover:text-[#eb4b00] transition-colors">Complaints Procedure</a></li>
                <li><a href="/thewarrantyhub/" className="hover:text-[#eb4b00] transition-colors">Warranty Hub</a></li>
                <li><a href="/used-car-warranty-uk/" className="hover:text-[#eb4b00] transition-colors">Used Car Warranty UK</a></li>
                <li><a href="https://pandaprotect.co.uk/contenthub" className="hover:text-[#eb4b00] transition-colors">Content Hub</a></li>
                <li><a href="/cancel-warranty" className="hover:text-[#eb4b00] transition-colors">Cancel a warranty</a></li>
              </ul>
            </div>

            {/* Help */}
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-6">Help</h3>
              <div className="space-y-3 text-gray-600">
                <div>
                  <p className="font-semibold text-gray-900 mb-1">FAQs</p>
                  <ul className="space-y-1">
                    <li>
                      <a href="/faq/" className="text-[#eb4b00] hover:text-[#d63f00] transition-colors font-semibold">
                        FAQs for Customers
                      </a>
                    </li>
                    <li>
                      <a href="/faq/traders" className="text-[#eb4b00] hover:text-[#d63f00] transition-colors font-semibold">
                        FAQs for Trade Dealers
                      </a>
                    </li>
                  </ul>
                </div>
                {contact.phones && <div>
                  <p className="font-semibold text-gray-900">Sales Enquiries:</p>
                  <a href="tel:03302296547" className="text-lg font-bold text-[#eb4b00] hover:underline">0330 229 6547</a>
                </div>}
                <div>
                  <p className="font-semibold text-gray-900">Contact Claims:</p>
                  {contact.phones && <a href={CLAIMS_PHONE_TEL} className="text-lg font-bold text-[#eb4b00] hover:underline block">{CLAIMS_PHONE}</a>}
                  <a href={PANDA_CONTACT_MAILTO} className="font-bold hover:underline break-all text-primary">{PANDA_CONTACT_EMAIL}</a>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Email Support:</p>
                  <a href={PANDA_CONTACT_MAILTO} className="font-bold hover:underline break-all text-primary">{PANDA_CONTACT_EMAIL}</a>
                </div>
              </div>
            </div>

            {/* About Our Service */}
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-6">Get fast, affordable cover tailored to your needs</h3>
              <p className="text-gray-600 text-sm leading-relaxed mb-4">
                Panda Protect - Get fast, affordable cover tailored to your car, van, SUV or motorbike. 'Panda Protect' vehicle warranty plans are designed to suit your driving needs - with simple online quotes, flexible options, and reliable protection. If your vehicle is under 15 years old and has fewer than 150,000 miles, you're eligible for comprehensive warranty cover with Panda Protect today.
              </p>
            </div>
          </div>

          {/* Copyright & Company Details */}
          <FooterCompanyDetails />
          <p className="text-center text-sm text-gray-600 max-w-4xl mx-auto mt-6">
            © Panda protect. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default WebsiteFooter;
