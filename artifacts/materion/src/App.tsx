import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { AppLayout } from "@/components/layout/AppLayout";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import OCCs from "@/pages/occs";
import OCCDetail from "@/pages/occ-detail";
import Templates from "@/pages/templates";
import Fornecedores from "@/pages/fornecedores";
import Materiais from "@/pages/materiais";
import HistoricoPrecos from "@/pages/historico-precos";
import Almoxarifado from "@/pages/almoxarifado";
import Movimentacoes from "@/pages/movimentacoes";
import ConsumoProgramado from "@/pages/consumo-programado";
import AlertasEstoque from "@/pages/alertas-estoque";
import Orcamentos from "@/pages/orcamentos";
import PedidosFabrica from "@/pages/pedidos";
import Portal from "@/pages/portal";
import PortalDetail from "@/pages/portal-detail";
import Financeiro from "@/pages/financeiro";
import Configuracoes from "@/pages/configuracoes";
import FornecedorLogin from "@/pages/fornecedor-login";
import FornecedorDashboard from "@/pages/fornecedor-dashboard";
import PublicPortal from "@/pages/public-portal";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component, ...rest }: { component: React.ComponentType<any>; path: string }) {
  return (
    <Route {...rest}>
      {(params) => {
        const token = localStorage.getItem("materion_token");
        if (!token) return <Redirect to="/login" />;
        return (
          <AppLayout>
            <Component params={params} />
          </AppLayout>
        );
      }}
    </Route>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Switch>
            <Route path="/" component={() => <Redirect to="/app/dashboard" />} />
            <Route path="/login" component={Login} />

            {/* Internal ERP */}
            <ProtectedRoute path="/app/dashboard" component={Dashboard} />
            <ProtectedRoute path="/app/occs/:id" component={OCCDetail} />
            <ProtectedRoute path="/app/occs" component={OCCs} />
            <ProtectedRoute path="/app/templates" component={Templates} />
            <ProtectedRoute path="/app/fornecedores" component={Fornecedores} />
            <ProtectedRoute path="/app/materiais" component={Materiais} />
            <ProtectedRoute path="/app/historico-precos" component={HistoricoPrecos} />
            <ProtectedRoute path="/app/almoxarifado" component={Almoxarifado} />
            <ProtectedRoute path="/app/movimentacoes" component={Movimentacoes} />
            <ProtectedRoute path="/app/consumo-programado" component={ConsumoProgramado} />
            <ProtectedRoute path="/app/alertas-estoque" component={AlertasEstoque} />
            <ProtectedRoute path="/app/orcamentos" component={Orcamentos} />
            <ProtectedRoute path="/app/pedidos" component={PedidosFabrica} />
            <ProtectedRoute path="/app/portal/:id" component={PortalDetail} />
            <ProtectedRoute path="/app/portal" component={Portal} />
            <ProtectedRoute path="/app/financeiro" component={Financeiro} />
            <ProtectedRoute path="/app/configuracoes" component={Configuracoes} />

            {/* Supplier portal */}
            <Route path="/fornecedor/login" component={FornecedorLogin} />
            <Route path="/fornecedor/dashboard" component={FornecedorDashboard} />
            <Route path="/fornecedor" component={() => <Redirect to="/fornecedor/login" />} />

            {/* Public portal */}
            <Route path="/portal/:token" component={PublicPortal} />

            <Route path="*" component={() => (
              <div className="min-h-screen flex items-center justify-center bg-[hsl(222,47%,4%)]">
                <div className="text-center">
                  <p className="text-4xl font-bold text-gray-600 mb-2">404</p>
                  <p className="text-gray-400">Página não encontrada</p>
                  <a href="/app/dashboard" className="text-orange-400 text-sm mt-4 inline-block hover:text-orange-300">← Voltar ao dashboard</a>
                </div>
              </div>
            )} />
          </Switch>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
