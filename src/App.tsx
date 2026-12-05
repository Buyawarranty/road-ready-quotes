import React, { Suspense, lazy, useEffect, useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { SubscriptionProvider } from "@/contexts/SubscriptionContext";
import { CartProvider } from "@/contexts/CartContext";
import { redirectWwwToNonWww } from "@/utils/wwwRedirect";
import { preloadCriticalRoutes } from "@/utils/preloadRoutes";
import { PortalSessionBoundary } from '@/components/PortalSessionBoundary';
import { DEALER_NEW_QUOTE_URL } from '@/lib/dealerJourneyState';

// Eager load critical components
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import DealerPublicFooter from "@/components/dealer/DealerPublicFooter";
import ScrollToTop from "@/components/ScrollToTop";
import NotFound from "./pages/NotFound";
import { CookieBanner } from "@/components/CookieBanner";
import { PageViewTracker } from "@/components/PageViewTracker";
import { PageViewLogger } from "@/components/PageViewLogger";
import { SeasonalOfferBanner } from "@/components/SeasonalOfferBanner";
import StickyNavigation from "@/components/StickyNavigation";
import DealerComingSoon from "./pages/dealer-portal/DealerComingSoon";
import { RelaunchGate } from "@/components/dealer/relaunch/RelaunchGate";
import DealerHome from "./pages/dealer-portal/DealerHome";
import { Button } from "@/components/ui/button";

const RouteLoadingFallback = () => {
  const [takingTooLong, setTakingTooLong] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setTakingTooLong(true), 8000);
    return () => window.clearTimeout(timeout);
  }, []);

  if (takingTooLong) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6 text-center">
        <div className="max-w-sm space-y-4">
          <h1 className="text-xl font-semibold text-foreground">This page needs to reload</h1>
          <p className="text-sm text-muted-foreground">A newer version of Panda Protect is available.</p>
          <Button
            type="button"
            onClick={() => window.location.reload()}
            className="h-11 w-full"
          >
            Reload page
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-b-primary" />
    </div>
  );
};

const RouteSuspenseBoundary = ({ children }: { children: React.ReactNode }) => {
  return <Suspense fallback={<RouteLoadingFallback />}>{children}</Suspense>;
};

// Component to conditionally render banner only on homepage
const ConditionalSeasonalBanner = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const hasStep = searchParams.has('step');
  const isHomepage = (location.pathname === '/' || location.pathname === '/home' || location.pathname === '/home/') && !hasStep;
  
  if (!isHomepage) return null;
  return <SeasonalOfferBanner />;
};

// Component to conditionally hide footer during checkout steps and admin pages
const ConditionalStickyNavigation = () => {
  const location = useLocation();
  if (location.pathname.startsWith('/customer-quote')) return null;
  if (location.pathname.startsWith('/dealer-portal')) return null;
  if (location.pathname.startsWith('/dealer-widget')) return null;
  // Dealer homepage routes render their own DealerPublicHeader
  const isDealerHomepage = location.pathname === '/' || location.pathname === '/home' || location.pathname === '/home/';
  if (isDealerHomepage) return null;
  return <StickyNavigation />;
};

const ConditionalCookieBanner = () => {
  const location = useLocation();
  if (location.pathname.startsWith('/customer-quote')) return null;
  if (location.pathname.startsWith('/dealer-widget')) return null;
  return <CookieBanner />;
};


// /dealer-admin was the old dealer back-office address. It now belongs to
// dealerships, so it always lands on the dealer sign-in page; staff management
// lives under Dealers in the admin dashboard.
const DealerAdminRedirect: React.FC = () => (
  <Navigate to="/dealer-portal/login" replace />
);

const ConditionalMain = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const isWidget = location.pathname.startsWith('/dealer-widget');
  return (
    <main className={isWidget ? 'flex-1 w-full overflow-x-hidden' : 'flex-1 pb-16 w-full overflow-x-hidden'}>
      {children}
    </main>
  );
};



const ConditionalFooter = () => {
  const location = useLocation();
  if (location.pathname.startsWith('/customer-quote')) return null;
  const searchParams = new URLSearchParams(location.search);
  const step = searchParams.get('step');
  
  // Hide footer on admin routes
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isDealerDashboard = location.pathname.startsWith('/dealer-portal/dashboard') || location.pathname.startsWith('/dealer-portal/quotes') || location.pathname.startsWith('/dealer-portal/warranties') || location.pathname.startsWith('/dealer-portal/invoicing') || location.pathname.startsWith('/dealer-portal/quote/') || location.pathname.startsWith('/dealer-portal/analytics') || location.pathname.startsWith('/dealer-portal/customers') || location.pathname.startsWith('/dealer-portal/documents') || location.pathname.startsWith('/dealer-widget');
  
  // Hide footer on brand landing pages (Google Ads pages)
  const isBrandLanding = location.pathname.startsWith('/warranty-types/') && location.pathname !== '/warranty-types/';
  
  // Hide footer on quote pages
  const isQuotePage = location.pathname.startsWith('/quote/');
  
  // Check if step starts with 2, 3, 4, 5, or 6 (handles cases like "3.", "3", "4" etc.)
  // Also check for any step that begins with these numbers
  const isCheckoutStep = step && /^[2-6]/.test(step);
  
  if (isCheckoutStep || isAdminRoute || isBrandLanding || isQuotePage || isDealerDashboard) return null;
  return <DealerPublicFooter />;
};

// Lazy load pages

const TradeOnlyPage = lazy(() => import("./pages/TradeOnlyPage"));
const WhatsCovered = lazy(() => import("./pages/WhatsCovered"));
const MakeAClaim = lazy(() => import("./pages/MakeAClaim"));
import NoFrameGuard from "./components/partner/NoFrameGuard";
const PartnerCheckout = lazy(() => import("./pages/partner/PartnerCheckout"));
const PartnerCheckoutSuccess = lazy(() => import("./pages/partner/PartnerCheckoutSuccess"));
const FAQTraders = lazy(() => import("./pages/FAQTraders"));
const WhyChooseUs = lazy(() => import("./pages/dealer-portal/WhyChooseUs"));
const DealerTradeTerms = lazy(() => import("./pages/dealer-portal/DealerTradeTerms"));
const CustomerQuotePage = lazy(() => import("./pages/dealer-portal/CustomerQuotePage"));
const LiveQuotePage = lazy(() => import("./pages/LiveQuotePage"));
const ThankYou = lazy(() => import("./pages/ThankYou"));
const PaymentReceived = lazy(() => import("./pages/PaymentReceived"));
const PaymentFallback = lazy(() => import("./pages/PaymentFallback"));
const StripePayment = lazy(() => import("./pages/StripePayment"));
const Cart = lazy(() => import("./pages/Cart"));
const Widget = lazy(() => import("./pages/Widget"));
const Terms = lazy(() => import("./pages/Terms"));
const Protected = lazy(() => import("./pages/Protected"));
const Claims = lazy(() => import("./pages/Claims"));
const CancelWarranty = lazy(() => import("./pages/CancelWarranty"));
const ContactUs = lazy(() => import("./pages/ContactUs"));
const Complaints = lazy(() => import("./pages/Complaints"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogArticle = lazy(() => import("./pages/BlogArticle"));
const AdminConversionFire = lazy(() => import("./pages/AdminConversionFire"));
const CookiePolicy = lazy(() => import("./pages/CookiePolicy"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const WarrantyPlan = lazy(() => import("./pages/WarrantyPlan"));
const BuyCarWarranty = lazy(() => import("./pages/BuyCarWarranty"));
const VanWarrantyNew = lazy(() => import("./pages/VanWarrantyNew"));
const EVWarranty = lazy(() => import("./pages/EVWarranty"));
const MotorbikeWarranty = lazy(() => import("./pages/MotorbikeWarranty"));
const MotorcycleWarranty = lazy(() => import("./pages/MotorcycleWarranty"));
const CarExtendedWarranty = lazy(() => import("./pages/CarExtendedWarranty"));
const WarrantyTypes = lazy(() => import("./pages/WarrantyTypes"));
const DiscountsOffers = lazy(() => import("./pages/DiscountsOffers"));
const BMWWarrantyLanding = lazy(() => import("./pages/warranty-types/BMWWarrantyLanding"));
const MercedesWarrantyLanding = lazy(() => import("./pages/warranty-types/MercedesWarrantyLanding"));
const VanWarrantyLanding = lazy(() => import("./pages/warranty-types/VanWarrantyLanding"));
const MotorbikeWarrantyLanding = lazy(() => import("./pages/warranty-types/MotorbikeWarrantyLanding"));
const HondaWarrantyLanding = lazy(() => import("./pages/warranty-types/HondaWarrantyLanding"));
const ToyotaWarrantyLanding = lazy(() => import("./pages/warranty-types/ToyotaWarrantyLanding"));
const FordWarrantyLanding = lazy(() => import("./pages/warranty-types/FordWarrantyLanding"));
const KiaWarrantyLanding = lazy(() => import("./pages/warranty-types/KiaWarrantyLanding"));
const HyundaiWarrantyLanding = lazy(() => import("./pages/warranty-types/HyundaiWarrantyLanding"));
const MGWarrantyLanding = lazy(() => import("./pages/warranty-types/MGWarrantyLanding"));
const SkodaWarrantyLanding = lazy(() => import("./pages/warranty-types/SkodaWarrantyLanding"));
const AudiWarrantyLanding = lazy(() => import("./pages/warranty-types/AudiWarrantyLanding"));
const NissanWarrantyLanding = lazy(() => import("./pages/warranty-types/NissanWarrantyLanding"));
const PeugeotWarrantyLanding = lazy(() => import("./pages/warranty-types/PeugeotWarrantyLanding"));
const VauxhallWarrantyLanding = lazy(() => import("./pages/warranty-types/VauxhallWarrantyLanding"));
const VolvoWarrantyLanding = lazy(() => import("./pages/warranty-types/VolvoWarrantyLanding"));
const CitroenWarrantyLanding = lazy(() => import("./pages/warranty-types/CitroenWarrantyLanding"));
const EVWarrantyLanding = lazy(() => import("./pages/warranty-types/EVWarrantyLanding"));
const ClaimUpdateForm = lazy(() => import("./pages/ClaimUpdateForm"));
const HybridWarrantyLanding = lazy(() => import("./pages/warranty-types/HybridWarrantyLanding"));
const PHEVWarrantyLanding = lazy(() => import("./pages/warranty-types/PHEVWarrantyLanding"));
const VolkswagenWarrantyLanding = lazy(() => import("./pages/warranty-types/VolkswagenWarrantyLanding"));
const SmartWarrantyLanding = lazy(() => import("./pages/warranty-types/SmartWarrantyLanding"));
const PorscheWarrantyLanding = lazy(() => import("./pages/warranty-types/PorscheWarrantyLanding"));
const AlfaRomeoWarrantyLanding = lazy(() => import("./pages/warranty-types/AlfaRomeoWarrantyLanding"));
const LexusWarrantyLanding = lazy(() => import("./pages/warranty-types/LexusWarrantyLanding"));
const DaciaWarrantyLanding = lazy(() => import("./pages/warranty-types/DaciaWarrantyLanding"));
const JeepWarrantyLanding = lazy(() => import("./pages/warranty-types/JeepWarrantyLanding"));
const SubaruWarrantyLanding = lazy(() => import("./pages/warranty-types/SubaruWarrantyLanding"));
const SsangYongWarrantyLanding = lazy(() => import("./pages/warranty-types/SsangYongWarrantyLanding"));
const MiniWarrantyLanding = lazy(() => import("./pages/warranty-types/MiniWarrantyLanding"));
const DodgeWarrantyLanding = lazy(() => import("./pages/warranty-types/DodgeWarrantyLanding"));
const ChevroletWarrantyLanding = lazy(() => import("./pages/warranty-types/ChevroletWarrantyLanding"));
const BYDWarrantyLanding = lazy(() => import("./pages/warranty-types/BYDWarrantyLanding"));
const ChryslerWarrantyLanding = lazy(() => import("./pages/warranty-types/ChryslerWarrantyLanding"));
const SuzukiWarrantyLanding = lazy(() => import("./pages/warranty-types/SuzukiWarrantyLanding"));
const InfinitiWarrantyLanding = lazy(() => import("./pages/warranty-types/InfinitiWarrantyLanding"));
const MitsubishiWarrantyLanding = lazy(() => import("./pages/warranty-types/MitsubishiWarrantyLanding"));
const CadillacWarrantyLanding = lazy(() => import("./pages/warranty-types/CadillacWarrantyLanding"));
const TeslaWarrantyLanding = lazy(() => import("./pages/warranty-types/TeslaWarrantyLanding"));
const HyundaiWarranty = lazy(() => import("./pages/HyundaiWarranty"));
const AudiWarranty = lazy(() => import("./pages/AudiWarranty"));
const MercedesWarranty = lazy(() => import("./pages/MercedesWarranty"));
const VolkswagenWarranty = lazy(() => import("./pages/VolkswagenWarranty"));
const FordWarranty = lazy(() => import("./pages/FordWarranty"));
const NissanWarranty = lazy(() => import("./pages/NissanWarranty"));
const LandRoverWarranty = lazy(() => import("./pages/LandRoverWarranty"));
const JaguarWarranty = lazy(() => import("./pages/JaguarWarranty"));
const SkodaWarranty = lazy(() => import("./pages/SkodaWarranty"));
const BMWWarranty = lazy(() => import("./pages/BMWWarranty"));
const UsedCarWarrantyUK = lazy(() => import("./pages/UsedCarWarrantyUK"));
const DynamicLandingPage = lazy(() => import("./pages/DynamicLandingPage"));
const WarrantyTransfer = lazy(() => import("./pages/WarrantyTransfer"));

// Admin and auth pages
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const CustomerDashboard = lazy(() => import("./pages/CustomerDashboard"));
const PasswordReset = lazy(() => import("./components/PasswordReset"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const QuickPasswordReset = lazy(() => import("./pages/QuickPasswordReset"));
const QuickResetTest = lazy(() => import("./pages/QuickResetTest"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const StepTest = lazy(() => import("./pages/StepTest"));
const SetupAdmin = lazy(() => import("./pages/SetupAdmin"));
const UpdateAdminCredentials = lazy(() => import("./pages/UpdateAdminCredentials"));
const RequestAccess = lazy(() => import("./pages/RequestAccess"));

// Dealer Portal pages
const DealerLogin = lazy(() => import("./pages/dealer-portal/DealerLogin"));
const DealerDashboard = lazy(() => import("./pages/dealer-portal/DealerDashboard"));
const DealerQuotesList = lazy(() => import("./pages/dealer-portal/DealerQuotesList"));
const DealerWarrantiesList = lazy(() => import("./pages/dealer-portal/DealerWarrantiesList"));
const DealerStartClaim = lazy(() => import("./pages/dealer-portal/claims/StartClaim"));
const DealerAnalytics = lazy(() => import("./pages/dealer-portal/DealerAnalytics"));
const DealerCustomersList = lazy(() => import("./pages/dealer-portal/DealerCustomersList"));
const DealerDocuments = lazy(() => import("./pages/dealer-portal/DealerDocuments"));
/**
 * The old vehicle-details step is retired: registration entry now lives on the
 * pricing page, so every legacy quote-entry URL lands there with any ?reg= kept.
 */
const DealerQuoteEntry = () => {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  params.set('new', '1');
  return <Navigate to={`${DEALER_NEW_QUOTE_URL.split('?')[0]}?${params.toString()}`} replace />;
};
const DealerInvoicingEntry = () => {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  params.set('tab', 'payments');
  return <Navigate to={`/dealer-portal/warranties?${params.toString()}`} replace />;
};
const DealerJourneyStep2 = lazy(() => import("./pages/dealer-portal/journey/Step2Customer"));
const DealerJourneyStep3 = lazy(() => import("./pages/dealer-portal/journey/Step3Pricing"));
const DealerJourneyStep4 = lazy(() => import("./pages/dealer-portal/journey/Step4Checkout"));
const DealerJourneyStep5 = lazy(() => import("./pages/dealer-portal/journey/Step5Confirmation"));
const DealerClaimHandling = lazy(() => import("./pages/dealer-portal/journey/ClaimHandling"));
const FullWarrantyService = lazy(() => import("./pages/dealer-portal/FullWarrantyService"));
const ClaimsHandlingService = lazy(() => import("./pages/dealer-portal/ClaimsHandlingService"));
const FinanceApplicationsList = lazy(() => import("./pages/dealer-portal/applications/FinanceApplicationsList"));
const FinanceApplicationNew = lazy(() => import("./pages/dealer-portal/applications/FinanceApplicationNew"));
const FinanceApplicationDetail = lazy(() => import("./pages/dealer-portal/applications/FinanceApplicationDetail"));
const DealerApiKeys = lazy(() => import("./pages/dealer-portal/settings/DealerApiKeys"));
const DealerProfileSettings = lazy(() => import("./pages/dealer-portal/settings/DealerProfile"));
const DealerApiDocs = lazy(() => import("./pages/dealer-portal/settings/DealerApiDocs"));
const DealerWidget = lazy(() => import("./pages/DealerWidget"));
import { DealerJourneyProvider } from "@/contexts/DealerJourneyContext";
import { MANAGE_MY_CLAIM_ENABLED, COMPREHENSIVE_QUOTE_URL } from "@/lib/dealerProductAvailability";


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10 * 60 * 1000, // 10 minutes - increased for better caching
      gcTime: 30 * 60 * 1000, // 30 minutes - keep cached data longer
      retry: 1, // Reduced retries for faster failure handling
      refetchOnWindowFocus: false, // Prevent unnecessary refetches
      refetchOnReconnect: false,
      refetchOnMount: false,
    },
  },
});

const App = () => {
  // Redirect www to non-www on mount and preload critical routes
  useEffect(() => {
    redirectWwwToNonWww();
    
    // Preload critical routes after initial load
    if (document.readyState === 'complete') {
      preloadCriticalRoutes();
    } else {
      window.addEventListener('load', preloadCriticalRoutes);
      return () => window.removeEventListener('load', preloadCriticalRoutes);
    }
  }, []);

  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <SubscriptionProvider>
        <CartProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <PortalSessionBoundary>
            <ScrollToTop />
            <PageViewTracker />
            <PageViewLogger />
            <ConditionalCookieBanner />
            <div className="min-h-screen flex flex-col w-full">
              {/* Global StickyNavigation removed — pages now render <DealerPublicHeader /> directly */}
              <ConditionalSeasonalBanner />
              <ConditionalMain>
                <RouteSuspenseBoundary>
                  <Routes>
                    <Route path="/" element={<DealerHome />} />
                    <Route path="/home" element={<DealerHome />} />
                    <Route path="/home/" element={<DealerHome />} />
                    <Route path="/faq/" element={<TradeOnlyPage />} />
                    <Route path="/faq/traders" element={<FAQTraders />} />
                    <Route path="/faq/traders/" element={<FAQTraders />} />
                    <Route path="/customer-quote" element={<CustomerQuotePage />} />
                    <Route path="/why-choose-us" element={<WhyChooseUs />} />
                    <Route path="/why-choose-us/" element={<WhyChooseUs />} />
                    <Route path="/thank-you/" element={<ThankYou />} />
                    <Route path="/payment-received/" element={<PaymentReceived />} />
                    <Route path="/payment-fallback/" element={<PaymentFallback />} />
                    <Route path="/checkout/payment/" element={<StripePayment />} />
                    <Route path="/cart/" element={<Cart />} />
                    <Route path="/widget/" element={<Widget />} />
                    <Route path="/dealer-widget" element={<DealerWidget />} />
                    <Route path="/dealer-widget/" element={<DealerWidget />} />
                    
                    <Route path="/auth/" element={<Auth />} />
                    <Route path="/sales-login/" element={<Navigate to="/auth/" replace />} />
                    <Route path="/admin/" element={<AdminDashboard />} />
                    <Route path="/admin-dashboard/" element={<AdminDashboard />} />
                    <Route path="/customer-dashboard/" element={<CustomerDashboard />} />
                    <Route path="/forgot-password/" element={<ForgotPassword />} />
                    <Route path="/reset-password/" element={<PasswordReset />} />
                    <Route path="/password-reset/" element={<ResetPassword />} />
                    <Route path="/quick-reset/" element={<QuickResetTest />} />
                    <Route path="/setup-admin/" element={<SetupAdmin />} />
                    <Route path="/update-admin/" element={<UpdateAdminCredentials />} />
                    <Route path="/request-access/" element={<RequestAccess />} />
                    <Route path="/admin-conversion-fire/" element={<AdminConversionFire />} />
                    <Route path="/terms/" element={<Terms />} />
                    <Route path="/cookies/" element={<CookiePolicy />} />
                    <Route path="/privacy/" element={<PrivacyPolicy />} />
                    {/* Former retail public pages — all now served by the trade-only Panda Protect landing.
                        Bespoke trade pages can replace any individual route below as needed. */}
                    <Route path="/what-is-covered/" element={<WhatsCovered />} />
                    <Route path="/claims/" element={<TradeOnlyPage />} />
                    <Route path="/make-a-claim/" element={<MakeAClaim />} />
                    <Route path="/partner/checkout" element={<NoFrameGuard><PartnerCheckout /></NoFrameGuard>} />
                    <Route path="/partner/checkout/success" element={<NoFrameGuard><PartnerCheckoutSuccess /></NoFrameGuard>} />
                    <Route path="/cancel-warranty" element={<CancelWarranty />} />
                    <Route path="/cancel-warranty/" element={<CancelWarranty />} />
                    <Route path="/warranty-transfer/" element={<TradeOnlyPage />} />
                    <Route path="/contact-us/" element={<ContactUs />} />
                    <Route path="/complaints/" element={<TradeOnlyPage />} />
                    <Route path="/thewarrantyhub/" element={<Blog />} />
                    <Route path="/thewarrantyhub/:slug/" element={<BlogArticle />} />
                    <Route path="/quote/:token" element={<LiveQuotePage />} />
                    <Route path="/quote/:token/success" element={<LiveQuotePage />} />
                    <Route path="/warranty-plan/" element={<TradeOnlyPage />} />
                    <Route path="/buy-a-used-car-warranty-reliable-warranties/" element={<TradeOnlyPage />} />
                    <Route path="/discount-promo-offers/" element={<TradeOnlyPage />} />
                    <Route path="/discounts-offers/" element={<Navigate to="/discount-promo-offers/" replace />} />
                    <Route path="/van-warranty/" element={<TradeOnlyPage />} />
                    <Route path="/ev-warranty/" element={<TradeOnlyPage />} />
                    <Route path="/motorbike-repair-warranty-uk-warranties/" element={<TradeOnlyPage />} />
                    <Route path="/motorcycle-warranty/" element={<TradeOnlyPage />} />
                    <Route path="/car-extended-warranty/" element={<TradeOnlyPage />} />
                    <Route path="/car-extended-warranty/:brand/" element={<TradeOnlyPage />} />
                    <Route path="/car-extended-warranty/:brand" element={<TradeOnlyPage />} />
                    <Route path="/used-car-warranty-uk/" element={<TradeOnlyPage />} />
                    <Route path="/warranty-types/" element={<TradeOnlyPage />} />
                    <Route path="/warranty-types/:brand" element={<TradeOnlyPage />} />
                    <Route path="/warranty-types/:brand/" element={<TradeOnlyPage />} />
                    <Route path="/claim-update/:token" element={<ClaimUpdateForm />} />
                    <Route path="/steptest" element={<StepTest />} />
                    
                    {/* Dealer Portal */}
                    <Route path="/dealer-portal" element={<DealerHome />} />
                    <Route path="/dealer-portal/" element={<DealerHome />} />
                    <Route path="/dealer-portal/coming-soon" element={<DealerComingSoon />} />
                    <Route path="/dealer-portal/full-warranty" element={<FullWarrantyService />} />
                    <Route path="/dealer-portal/claims-handling" element={<ClaimsHandlingService />} />
                    <Route path="/dealer-portal/trade-terms" element={<DealerTradeTerms />} />
                    <Route path="/dealer-portal/signup" element={<DealerComingSoon />} />
                    <Route path="/dealer-portal/login" element={<DealerLogin />} />
                    {/* Dealer portal app routes */}
                    <Route path="/dealer-portal/dashboard" element={<DealerDashboard />} />
                    <Route path="/dealer-portal/quotes/create" element={<DealerQuoteEntry />} />
                    <Route path="/dealer-portal/quotes" element={<DealerJourneyProvider><DealerQuotesList /></DealerJourneyProvider>} />
                    <Route path="/dealer-portal/warranties" element={<DealerWarrantiesList />} />
                    <Route path="/dealer-portal/invoicing" element={<DealerInvoicingEntry />} />
                    <Route path="/dealer-portal/claims" element={<Navigate to="/dealer-portal/dashboard" replace />} />
                    <Route path="/dealer-portal/claims/new" element={<DealerStartClaim />} />
                    <Route path="/dealer-portal/customers" element={<DealerCustomersList />} />
                    <Route path="/dealer-portal/documents" element={<DealerDocuments />} />
                    <Route path="/dealer-portal/analytics" element={<DealerAnalytics />} />
                    {/* Dealer multi-step quote journey */}
                    <Route path="/dealer-portal/quote" element={<DealerQuoteEntry />} />
                    <Route path="/dealer-portal/quote/vehicle" element={<DealerQuoteEntry />} />
                    <Route path="/dealer-portal/quote/customer" element={<RelaunchGate><DealerJourneyProvider><DealerJourneyStep2 /></DealerJourneyProvider></RelaunchGate>} />
                    <Route path="/dealer-portal/quote/pricing" element={<RelaunchGate><DealerJourneyProvider><DealerJourneyStep3 /></DealerJourneyProvider></RelaunchGate>} />
                    <Route path="/dealer-portal/quote/checkout" element={<RelaunchGate><DealerJourneyProvider><DealerJourneyStep4 /></DealerJourneyProvider></RelaunchGate>} />
                    <Route path="/dealer-portal/quote/confirmation" element={<DealerJourneyProvider><DealerJourneyStep5 /></DealerJourneyProvider>} />
                    <Route path="/dealer-portal/quote/claim-handling" element={MANAGE_MY_CLAIM_ENABLED ? <DealerJourneyProvider><DealerClaimHandling /></DealerJourneyProvider> : <Navigate to={COMPREHENSIVE_QUOTE_URL} replace />} />
                    <Route path="/dealer-portal/applications" element={<FinanceApplicationsList />} />
                    <Route path="/dealer-portal/applications/new" element={<FinanceApplicationNew />} />
                    <Route path="/dealer-portal/applications/:id" element={<FinanceApplicationDetail />} />
                    <Route path="/dealer-portal/settings/api" element={<DealerApiKeys />} />
                    <Route path="/dealer-portal/settings/profile" element={<DealerProfileSettings />} />
                    <Route path="/dealer-portal/api-docs" element={<DealerApiDocs />} />

                    {/* Dealer Admin merged into /admin-dashboard — redirect legacy links */}
                    <Route path="/dealer-admin/*" element={<DealerAdminRedirect />} />

                    <Route path="/:slug" element={<DynamicLandingPage />} />
                    
                    {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </RouteSuspenseBoundary>
              </ConditionalMain>
              <ConditionalFooter />
            </div>
            </PortalSessionBoundary>
          </BrowserRouter>
        </CartProvider>
      </SubscriptionProvider>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

export default App;
