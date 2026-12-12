import { canAccessFooterSettings } from '@/lib/publicContact';
import { PendingSignupBadge } from '@/components/admin/PendingSignups';
import { PendingCancellationBadge } from '@/components/admin/PendingCancellationBadge';
import { canManageDealerPromos } from '@/lib/dealerPromoAccess';
import { SidebarAlertSlotTarget } from '@/components/admin/SidebarAlertSlot';
import { canManagePartners } from '@/lib/partnerCheckout';
import { PANDA_SECTION_ORDER, BDM_ROLE_TABS, MANAGER_ROLE_TABS } from '@/lib/pandaAdminSections';
import { filterSectionsBySearch } from '@/lib/adminSectionSearch';
import { Input } from '@/components/ui/input';
import { canAccessSalesAnalytics } from '@/lib/salesAnalyticsAccess';
import React, { useState, useEffect, useMemo } from 'react';
import { Users, FileText, Car, BarChart3, Mail, MailX, Settings, Menu, X, TestTube, Percent, Shield, FolderOpen, Receipt, MessageSquare, MessageCircle, PenTool, ShoppingCart, Calculator, GripVertical, UserPlus, Clock, Globe, Target, Lightbulb, CalendarClock, Star, Megaphone, Eye, Trophy, Database, ChevronsUpDown, Check, Ban, LogOut, UserCog, FlaskConical, AlertTriangle, RotateCcw, Repeat, Gem, Wifi, PanelLeftClose, PanelLeftOpen, PhoneCall, PoundSterling, Signpost, Gift, Building2, Search } from 'lucide-react';
import { useAdminSidebarCollapsed } from '@/hooks/useAdminSidebarCollapsed';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { SidebarTeamSwitcher } from './SidebarTeamSwitcher';
import { useNewLeadAlert } from '@/hooks/useNewLeadAlert';

const FreshLeadBubble: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const { lead } = useNewLeadAlert();
  if (!lead) return null;
  if (compact) {
    return (
      <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-orange-500 ring-2 ring-white animate-pulse" />
    );
  }
  return (
    <span className="ml-auto flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-bold uppercase tracking-wide animate-pulse">
      🔥 New
    </span>
  );
};

export interface Tab {
  id: string;
  label: string;
  icon: React.ComponentType<any>;
  description: string;
}

interface AdminSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  userRole?: string | null;
  userPermissions?: Record<string, boolean> | null;
}

interface SortableTabProps {
  tab: Tab;
  isActive: boolean;
  onClick: () => void;
  collapsed?: boolean;
}

const CLAIMS_AGENT_TABS = ['claims', 'complaints', 'customers', 'discount-codes', 'discounts-given', 'cancellations', 'refunds-paid', 'staff-hub', 'agent-feedback', 'unsubscribe', 'account'];
const CLAIMS_MANAGER_TABS = ['claims', 'complaints', 'hr', 'staff-hub', 'agent-feedback', 'unsubscribe', 'account'];

const hasExplicitTopLevelTabPermissions = (permissions?: Record<string, boolean> | null) => {
  return !!permissions && Object.keys(permissions).some(key => /^tab_[^_]+$/.test(key));
};

const SortableTab: React.FC<SortableTabProps> = ({ tab, isActive, onClick, collapsed }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: tab.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const Icon = tab.icon;
  const showFreshBubble = tab.id === 'new-leads';

  if (collapsed) {
    return (
      <div ref={setNodeRef} style={style} className="relative group">
        <Tooltip delayDuration={100}>
          <TooltipTrigger asChild>
            <button
              onClick={onClick}
              aria-label={tab.label}
              className={`w-full flex items-center justify-center py-3 hover:bg-gray-50 transition-colors ${
                isActive ? 'bg-orange-50 border-r-4 border-orange-600 text-orange-700' : 'text-gray-700'
              }`}
            >
              <Icon className={`h-5 w-5 ${isActive ? 'text-orange-600' : 'text-gray-500'}`} />
              {showFreshBubble && <FreshLeadBubble compact />}
              {tab.id === 'dealer-dealers' && <PendingSignupBadge compact />}
              {tab.id === 'dealer-cancellations' && <PendingCancellationBadge compact />}
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" className="text-xs font-medium">{tab.label}</TooltipContent>
        </Tooltip>
      </div>
    );
  }

  return (
    <div ref={setNodeRef} style={style} className="relative group">
      <button
        onClick={onClick}
        className={`w-full text-left px-4 lg:px-6 py-3 lg:py-4 flex items-start space-x-3 hover:bg-gray-50 transition-colors ${
          isActive 
            ? 'bg-orange-50 border-r-4 border-orange-600 text-orange-700' 
            : 'text-gray-700'
        }`}
      >
        <div
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <GripVertical className="h-5 w-5 text-gray-400" />
        </div>
        <Icon className={`h-5 w-5 mt-0.5 flex-shrink-0 ${
          isActive ? 'text-orange-600' : 'text-gray-500'
        }`} />
        <div className="min-w-0 flex-1">
          <div className="font-medium text-sm lg:text-base">{tab.label}</div>
          <div className="text-xs text-gray-500 mt-1 hidden lg:block">{tab.description}</div>
        </div>
        {showFreshBubble && <FreshLeadBubble />}
        {tab.id === 'dealer-dealers' && <PendingSignupBadge />}
        {tab.id === 'dealer-cancellations' && <PendingCancellationBadge />}
      </button>
    </div>
  );
};

export const defaultTabs: Tab[] = [
  {
    id: 'concessions',
    label: 'Concessions',
    icon: Gift,
    description: 'Monthly free-month allowance caps and manager approvals'
  },
  {
    id: 'overview',
    label: 'Live Calls Data',
    icon: BarChart3,
    description: 'Your dials, talk time and missed calls — managers see every agent'
  },
  {
    id: 'new-leads',
    label: 'New Leads',
    icon: Target,
    description: 'Manage sales pipeline and lead assignments'
  },
  {
    id: 'call-tracking',
    label: 'Call rail',
    icon: PhoneCall,
    description: 'Inbound call tracking, assignments and analytics'
  },
  {
    id: 'recontact-leads',
    label: 'Recontact Leads',
    icon: Gem,
    description: 'Past enquiries ready for follow-up'
  },
  {
    id: 'renewals',
    label: 'Renewals',
    icon: Repeat,
    description: 'Renewals + upsells for active customers'
  },
  {
    id: 'get-quote',
    label: 'Quotes & Orders',
    icon: Calculator,
    description: 'Create quotes or confirm paid orders'
  },
  {
    id: 'agent-feedback',
    label: 'Agent Feedback',
    icon: MessageCircle,
    description: 'Log technical issues, customer feedback and lead timestamp problems'
  },
  {
    id: 'selling-tips',
    label: 'Sales Script',
    icon: Lightbulb,
    description: 'Sales script, tips and customer feedback'
  },
  {
    id: 'customers',
    label: 'Customers',
    icon: Users,
    description: 'Manage customer accounts and policies'
  },
  {
    id: 'plans',
    label: 'Terms & Conditions',
    icon: FileText,
    description: 'Upload Terms & Conditions and Platinum Plan PDFs'
  },
  {
    id: 'bulk-pricing',
    label: 'Bulk Pricing',
    icon: Receipt,
    description: 'Update pricing using CSV files'
  },
  {
    id: 'special-plans',
    label: 'Special Vehicle Plans',
    icon: Car,
    description: 'Manage EV, PHEV, and Motorbike plans'
  },
  {
    id: 'discount-codes',
    label: 'Discount Codes',
    icon: Percent,
    description: 'Manage discount codes and promotions'
  },
  {
    id: 'referrals',
    label: 'Referrals',
    icon: UserPlus,
    description: 'Track customer referrals and conversions'
  },
  {
    id: 'claims',
    label: 'Claims',
    icon: MessageSquare,
    description: 'Manage customer claim submissions'
  },
  {
    id: 'complaints',
    label: 'Complaints',
    icon: AlertTriangle,
    description: 'Manage customer complaints and resolutions'
  },
  {
    id: 'reviews',
    label: 'Reviews',
    icon: Star,
    description: 'Monitor Trustpilot and Google reviews'
  },
  {
    id: 'contact',
    label: 'Contact Submissions',
    icon: Mail,
    description: 'Manage customer contact form submissions'
  },
  {
    id: 'abandoned-carts',
    label: 'Abandoned Carts',
    icon: ShoppingCart,
    description: 'Track and follow up with incomplete purchases'
  },
  {
    id: 'marketing-audience',
    label: 'Marketing Contacts',
    icon: Megaphone,
    description: 'Unified mailing list for remarketing'
  },
  {
    id: 'emails',
    label: 'Email Hub',
    icon: Mail,
    description: 'Unified email management: templates, campaigns, analytics & automation'
  },
  {
    id: 'partners',
    label: 'Partners',
    icon: Building2,
    description: 'CRM suppliers selling Panda Protect on their websites'
  },
  {
    id: 'analytics',
    label: 'Sales analytics',
    icon: BarChart3,
    description: 'Customers, dealer signups, sales and revenue'
  },
  {
    id: 'page-analytics',
    label: 'Page Analytics',
    icon: Eye,
    description: 'Track page visits, traffic sources & Google Ads'
  },
  {
    id: 'google-ads',
    label: 'Marketing Analytics',
    icon: Target,
    description: 'Google Ads, Facebook Ads, conversions & ROAS'
  },
  {
    id: 'ab-testing',
    label: 'A/B Testing',
    icon: FlaskConical,
    description: 'Compare A vs B variants: visits, submissions, conversions'
  },
  {
    id: 'banners-billboards',
    label: 'Banners / Billboards',
    icon: Signpost,
    description: 'Offline campaign impact: sales by postcode area before vs after install'
  },
  {
    id: 'vehicle-stats',
    label: 'Vehicle Intelligence',
    icon: Car,
    description: 'Vehicle sales, make/model, age & mileage insights (management only)'
  },
  {
    id: 'lead-backup',
    label: 'Lead Backup & Recovery',
    icon: Database,
    description: 'Backup all contacts, export & sync to marketing'
  },
  {
    id: 'lead-teams',
    label: 'Lead Allocation',
    icon: Users,
    description: 'Assign agents to teams (red, blue, green) and manage lead routing'
  },
  {
    id: 'orr-test-lab',
    label: 'ORR Test Lab',
    icon: Users,
    description: 'Dry-run sandbox for Open Round Robin — synthetic leads only'
  },
  {
    id: 'price-updates',
    label: 'Price Updates',
    icon: FlaskConical,
    description: 'Test new Quotes & Orders pricing, then push it live (management only)'
  },
  {
    id: 'sms-tracking',
    label: 'ClickSend SMS',
    icon: MessageSquare,
    description: 'Live SMS volume, delivery status, failures and cost'
  },

  {
    id: 'user-permissions',
    label: 'User Permissions',
    icon: Shield,
    description: 'Manage admin user access and permissions'
  },
  {
    id: 'document-mapping',
    label: 'Document Mapping',
    icon: FolderOpen,
    description: 'Manage plan to document mappings'
  },
  {
    id: 'policy-documents',
    label: 'Policy Letters',
    icon: FileText,
    description: 'Generate printable A4 policy letters for customers'
  },
  {
    id: 'blogs-data',
    label: 'Blogs Data',
    icon: PenTool,
    description: 'Blog analytics, editor and SEO tools'
  },
  {
    id: 'landing-pages',
    label: 'Landing Pages',
    icon: Globe,
    description: 'Create SEO-optimised landing pages from homepage template'
  },
  {
    id: 'testing',
    label: 'Testing',
    icon: TestTube,
    description: 'Test accounts and test purchases'
  },
  {
    id: 'timesheets',
    label: 'Timesheets',
    icon: CalendarClock,
    description: 'Track work hours, deals and commissions'
  },
  {
    id: 'attendance',
    label: 'Attendance',
    icon: Wifi,
    description: 'See who is live in the CRM, idle, or offline (managers)'
  },
  {
    id: 'hr',
    label: 'HR',
    icon: Wifi,
    description: 'Work locations, staff directory, attendance, timesheets and access history (managers)'
  },
  {
    id: 'sales-scoreboard',
    label: 'Sales Scoreboard',
    icon: Trophy,
    description: 'Leaderboard, awards and sales competition'
  },
  {
    id: 'sales-agent-targets',
    label: 'Sales Agent Monthly Targets',
    icon: Target,
    description: 'Set each agent\'s monthly revenue target (managers) — agents see only their own'
  },
  {
    id: 'discounts-given',
    label: 'Discounts Given',
    icon: Percent,
    description: 'Track agent discounts vs retail pricing'
  },
  {
    id: 'cancellations',
    label: 'Cancellations',
    icon: Ban,
    description: 'Cancelled and refunded warranties for commission reconciliation'
  },
  {
    id: 'refunds-paid',
    label: 'Refunds Paid',
    icon: Ban,
    description: 'Refunds issued to customers for commission reconciliation'
  },
  {
    id: 'attribution-settings',
    label: 'Attribution Settings',
    icon: Target,
    description: 'Control how leads are tagged Organic / Google / Facebook'
  },
  {
    id: 'footer-settings',
    label: 'Footer settings',
    icon: Settings,
    description: 'Show or hide the public footer'
  },
  {
    id: 'feature-flags',
    label: 'Feature Flags',
    icon: Settings,
    description: 'Switch features on or off across the site (admin only)'
  },
  {
    id: 'ghl-sync-log',
    label: 'GHL Sync Log',
    icon: Database,
    description: 'Success / Error log for every push to GoHighLevel'
  },
  {
    id: 'staff-hub',
    label: 'Staff Hub',
    icon: FolderOpen,
    description: 'Staff policies, timesheet rules, holiday & handbook documents'
  },
  {
    id: 'unsubscribe',
    label: 'Unsubscribe',
    icon: MailX,
    description: 'Opt a customer out of all marketing emails by entering their email'
  },
  {
    id: 'bdm-allocation',
    label: 'BDM allocation',
    icon: Ban,
    description: 'Give town access and block leads per person'
  },
  {
    id: 'bdm-contacts',
    label: 'BDM contacts',
    icon: PhoneCall,
    description: 'Dealership prospects, calls, follow-ups and pipeline'
  },
  {
    id: 'dealer-overview',
    label: 'Dealer Overview',
    icon: Building2,
    description: 'Dealer channel performance at a glance'
  },
  {
    id: 'dealer-signups',
    label: 'Dealer Signups',
    icon: UserPlus,
    description: 'Approve or decline trade warranty signup requests'
  },
  {
    id: 'dealer-dealers',
    label: 'Dealers',
    icon: Users,
    description: 'All registered dealer accounts'
  },
  {
    id: 'dealer-traders',
    label: 'Traders',
    icon: Building2,
    description: 'Approved traders on the network'
  },
  {
    id: 'dealer-sales',
    label: 'Dealer Sales',
    icon: ShoppingCart,
    description: 'Warranty sales made through dealers'
  },
  {
    id: 'dealer-invoices',
    label: 'Dealer Invoices',
    icon: Receipt,
    description: 'Dealer invoicing and payment status'
  },
  {
    id: 'dealer-paylater',
    label: 'Pay Later Rules',
    icon: Receipt,
    description: 'When dealers can choose Invoice me at checkout'
  },
  {
    id: 'dealer-profile-changes',
    label: 'Profile Changes',
    icon: Receipt,
    description: 'Approve dealer company name changes'
  },
  {
    id: 'callback-requests',
    label: 'Call-back requests',
    icon: Receipt,
    description: 'Website call-back requests'
  },
  {
    id: 'dealer-cancellations',
    label: 'Cancellation Requests',
    icon: Receipt,
    description: 'Process dealer cancellation requests, fees and refunds'
  },
  {
    id: 'trader-pricing',
    label: 'Trader Pricing',
    icon: Calculator,
    description: 'Trade pricing configuration'
  },
  {
    id: 'dealer-finance',
    label: 'Dealer Finance',
    icon: PoundSterling,
    description: 'Finance applications, lenders, rules and payouts'
  },
  {
    id: 'account',
    label: 'Account Settings',
    icon: Settings,
    description: 'Manage your account and password'
  }
];


// Keep only Panda Protect sections, in the agreed order and with their names.
const pandaize = (tabs: Tab[]): Tab[] => {
  const byId = new Map(tabs.map(t => [t.id, t]));
  return PANDA_SECTION_ORDER
    .filter(s => byId.has(s.id))
    .map(s => ({ ...byId.get(s.id)!, label: s.label, description: s.description }));
};

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ activeTab, onTabChange, userRole, userPermissions }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [tabs, setTabs] = useState<Tab[]>(defaultTabs);
  const { collapsed, toggle: toggleCollapsed } = useAdminSidebarCollapsed();
  const navigate = useNavigate();

  // Load the current user's workstream flags from lead_team_members so unticking
  // "New Leads" / "Recontact Leads" / "Renewals" in the Lead Types column of the
  // Allocation Matrix actually hides the matching sidebar tab for that agent.
  const [workstreamFlags, setWorkstreamFlags] = useState<{
    new_leads: boolean;
    recontact: boolean;
    renewals: boolean;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!userRole || !['sales', 'sales_lead', 'sales_manager'].includes(userRole)) {
        setWorkstreamFlags(null);
        return;
      }
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;
      const { data: adminUser } = await supabase
        .from('admin_users')
        .select('id')
        .eq('user_id', userData.user.id)
        .maybeSingle();
      if (!adminUser?.id) return;
      const { data: members } = await supabase
        .from('lead_team_members')
        .select('workstream_new_leads, workstream_recontact, workstream_renewals')
        .eq('admin_user_id', adminUser.id);
      if (cancelled) return;
      // An agent may belong to more than one team — grant the tab if ANY
      // team membership enables the workstream. If they belong to no team at
      // all, keep tabs visible (nothing to filter by).
      if (!members || members.length === 0) {
        setWorkstreamFlags(null);
        return;
      }
      setWorkstreamFlags({
        new_leads: members.some(m => m.workstream_new_leads === true),
        recontact: members.some(m => m.workstream_recontact === true),
        renewals:  members.some(m => m.workstream_renewals === true),
      });
    })();
    return () => { cancelled = true; };
  }, [userRole]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('masterAdmin');
    navigate('/auth');
  };

  const handleChangeUser = async () => {
    // Sign out and return to login so a different user can sign in
    await supabase.auth.signOut();
    localStorage.removeItem('masterAdmin');
    navigate('/auth');
  };


  // Filter tabs based on user role and permissions
  const getVisibleTabs = () => {
    // Super admins, admins and dev_testers see all tabs (admins filtered by permissions)
    if (userRole === 'super_admin' || userRole === 'dev_tester') {
      return defaultTabs;
    }
    
    // Tabs that are super_admin / dev_tester only by default.
    // Even Admin role must be explicitly granted via tab_<id> = true.
    const SUPER_ADMIN_ONLY_TABS = new Set<string>(['plans']);

    // Administrators: full access except tabs explicitly denied in permissions,
    // and excluding super-admin-only tabs unless explicitly granted.
    if (userRole === 'admin') {
      return defaultTabs.filter(tab => {
        const permKey = `tab_${tab.id}`;
        if (SUPER_ADMIN_ONLY_TABS.has(tab.id)) {
          return userPermissions?.[permKey] === true;
        }
        if (userPermissions && permKey in userPermissions && userPermissions[permKey] === false) {
          return false;
        }
        return true;
      });
    }
    
    if (userRole === 'bdm' || userRole === 'manager') {
      const ids = userRole === 'bdm' ? BDM_ROLE_TABS : MANAGER_ROLE_TABS;
      return defaultTabs.filter(tab => ids.includes(tab.id));
    }

    if (userRole === 'blog_writer') {
      // Blog writers see blogs-data and landing-pages tabs + Staff Hub
      return defaultTabs.filter(tab => tab.id === 'blogs-data' || tab.id === 'landing-pages' || tab.id === 'staff-hub' || tab.id === 'unsubscribe' || tab.id === 'account');
    }

    if (userRole === 'lead_gen') {
      const leadGenTabIds = new Set([
        'agent-feedback',
        'new-leads', 'recontact-leads', 'get-quote', 'customers',
        'abandoned-carts', 'marketing-audience', 'emails',
        'analytics', 'page-analytics', 'google-ads',
        'call-tracking',
        'selling-tips', 'discount-codes', 'staff-hub', 'unsubscribe', 'account'
      ]);
      if (userPermissions && Object.keys(userPermissions).length > 0) {
        defaultTabs.forEach(tab => {
          const permKey = `tab_${tab.id}`;
          if (userPermissions[permKey] === true) leadGenTabIds.add(tab.id);
          if (userPermissions[permKey] === false && tab.id !== 'unsubscribe') leadGenTabIds.delete(tab.id);
        });
      }
      return defaultTabs.filter(tab => leadGenTabIds.has(tab.id));
    }
    
    if (userRole === 'sales_lead') {
      const salesLeadTabIds = ['new-leads', 'call-tracking', 'recontact-leads', 'get-quote', 'sales-scoreboard', 'customers', 'collect-payments', 'analytics', 'selling-tips', 'discount-codes', 'timesheets', 'staff-hub', 'lead-teams', 'agent-feedback', 'unsubscribe', 'account'];
      return defaultTabs.filter(tab => salesLeadTabIds.includes(tab.id));
    }

    if (userRole === 'sales_manager' || userRole === 'performance_manager') {
      // Managers should see exactly the saved tab access from User Permissions when set.
      if (hasExplicitTopLevelTabPermissions(userPermissions)) {
        return defaultTabs.filter(tab =>
          tab.id === 'account' ||
          tab.id === 'unsubscribe' ||
          tab.id === 'call-tracking' ||
          tab.id === 'collect-payments' ||
          userPermissions?.[`tab_${tab.id}`] === true
        );
      }

      const baseIds = new Set(['overview', 'concessions', 'new-leads', 'call-tracking', 'call-stats', 'recontact-leads', 'get-quote', 'sales-scoreboard', 'sales-agent-targets', 'customers', 'collect-payments', 'analytics', 'vehicle-stats', 'selling-tips', 'discount-codes', 'timesheets', 'hr', 'staff-hub', 'lead-teams', 'agent-feedback', 'orr-test-lab', 'price-updates', 'sms-tracking', 'user-permissions', 'claims', 'unsubscribe', 'account']);
      return defaultTabs.filter(tab => baseIds.has(tab.id));
    }

    if (userRole === 'accounts_manager' || userRole === 'accounts_payroll') {
      const accountsTabIds = ['customers', 'dealer-cancellations', 'timesheets', 'hr', 'analytics', 'user-permissions', 'price-updates', 'discounts-given', 'cancellations', 'refunds-paid', 'staff-hub', 'agent-feedback', 'unsubscribe', 'account'];
      return defaultTabs.filter(tab => accountsTabIds.includes(tab.id));
    }

    if (userRole === 'claims_agent' || userRole === 'claims_manager') {
      const defaultClaimsTabIds = userRole === 'claims_agent' ? CLAIMS_AGENT_TABS : CLAIMS_MANAGER_TABS;
      if (userPermissions && Object.keys(userPermissions).length > 0) {
        const allowedIds = new Set(defaultClaimsTabIds);
        defaultTabs.forEach(tab => {
          const permKey = `tab_${tab.id}`;
          if (userPermissions[permKey] === true) allowedIds.add(tab.id);
          if (userPermissions[permKey] === false && tab.id !== 'unsubscribe') allowedIds.delete(tab.id);
        });
        return defaultTabs.filter(tab => allowedIds.has(tab.id));
      }

      return defaultTabs.filter(tab => defaultClaimsTabIds.includes(tab.id));
    }

    if (userRole === 'accounts') {
      const accountsTabIds = ['new-leads', 'get-quote', 'customers', 'dealer-cancellations', 'discount-codes', 'price-updates', 'discounts-given', 'cancellations', 'refunds-paid', 'policy-documents', 'timesheets', 'staff-hub', 'agent-feedback', 'unsubscribe', 'account'];
      return defaultTabs.filter(tab => accountsTabIds.includes(tab.id));
    }

    if (userRole === 'sales') {
      // Default sales agent tabs — concessions settings are management-only, but free months
      // buttons remain available in Quotes & Orders for sales agents who have allowance.
      const defaultSalesTabIds = ['overview', 'new-leads', 'recontact-leads', 'get-quote', 'sales-scoreboard', 'selling-tips', 'discount-codes', 'timesheets', 'staff-hub', 'agent-feedback', 'unsubscribe', 'account'];


      if (userPermissions && Object.keys(userPermissions).length > 0) {
        const allowedIds = new Set(defaultSalesTabIds);
        defaultTabs.forEach(tab => {
          const permKey = `tab_${tab.id}`;
          if (userPermissions[permKey] === true) allowedIds.add(tab.id);
        });
        return defaultTabs.filter(tab => allowedIds.has(tab.id));
      }

      return defaultTabs.filter(tab => defaultSalesTabIds.includes(tab.id));
    }
    
    
    // For member, viewer, guest - check tab permissions
    if (userPermissions && Object.keys(userPermissions).length > 0) {
      const allowedTabs = defaultTabs.filter(tab => {
        const permKey = `tab_${tab.id}`;
        // Always show account settings
        if (tab.id === 'account') return true;
        // Check specific permission for the tab
        return userPermissions[permKey] === true;
      });
      
      // If no tabs are permitted, show at least account settings
      return allowedTabs.length > 0 ? allowedTabs : defaultTabs.filter(tab => tab.id === 'account');
    }
    
    // Fallback for member/viewer/guest without specific permissions - show common tabs
    // Admin role already returns all tabs above
    return defaultTabs;
  };

  // Apply explicit per-user tab grants/revokes from User Permissions on top of the
  // role's default tab list, so management can toggle any tab (e.g. recontact-leads)
  // on or off for any user regardless of their role's defaults.
  const applyExplicitPermissionOverrides = (tabs: Tab[]) => {
    if (!userPermissions || Object.keys(userPermissions).length === 0) return tabs;
    // Live Calls Data stays visible for sales staff — what they see inside is
    // controlled by their call data scope (off / own / team / all).
    const salesLike = userRole === 'sales' || userRole === 'sales_lead' || userRole === 'sales_manager' || userRole === 'performance_manager';
    const allowed = new Map(tabs.map(t => [t.id, t]));
    if (salesLike) allowed.set('overview', defaultTabs.find(t => t.id === 'overview')!);
    defaultTabs.forEach(tab => {
      const permKey = `tab_${tab.id}`;
      if (!(permKey in userPermissions)) return;
      if (userPermissions[permKey] === true) {
        allowed.set(tab.id, tab);
      } else if (
        userPermissions[permKey] === false &&
        tab.id !== 'account' &&
        tab.id !== 'unsubscribe' &&
        !(salesLike && tab.id === 'overview')
      ) {
        allowed.delete(tab.id);
      }
    });
    // Preserve defaultTabs ordering
    return defaultTabs.filter(t => allowed.has(t.id));
  };


  // Staff Hub is available to all staff
  const filterRestricted = (tabs: Tab[]) => pandaize(filterRestrictedRaw(tabs));
  const filterRestrictedRaw = (tabs: Tab[]) => {
    const withPerms = applyExplicitPermissionOverrides(tabs)
      .filter(tab => tab.id !== 'footer-settings' || canAccessFooterSettings(userRole, userPermissions))
      .filter(tab => tab.id !== 'discount-codes' || canManageDealerPromos(userRole))
      .filter(tab => tab.id !== 'analytics' || canAccessSalesAnalytics(userRole, userPermissions))
      .filter(tab => tab.id !== 'partners' || canManagePartners(userRole, userPermissions));
    // Price Updates is hard-restricted to management + Accounts, regardless of
    // any per-user tab permission grant.
    const PRICE_UPDATES_ROLES = new Set([
      'admin', 'super_admin', 'sales_manager',
      'accounts', 'accounts_manager', 'accounts_payroll',
    ]);
    const priceUpdatesAllowed = !!userRole && PRICE_UPDATES_ROLES.has(userRole);
    let base = priceUpdatesAllowed ? withPerms : withPerms.filter(t => t.id !== 'price-updates');
    if (!workstreamFlags) return base;
    return base.filter(t => {

      if (t.id === 'new-leads'       && !workstreamFlags.new_leads) return false;
      if (t.id === 'recontact-leads' && !workstreamFlags.recontact) return false;
      // No dedicated renewals tab today, but future-proof the mapping.
      if (t.id === 'renewals'        && !workstreamFlags.renewals)  return false;
      return true;
    });
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Load saved order from localStorage (only for non-blog writers and non-sales)
  useEffect(() => {
    const visibleTabs = filterRestricted(getVisibleTabs());
    
    // Blog writers and sales users don't need custom ordering
    if (userRole === 'blog_writer' || userRole === 'sales' || userRole === 'sales_lead' || userRole === 'sales_manager' || userRole === 'performance_manager' || userRole === 'dev_tester' || userRole === 'accounts_payroll' || userRole === 'lead_gen' || userRole === 'accounts' || userRole === 'claims_agent' || userRole === 'claims_manager') {
      setTabs(visibleTabs);
      return;
    }
    
    const savedOrder = localStorage.getItem('adminSidebarOrderPP');
    if (savedOrder) {
      try {
        const orderIds = JSON.parse(savedOrder);
        const orderedTabs = orderIds
          .map((id: string) => visibleTabs.find(tab => tab.id === id))
          .filter(Boolean);
        
        // Add any new tabs that weren't in saved order
        const existingIds = new Set(orderIds);
        const newTabs = visibleTabs.filter(tab => !existingIds.has(tab.id));
        
        setTabs([...orderedTabs, ...newTabs] as Tab[]);
      } catch (e) {
        console.error('Failed to load sidebar order:', e);
        setTabs(visibleTabs);
      }
    } else {
      setTabs(visibleTabs);
    }
  }, [userRole, userPermissions, workstreamFlags]);

  // Save order to localStorage whenever it changes
  const saveOrder = (newTabs: Tab[]) => {
    const orderIds = newTabs.map(tab => tab.id);
    localStorage.setItem('adminSidebarOrderPP', JSON.stringify(orderIds));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setTabs((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        const newTabs = arrayMove(items, oldIndex, newIndex);
        saveOrder(newTabs);
        return newTabs;
      });
    }
  };

  const [sectionSearch, setSectionSearch] = useState('');

  const handleTabClick = (tabId: string) => {
    onTabChange(tabId);
    setIsOpen(false);
    setSectionSearch('');
  };

  const [jumpOpen, setJumpOpen] = useState(false);
  const [jumpQuery, setJumpQuery] = useState('');
  const sortedTabs = useMemo(() => [...tabs].sort((a, b) => a.label.localeCompare(b.label)), [tabs]);
  const jumpTabs = useMemo(() => filterSectionsBySearch(sortedTabs, jumpQuery), [sortedTabs, jumpQuery]);
  const navTabs = useMemo(() => filterSectionsBySearch(tabs, sectionSearch), [tabs, sectionSearch]);
  const activeLabel = tabs.find(t => t.id === activeTab)?.label || 'Select section...';

  return (
    <TooltipProvider>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 bg-white p-2 rounded-lg shadow-md border"
      >
        {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        'fixed left-0 top-[104px] h-[calc(100vh-104px)] bg-white shadow-lg border-r z-40 transform transition-all duration-300 ease-in-out overflow-hidden',
        collapsed ? 'lg:w-14 w-64' : 'w-64',
        isOpen ? 'translate-x-0' : '-translate-x-full',
        'lg:translate-x-0',
      )}>
        {collapsed ? (
          <div className="p-2 border-b flex justify-center">
            <Tooltip delayDuration={100}>
              <TooltipTrigger asChild>
                <button
                  onClick={toggleCollapsed}
                  aria-label="Expand sidebar"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-gray-100 text-gray-600"
                >
                  <PanelLeftOpen className="h-5 w-5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs">Expand sidebar</TooltipContent>
            </Tooltip>
          </div>
        ) : (
          <div className="p-4 lg:p-6 border-b space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg lg:text-xl font-bold text-gray-800">Admin Panel</h2>
                <p className="text-sm text-gray-600">Manage your warranty business</p>
              </div>
              <Tooltip delayDuration={100}>
                <TooltipTrigger asChild>
                  <button
                    onClick={toggleCollapsed}
                    aria-label="Collapse sidebar"
                    className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-gray-100 text-gray-500 shrink-0"
                  >
                    <PanelLeftClose className="h-4 w-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" className="text-xs">Collapse sidebar</TooltipContent>
              </Tooltip>
            </div>
            {/* Searchable quick-jump dropdown */}
            <Popover
              open={jumpOpen}
              onOpenChange={(open) => {
                setJumpOpen(open);
                if (!open) setJumpQuery('');
              }}
            >
              <PopoverTrigger asChild>
                <button
                  role="combobox"
                  aria-expanded={jumpOpen}
                  className="w-full flex items-center justify-between text-sm border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                >
                  <span className="truncate">{activeLabel}</span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-[232px] p-0" align="start">
                <Command shouldFilter={false}>
                  <CommandInput
                    placeholder="Search sections..."
                    value={jumpQuery}
                    onValueChange={setJumpQuery}
                  />
                  <CommandList>
                    <CommandEmpty>No section found.</CommandEmpty>
                    <CommandGroup>
                      {jumpTabs.map((tab) => (
                        <CommandItem
                          key={tab.id}
                          value={tab.label}
                          onSelect={() => {
                            handleTabClick(tab.id);
                            setJumpOpen(false);
                          }}
                        >
                          <Check className={cn("mr-2 h-4 w-4", activeTab === tab.id ? "opacity-100" : "opacity-0")} />
                          <div className="min-w-0">
                            <div className="truncate">{tab.label}</div>
                            <div className="truncate text-[11px] text-gray-500">{tab.description}</div>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                    <CommandSeparator />
                    <CommandGroup heading="Account">
                      <CommandItem
                        value="change user"
                        onSelect={() => { setJumpOpen(false); handleChangeUser(); }}
                      >
                        <UserCog className="mr-2 h-4 w-4" />
                        Change User
                      </CommandItem>
                      <CommandItem
                        value="sign out"
                        onSelect={() => { setJumpOpen(false); handleSignOut(); }}
                        className="text-red-600"
                      >
                        <LogOut className="mr-2 h-4 w-4" />
                        Sign Out
                      </CommandItem>
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <SidebarTeamSwitcher userRole={userRole} />
          </div>
        )}


        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <nav className={cn(
            'mt-2 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 pb-4',
            collapsed ? 'h-[calc(100%-120px)]' : 'h-[calc(100%-180px)]',
          )}>
            {!collapsed && (
              <div className="sticky top-0 z-10 bg-white px-3 pb-2 pt-1">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    value={sectionSearch}
                    onChange={(e) => setSectionSearch(e.target.value)}
                    placeholder="Search sections..."
                    aria-label="Search sections"
                    className="h-9 pl-9 pr-8 text-sm"
                  />
                  {sectionSearch && (
                    <button
                      type="button"
                      onClick={() => setSectionSearch('')}
                      aria-label="Clear section search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
            {!collapsed && <SidebarAlertSlotTarget />}

            <SortableContext
              items={navTabs.map(tab => tab.id)}
              strategy={verticalListSortingStrategy}
            >
              {navTabs.map((tab) => (
                <SortableTab
                  key={tab.id}
                  tab={tab}
                  isActive={activeTab === tab.id}
                  onClick={() => handleTabClick(tab.id)}
                  collapsed={collapsed}
                />
              ))}
            </SortableContext>
            {!collapsed && navTabs.length === 0 && (
              <p className="px-4 py-3 text-sm text-gray-500">
                No section matches "{sectionSearch}".
              </p>
            )}
          </nav>
        </DndContext>

        {/* Sticky footer: Change User + Sign Out */}
        <div className="absolute bottom-0 left-0 right-0 border-t bg-white p-2 space-y-1">
          {collapsed ? (
            <>
              <Tooltip delayDuration={100}>
                <TooltipTrigger asChild>
                  <button
                    onClick={handleChangeUser}
                    aria-label="Change user"
                    className="w-full flex items-center justify-center py-2 text-gray-700 hover:bg-gray-50 rounded-md transition-colors"
                  >
                    <UserCog className="h-4 w-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" className="text-xs">Change user</TooltipContent>
              </Tooltip>
              <Tooltip delayDuration={100}>
                <TooltipTrigger asChild>
                  <button
                    onClick={handleSignOut}
                    aria-label="Sign out"
                    className="w-full flex items-center justify-center py-2 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" className="text-xs">Sign out</TooltipContent>
              </Tooltip>
            </>
          ) : (
            <>
              <button
                onClick={handleChangeUser}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md transition-colors"
              >
                <UserCog className="h-4 w-4" />
                Change User
              </button>
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </>
          )}
        </div>
      </div>

    </TooltipProvider>
  );
};
