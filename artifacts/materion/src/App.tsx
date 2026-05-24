import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { AppLayout } from "@/components/layout/AppLayout";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import OCCs from "@/pages/occs";
import Fornecedores from "@/pages/fornecedores";
import Materiais from "@/pages/materiais";
import Almoxarifado from "@/pages/almoxarifado";
import Orcamentos from "@/pages/orcamentos";
import PedidosFabrica from "@/pages/pedidos";
import Financeiro from "@/pages/financeiro";
import Portal from "@/pages/portal";
import Usuarios from "@/pages/usuarios";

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

            <ProtectedRoute path="/app/dashboard" component={Dashboard} />
            <ProtectedRoute path="/app/occs" component={OCCs} />
            <ProtectedRoute path="/app/fornecedores" component={Fornecedores} />
            <ProtectedRoute path="/app/materiais" component={Materiais} />
            <ProtectedRoute path="/app/almoxarifado" component={Almoxarifado} />
            <ProtectedRoute path="/app/orcamentos" component={Orcamentos} />
            <ProtectedRoute path="/app/pedidos" component={PedidosFabrica} />
            <ProtectedRoute path="/app/financeiro" component={Financeiro} />
            <ProtectedRoute path="/app/portal" component={Portal} />
            <ProtectedRoute path="/app/usuarios" component={Usuarios} />

            <ProtectedRoute path="/app/*" component={() => <div className="p-8 text-gray-500">Página não encontrada</div>} />
            <Route path="*" component={() => <div className="p-8">Página não encontrada</div>} />
          </Switch>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
