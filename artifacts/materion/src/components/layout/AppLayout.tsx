import { useEffect, useState, ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { api } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard, Package, Users, FileText, Factory, Wallet, LogOut, Boxes,
  Truck, ClipboardList, Globe, BookTemplate, TrendingUp,
  Timer, Bell, Settings, ChevronRight, Menu, ArrowLeftRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";

function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => (await api.get("/auth/me")).data as { id: number; nome: string; username: string; perfil: string; ativo: boolean },
    retry: false,
  });
}

function useDashboardBadges() {
  return useQuery({
    queryKey: ["dashboard-badges"],
    queryFn: async () => (await api.get("/dashboard")).data as any,
    refetchInterval: 60000,
    retry: false,
  });
}

export function AppLayout({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: user, isError } = useMe();
  const { data: dash } = useDashboardBadges();

  useEffect(() => {
    if (isError) {
      localStorage.removeItem("materion_token");
      setLocation("/login");
    }
  }, [isError, setLocation]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  const handleLogout = () => {
    localStorage.removeItem("materion_token");
    setLocation("/login");
  };

  type NavItem = {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    href: string;
    badge?: number;
    badgeColor?: string;
  };

  const navItems: NavItem[] = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/app/dashboard" },
    {
      icon: FileText, label: "OCCs", href: "/app/occs",
      badge: dash?.kpis?.occs_abertas > 0 ? dash.kpis.occs_abertas : undefined,
      badgeColor: "bg-blue-500",
    },
    { icon: BookTemplate, label: "Templates", href: "/app/templates" },
    { icon: Truck, label: "Fornecedores", href: "/app/fornecedores" },
    {
      icon: Package, label: "Materiais", href: "/app/materiais",
      badge: dash?.kpis?.materiais_em_alerta > 0 ? dash.kpis.materiais_em_alerta : undefined,
      badgeColor: "bg-red-500",
    },
    { icon: TrendingUp, label: "Histórico Preços", href: "/app/historico-precos" },
    { icon: Boxes, label: "Almoxarifado", href: "/app/almoxarifado" },
    { icon: ArrowLeftRight, label: "Movimentações", href: "/app/movimentacoes" },
    { icon: Timer, label: "Consumo Programado", href: "/app/consumo-programado" },
    {
      icon: Bell, label: "Alertas Estoque", href: "/app/alertas-estoque",
      badge: dash?.alertas?.length > 0 ? dash.alertas.length : undefined,
      badgeColor: "bg-red-500",
    },
    { icon: ClipboardList, label: "Orçamentos", href: "/app/orcamentos" },
    {
      icon: Factory, label: "Pedidos Fábrica", href: "/app/pedidos",
      badge: dash?.kpis?.pedidos_pendentes > 0 ? dash.kpis.pedidos_pendentes : undefined,
      badgeColor: "bg-amber-500",
    },
    { icon: Globe, label: "Portal Fornecedor", href: "/app/portal" },
    {
      icon: Wallet, label: "Financeiro", href: "/app/financeiro",
      badge: dash?.kpis?.pagamentos_vencendo > 0 ? dash.kpis.pagamentos_vencendo : undefined,
      badgeColor: "bg-amber-500",
    },
    { icon: Settings, label: "Configurações", href: "/app/configuracoes" },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 py-4 border-b border-gray-800 flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center shrink-0 shadow-lg shadow-orange-500/20">
          <Factory className="w-4 h-4 text-white" />
        </div>
        <div>
          <p className="font-bold text-white text-sm tracking-widest">MATERION</p>
          <p className="text-xs text-gray-500">ERP Industrial</p>
        </div>
      </div>

      {/* Nav */}
      <div className="flex-1 overflow-y-auto py-2 scrollbar-none">
        <nav className="space-y-0.5 px-2">
          {navItems.map((item) => {
            const active = location === item.href || (item.href !== "/app/dashboard" && location.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded text-sm transition-colors group ${
                  active
                    ? "bg-orange-500/15 text-orange-400 border border-orange-500/30 font-medium"
                    : "text-gray-400 hover:bg-gray-800 hover:text-gray-200 border border-transparent"
                }`}
              >
                <item.icon className={`h-4 w-4 shrink-0 ${active ? "text-orange-400" : "text-gray-500 group-hover:text-gray-300"}`} />
                <span className="truncate flex-1">{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span className={`ml-auto ${item.badgeColor ?? "bg-red-500"} text-white rounded-full text-xs min-w-[18px] h-[18px] flex items-center justify-center shrink-0 px-1 font-semibold`}>
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                ) : active ? (
                  <ChevronRight className="ml-auto h-3.5 w-3.5 text-orange-400 shrink-0" />
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User */}
      <div className="p-3 border-t border-gray-800 shrink-0">
        <div className="flex items-center gap-2 mb-2 px-1">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-sm">
            {user?.nome?.substring(0, 1).toUpperCase() ?? "?"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-200 truncate">{user?.nome ?? "..."}</p>
            <p className="text-xs text-gray-500 truncate">{user?.perfil ?? ""}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-gray-500 hover:text-gray-200 hover:bg-gray-800 text-xs h-7"
          onClick={handleLogout}
        >
          <LogOut className="mr-2 h-3.5 w-3.5" />
          Sair do sistema
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full bg-[hsl(222,47%,4%)] overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden md:flex w-56 bg-gray-950 border-r border-gray-800 flex-col shrink-0">
        <SidebarContent />
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative w-56 bg-gray-950 border-r border-gray-800 flex flex-col z-50">
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile header */}
        <div className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-gray-800 bg-gray-950 shrink-0">
          <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-200" onClick={() => setMobileOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-orange-500 rounded flex items-center justify-center shadow-sm">
              <Factory className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-bold text-white text-sm tracking-widest">MATERION</span>
          </div>
          {/* Alert badge on mobile */}
          {(dash?.alertas?.length > 0 || dash?.kpis?.materiais_em_alerta > 0) && (
            <div className="ml-auto flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-xs text-red-400">Alertas</span>
            </div>
          )}
        </div>

        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
