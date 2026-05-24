import { useQuery } from "@tanstack/react-query";
import { api, formatCurrency, formatDate } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, AlertTriangle, Wallet, Users, Package, Clock, Bell, TrendingUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Link } from "wouter";

function useGetDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => (await api.get("/dashboard")).data as any,
    refetchInterval: 60000,
  });
}

const STATUS_COLORS: Record<string, string> = {
  Rascunho: "text-gray-400", Enviada: "text-blue-400", "Em Negociação": "text-yellow-400",
  Respondida: "text-purple-400", Aprovada: "text-green-400", Comprada: "text-teal-400",
  "Em Produção": "text-orange-400", "Em Rota": "text-indigo-400", Recebida: "text-emerald-400",
  Finalizada: "text-slate-400",
};

export default function Dashboard() {
  const { data: dashboard, isLoading } = useGetDashboard();

  if (isLoading) return (
    <div className="space-y-6">
      <div>
        <div className="h-7 w-48 bg-gray-800 rounded animate-pulse mb-2" />
        <div className="h-4 w-64 bg-gray-800 rounded animate-pulse" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-gray-800 rounded-lg animate-pulse" />)}
      </div>
    </div>
  );

  if (!dashboard) return null;
  const kpis = dashboard.kpis;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-100">Visão Geral</h1>
        <p className="text-sm text-gray-500 mt-1">Monitoramento do setor de suprimentos</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/app/occs">
          <Card className="hover:border-blue-600/50 transition-colors cursor-pointer border-gray-800 bg-gray-900">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">OCCs Abertas</p>
                <div className="p-1.5 bg-blue-500/10 rounded border border-blue-500/20"><FileText className="w-3.5 h-3.5 text-blue-400" /></div>
              </div>
              <p className="text-3xl font-bold text-gray-100">{kpis.occs_abertas ?? 0}</p>
              {kpis.occs_atrasadas > 0 && (
                <p className="text-xs text-red-400 mt-1 font-medium flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />{kpis.occs_atrasadas} atrasadas
                </p>
              )}
            </CardContent>
          </Card>
        </Link>

        <Link href="/app/materiais">
          <Card className={`hover:border-red-600/50 transition-colors cursor-pointer border-gray-800 bg-gray-900 ${kpis.materiais_em_alerta > 0 ? "border-red-800/50" : ""}`}>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Estoque Crítico</p>
                <div className="p-1.5 bg-red-500/10 rounded border border-red-500/20"><AlertTriangle className="w-3.5 h-3.5 text-red-400" /></div>
              </div>
              <p className={`text-3xl font-bold ${kpis.materiais_em_alerta > 0 ? "text-red-400" : "text-gray-100"}`}>{kpis.materiais_em_alerta ?? 0}</p>
              <p className="text-xs text-gray-500 mt-1">materiais abaixo do mínimo</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/app/financeiro">
          <Card className="hover:border-amber-600/50 transition-colors cursor-pointer border-gray-800 bg-gray-900">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Pagamentos</p>
                <div className="p-1.5 bg-amber-500/10 rounded border border-amber-500/20"><Wallet className="w-3.5 h-3.5 text-amber-400" /></div>
              </div>
              <p className="text-3xl font-bold text-gray-100">{kpis.pagamentos_vencendo ?? 0}</p>
              <p className="text-xs text-gray-500 mt-1">vencendo em 7 dias</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/app/fornecedores">
          <Card className="hover:border-green-600/50 transition-colors cursor-pointer border-gray-800 bg-gray-900">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Fornecedores</p>
                <div className="p-1.5 bg-green-500/10 rounded border border-green-500/20"><Users className="w-3.5 h-3.5 text-green-400" /></div>
              </div>
              <p className="text-3xl font-bold text-gray-100">{kpis.total_fornecedores ?? 0}</p>
              <p className="text-xs text-gray-500 mt-1">ativos</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-gray-800 bg-gray-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-gray-300">Pagamentos — Últimos 6 Meses</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard.gastos_recentes?.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={dashboard.gastos_recentes}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6b7280" }} />
                  <YAxis tickFormatter={(v) => `R$ ${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 10, fill: "#6b7280" }} />
                  <Tooltip
                    formatter={(v: number) => formatCurrency(v)}
                    contentStyle={{ backgroundColor: "#111827", border: "1px solid #374151", borderRadius: "6px", color: "#d1d5db" }}
                  />
                  <Bar dataKey="pago" name="Pago" fill="#16a34a" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="pendente" name="Pendente" fill="#ca8a04" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-gray-600 text-sm">Sem dados de pagamento ainda</div>
            )}
          </CardContent>
        </Card>

        <Card className="border-gray-800 bg-gray-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-gray-300">OCCs por Status</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard.occs_por_status?.length > 0 ? (
              <div className="space-y-2">
                {dashboard.occs_por_status.map((s: any) => (
                  <div key={s.status} className="flex items-center justify-between">
                    <span className={`text-sm ${STATUS_COLORS[s.status] ?? "text-gray-400"}`}>{s.status}</span>
                    <span className="font-semibold text-sm text-gray-200 tabular-nums">{s.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-32 flex items-center justify-center text-gray-600 text-sm">Nenhuma OCC ainda</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {dashboard.alertas?.length > 0 && (
          <Card className="border-red-900/40 bg-gray-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                <Bell className="w-4 h-4 text-red-400" />
                Alertas ({dashboard.alertas.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {dashboard.alertas.slice(0, 6).map((alerta: any) => (
                  <li key={alerta.id} className="flex gap-2 items-start text-sm">
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${alerta.nivel === "critical" ? "bg-red-500" : "bg-amber-500"}`} />
                    <span className="text-gray-300">{alerta.mensagem}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {dashboard.pagamentos_proximos?.length > 0 && (
          <Card className="border-gray-800 bg-gray-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                Pagamentos em Aberto
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {dashboard.pagamentos_proximos.slice(0, 5).map((p: any) => (
                  <li key={p.id} className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium text-gray-200">{p.fornecedor_nome ?? "—"}</p>
                      <p className="text-xs text-gray-500 font-mono">{p.occ_numero} · Vence {formatDate(p.data_vencimento)}</p>
                    </div>
                    <span className="font-semibold text-amber-400">{formatCurrency(p.valor)}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {dashboard.materiais_criticos?.length > 0 && (
          <Card className={`border-red-900/40 bg-gray-900 ${dashboard.alertas?.length > 0 ? "" : "lg:col-span-2"}`}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                <Package className="w-4 h-4 text-red-400" />
                Materiais com Estoque Crítico
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {dashboard.materiais_criticos.map((m: any) => (
                  <li key={m.id} className="flex items-center justify-between text-sm">
                    <div>
                      <span className="font-mono text-orange-400 font-semibold text-xs">{m.codv2}</span>
                      <span className="ml-2 text-gray-300">{m.nome}</span>
                    </div>
                    <span className="text-red-400 font-semibold tabular-nums">{m.estoque_atual}/{m.estoque_minimo} {m.unidade}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
