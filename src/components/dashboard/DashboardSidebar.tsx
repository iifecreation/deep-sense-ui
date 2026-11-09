"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  Activity, 
  AlertCircle, 
  FolderSearch, 
  BrainCircuit, 
  Binary, 
  Share2, 
  Smartphone, 
  Users, 
  BarChart3, 
  Settings, 
  ShieldCheck,
  ShieldAlert,
  Search,
  Bitcoin,
  FileSearch,
  FileText,
  History,
  CheckCircle2,
  BadgeCheck,
  Plug,
  HelpCircle,
  Bell,
  Brain,
  Bot,
  Fingerprint,
  Network,
  FileCheck,
  Zap,
  ScanFace
} from "lucide-react";
import { organizationService } from "@/services/organization.service";

interface NavItem {
  name: string;
  icon: React.ReactNode;
  href: string;
  services?: string[];
}

interface NavGroup {
  name: string;
  items: NavItem[];
}

const navigation: NavGroup[] = [
  {
    name: "Overview",
    items: [
      { name: "Dashboard", icon: <LayoutDashboard />, href: "/dashboard" }
    ]
  },
  {
    name: "Monitoring",
    items: [
      { name: "Transactions", icon: <Activity />, href: "/dashboard/transactions", services: ["checkout", "cnp_advanced", "card_intelligence", "friendly_fraud"] },
      { name: "Alerts", icon: <AlertCircle />, href: "/dashboard/alerts", services: ["alerts"] },
      { name: "Investigations", icon: <FileSearch />, href: "/dashboard/investigations", services: ["unified_risk"] },
      { name: "Beneficiaries", icon: <ShieldAlert />, href: "/dashboard/investigations/beneficiaries", services: ["app_scams"] },
      { name: "ATO Controls", icon: <ShieldCheck />, href: "/dashboard/investigations/ato-controls", services: ["ato"] },
      { name: "Cases", icon: <FolderSearch />, href: "/dashboard/cases", services: ["cases"] }
    ]
  },
  {
    name: "Compliance",
    items: [
      { name: "Compliance Workspace", icon: <ShieldCheck />, href: "/dashboard/compliance", services: ["compliance"] },
      { name: "Customer Risk", icon: <ShieldAlert />, href: "/dashboard/customer-risk", services: ["customer_risk"] },
      { name: "Screening Center", icon: <Search />, href: "/dashboard/screening", services: ["screening"] },
      { name: "Crypto Forensics", icon: <Bitcoin />, href: "/dashboard/crypto", services: ["crypto_forensics"] },
      { name: "Regulatory Reports", icon: <FileText />, href: "/dashboard/reports", services: ["compliance"] },
      { name: "Audit Trails", icon: <History />, href: "/dashboard/audit" }
    ]
  },
  {
    name: "Intelligence",
    items: [
      { name: "Rules & Strategy", icon: <BrainCircuit />, href: "/dashboard/rules", services: ["controls", "risk_orchestration"] },
      { name: "Models", icon: <Binary />, href: "/dashboard/models", services: ["risk_orchestration"] },
      { name: "Graph Intelligence", icon: <Share2 />, href: "/dashboard/graph", services: ["graph"] },
      { name: "Devices", icon: <Smartphone />, href: "/dashboard/devices", services: ["device_fingerprinting"] },
      { name: "Liveness & Face Match", icon: <ScanFace />, href: "/dashboard/document-fraud/liveness-check", services: ["document_intelligence"] },
      { name: "KYC & KYB Check", icon: <Fingerprint />, href: "/dashboard/document-fraud/kyc-kyb-check", services: ["document_intelligence"] },
      { name: "Users", icon: <Users />, href: "/dashboard/users" }
    ]
  },
  {
    name: "TrustBridge NG",
    items: [
      { name: "Advanced ML", icon: <Brain />, href: "/dashboard/advanced-ml", services: ["advanced_ml"] },
      { name: "Agent Co-Pilot", icon: <Bot />, href: "/dashboard/agent-copilot", services: ["agent_copilot"] },
      { name: "Identity Frontier", icon: <Fingerprint />, href: "/dashboard/identity-frontier", services: ["identity_frontier"] },
      { name: "Consortium", icon: <Network />, href: "/dashboard/consortium-network", services: ["consortium"] },
      { name: "Explainability", icon: <FileCheck />, href: "/dashboard/explainability", services: ["explainability"] },
      { name: "Regulator Tooling", icon: <ShieldCheck />, href: "/dashboard/regulator", services: ["regulatory"] },
      { name: "Adaptive Access", icon: <Zap />, href: "/dashboard/adaptive-access", services: ["adaptive_access"] }
    ]
  },
  {
    name: "Operations",
    items: [
      { name: "Onboarding Reviews", icon: <CheckCircle2 />, href: "/dashboard/onboarding", services: ["onboarding"] },
      { name: "Verification Flows", icon: <BadgeCheck />, href: "/dashboard/verification", services: ["onboarding", "document_intelligence"] },
      { name: "Integrations", icon: <Plug />, href: "/dashboard/integrations" },
      { name: "Risk Operations", icon: <Activity />, href: "/dashboard/risk-operations", services: ["unified_risk"] },
      { name: "Analytics", icon: <BarChart3 />, href: "/dashboard/analytics", services: ["analytics"] }
    ]
  },
  {
    name: "Help & Support",
    items: [
      { name: "Notifications", icon: <Bell />, href: "/dashboard/notifications" },
      { name: "Support Center", icon: <HelpCircle />, href: "/dashboard/support" }
    ]
  },
  {
    name: "Admin",
    items: [
      { name: "Settings", icon: <Settings />, href: "/dashboard/settings" },
      { name: "Provider Preferences", icon: <ShieldCheck />, href: "/dashboard/settings/providers" }
    ]
  }
];

export default function DashboardSidebar() {
  const pathname = usePathname();
  const [enabledServices, setEnabledServices] = useState<string[]>([]);

  useEffect(() => {
    async function loadServices() {
      try {
        const response = await organizationService.getServices();
        setEnabledServices(response.services || []);
      } catch (err) {
        console.error("Failed to load organization service list:", err);
      }
    }
    loadServices();
  }, []);

  // Filter navigation groups and items
  const filteredNavigation = navigation
    .map(group => {
      const items = group.items.filter(item => {
        if (!item.services) return true;
        return item.services.some(service => enabledServices.includes(service));
      });
      return { ...group, items };
    })
    .filter(group => group.items.length > 0);

  return (
    <aside className="w-full h-full flex flex-col font-sans max-h-screen overflow-y-auto no-scrollbar py-4">
      {/* Navigation */}
      <nav className="flex-1 space-y-8 pb-8">
        {filteredNavigation.map((group, i) => (
          <div key={i} className="space-y-2">
            <h5 className="px-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {group.name}
            </h5>
            <div className="space-y-0.5 px-2">
              {group.items.map((item, j) => {
                const isActive = pathname === item.href;
                const itemName = item.name === "Users" ? "Customers" : item.name;
                return (
                  <Link 
                    key={j} 
                    href={item.href}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all text-sm font-medium ${
                      isActive 
                        ? "bg-blue-50 text-blue-600 border border-blue-100 shadow-sm" 
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                    }`}
                  >
                    <div className={`shrink-0 ${isActive ? "text-blue-600" : "text-slate-400"}`}>
                      {React.cloneElement(item.icon as React.ReactElement<{ size: number; className: string }>, { size: 18 })}
                    </div>
                    <span>{itemName}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Info */}
      <div className="mt-auto px-4 pt-6 border-t border-slate-100">
         <div className="flex items-center gap-2 mb-2">
            <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Runtime selected</span>
         </div>
         <p className="text-[10px] text-slate-400 font-medium">Health is shown only from API evidence.</p>
      </div>
    </aside>
  );
}
