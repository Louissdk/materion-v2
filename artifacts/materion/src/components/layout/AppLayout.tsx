import { useEffect, ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { api } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Package,
  Users,
  FileText,
  Factory,
  Wallet,
  LogOut,
  Boxes,
  Truck,
  ClipboardList,
  Globe,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";

function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => (await api.get("/auth/me")).data as { id: number; nome: string; username: string; perfil: string; ativo: boolean },
    retry: false,
  });
}

export function AppLayout({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const { data: user, isError } = useMe();

  useEffect(() => {
    if (isError) {
      localStorage.removeItem("materion_token");
      setLocation("/login");
    }
  }, [isError, setLocation]);

  const handleLogout = () => {
    localStorage.removeItem("materion_token");
    setLocation("/login");
  };

  const navItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/app/dashboard" },
    { icon: FileText, label: "OCCs", href: "/app/occs" },
    { icon: Truck, label: "Fornecedores", href: "/app/fornecedores" },
    { icon: Package, label: "Materiais", href: "/app/materiais" },
    { icon: Boxes, label: "Almoxarifado", href: "/app/almoxarifado" },
    { icon: ClipboardList, label: "Orçamentos", href: "/app/orcamentos" },
    { icon: Factory, label: "Pedidos Fábrica", href: "/app/pedidos" },
    { icon: Globe, label: "Portal Fornecedor", href: "/app/portal" },
    { icon: Wallet, label: "Financeiro", href: "/app/financeiro" },
    { icon: Users, label: "Usuários", href: "/app/usuarios" },
  ];

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <div className="w-60 bg-gray-900 flex flex-col shrink-0">
        <div className="px-4 py-5 border-b border-gray-700 flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
            <Factory className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="font-bold text-white text-sm tracking-wide">MATERION</p>
            <p className="text-xs text-gray-400">ERP Industrial</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-3">
          <nav className="space-y-0.5 px-2">
            {navItems.map((item) => {
              const active = location.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                    active
                      ? "bg-blue-600 text-white font-medium"
                      : "text-gray-400 hover:bg-gray-800 hover:text-white"
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-gray-700">
          <div className="flex items-center gap-2 mb-3 px-1">
            <div className="w-7 h-7 rounded-full bg-blue-500 flex items-center justify-center text-xs font-bold text-white shrink-0">
              {user?.nome?.substring(0, 1).toUpperCase() ?? "?"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.nome ?? "..."}</p>
              <p className="text-xs text-gray-400 truncate">{user?.perfil ?? ""}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-400 hover:text-white hover:bg-gray-800 text-xs"
            onClick={handleLogout}
          >
            <LogOut className="mr-2 h-3.5 w-3.5" />
            Sair do sistema
          </Button>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
