import { useQuery } from "@tanstack/react-query";
import { api, formatCurrency, formatDate } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  FileText, AlertTriangle, Wallet, Users, Package, Clock, Bell, TrendingUp,
  Factory, BarChart2, CheckCircle2, ArrowRight,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Link } from "wouter";

function useGetDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => (await api.get("/dashboard")).data as any,
    refetchInterval: 60000,
  });
}

const STATUS_COLORS: Record<string, string> = {
  Rascunho: "text-gray-400",
  Enviada: "text-blue-400",
  "Em Negociação": "text-yellow-400",
  Respondida: "text-purple-400",
  Aprovada: "text-green-400",
  Comprada: "text-teal-400",
  "Em Produção": "text-orange-400",
  "Em Rota": "text-indigo-400",
  Recebida: "text-emerald-400",
  Finalizada: "text-slate-400",
};

const STATUS_BAR_COLORS: Record<string, string> = {
  Rascunho: "#4b5563",
  Enviada: "#3b82f6",
  "Em Negociação": "#eab308",
  Respondida: "#a855f7",
  Aprovada: "#22c55e",
  Comprada: "#14b8a6",
  "Em Produção": "#f97316",
  "Em Rota": "#6366f1",
  Recebida: "#10b981",
  Finalizada: "#64748b",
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
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2">
            <Factory className="h-6 w-6 text-orange-400" />
            Visão Geral
          </h1>
          <p className="text-sm text-gray-500 mt-1">Monitoramento em tempo real do setor de suprimentos</p>
        </div>
        <div className="text-xs text-gray-600 font-mono">
          {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}
        </div>
      </div>

      {/* Main KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/app/occs">
          <Card className="hover:border-blue-600/60 transition-all cursor-pointer border-gray-800 bg-gray-900 border-l-2 border-l-blue-600 group">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500 font-semibold uppercase tracking-widest">OCCs Abertas</p>
                <div className="p-1.5 bg-blue-500/10 rounded border border-blue-500/20">
                  <FileText className="w-3.5 h-3.5 text-blue-400" />
                </div>
              </div>
              <p className="text-3xl font-bold text-gray-100 tabular-nums">{kpis.occs_abertas ?? 0}</p>
              {kpis.occs_atrasadas > 0 ? (
                <p className="text-xs text-red-400 mt-1 font-medium flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />{kpis.occs_atrasadas} atrasada{kpis.occs_atrasadas !== 1 ? "s" : ""}
                </p>
              ) : (
                <p className="text-xs text-gray-600 mt-1">de {kpis.total_occs ?? 0} no total</p>
              )}
            </CardContent>
          </Card>
        </Link>

        <Link href="/app/materiais">
          <Card className={`hover:border-red-600/60 transition-all cursor-pointer border-gray-800 bg-gray-900 border-l-2 ${kpis.materiais_em_alerta > 0 ? "border-l-red-600" : "border-l-gray-700"} group`}>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500 font-semibold uppercase tracking-widest">Estoque Crítico</p>
                <div className={`p-1.5 rounded border ${kpis.materiais_em_alerta > 0 ? "bg-red-500/10 border-red-500/20" : "bg-gray-800 border-gray-700"}`}>
                  <AlertTriangle className={`w-3.5 h-3.5 ${kpis.materiais_em_alerta > 0 ? "text-red-400" : "text-gray-600"}`} />
                </div>
              </div>
              <p className={`text-3xl font-bold tabular-nums ${kpis.materiais_em_alerta > 0 ? "text-red-400" : "text-gray-100"}`}>
                {kpis.materiais_em_alerta ?? 0}
              </p>
              <p className="text-xs text-gray-600 mt-1">materiais abaixo do mínimo</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/app/financeiro">
          <Card className="hover:border-amber-600/60 transition-all cursor-pointer border-gray-800 bg-gray-900 border-l-2 border-l-amber-600 group">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500 font-semibold uppercase tracking-widest">Pagamentos</p>
                <div className="p-1.5 bg-amber-500/10 rounded border border-amber-500/20">
                  <Wallet className="w-3.5 h-3.5 text-amber-400" />
                </div>
              </div>
              <p className="text-3xl font-bold text-gray-100 tabular-nums">{kpis.pagamentos_vencendo ?? 0}</p>
              <p className="text-xs text-gray-600 mt-1">vencendo em 7 dias</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/app/fornecedores">
          <Card className="hover:border-green-600/60 transition-all cursor-pointer border-gray-800 bg-gray-900 border-l-2 border-l-green-600 group">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500 font-semibold uppercase tracking-widest">Fornecedores</p>
                <div className="p-1.5 bg-green-500/10 rounded border border-green-500/20">
                  <Users className="w-3.5 h-3.5 text-green-400" />
                </div>
              </div>
              <p className="text-3xl font-bold text-gray-100 tabular-nums">{kpis.total_fornecedores ?? 0}</p>
              <p className="text-xs text-gray-600 mt-1">fornecedores ativos</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="border-gray-800 bg-gray-900 border-l-2 border-l-orange-600">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-gray-500 font-semibold uppercase tracking-widest">Em Aberto (R$)</p>
              <BarChart2 className="w-3.5 h-3.5 text-orange-400" />
            </div>
            <p className="text-2xl font-bold text-orange-400 tabular-nums">{formatCurrency(kpis.valor_total_em_aberto ?? 0)}</p>
            <p className="text-xs text-gray-600 mt-1">valor total das OCCs abertas</p>
          </CardContent>
        </Card>

        <Link href="/app/pedidos">
          <Card className="hover:border-purple-600/60 transition-all cursor-pointer border-gray-800 bg-gray-900 border-l-2 border-l-purple-600">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500 font-semibold uppercase tracking-widest">Pedidos Fábrica</p>
                <Factory className="w-3.5 h-3.5 text-purple-400" />
              </div>
              <p className="text-2xl font-bold text-gray-100 tabular-nums">{kpis.pedidos_pendentes ?? 0}</p>
              <p className="text-xs text-gray-600 mt-1">pendentes de aprovação</p>
            </CardContent>
          </Card>
        </Link>

        <Card className="border-gray-800 bg-gray-900 border-l-2 border-l-teal-600">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-gray-500 font-semibold uppercase tracking-widest">Total OCCs</p>
              <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
            </div>
            <p className="text-2xl font-bold text-gray-100 tabular-nums">{kpis.total_occs ?? 0}</p>
            <p className="text-xs text-gray-600 mt-1">ordens registradas</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-gray-800 bg-gray-900">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold text-gray-300 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-orange-400" />
              Pagamentos — Últimos 6 Meses
            </CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard.gastos_recentes?.some((g: any) => g.total > 0) ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={dashboard.gastos_recentes} barGap={2}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6b7280" }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 10, fill: "#6b7280" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: number, name: string) => [formatCurrency(v), name === "pago" ? "Pago" : "Pendente"]}
                    contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #374151", borderRadius: "8px", color: "#d1d5db" }}
                  />
                  <Bar dataKey="pago" name="Pago" fill="#16a34a" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="pendente" name="Pendente" fill="#ca8a04" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex flex-col items-center justify-center text-gray-700">
                <BarChart2 className="h-10 w-10 mb-2" />
                <p className="text-sm">Sem dados de pagamento ainda</p>
                <p className="text-xs mt-1">Adicione pagamentos às OCCs para ver o gráfico</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-gray-800 bg-gray-900">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold text-gray-300">OCCs por Status</CardTitle>
            <Link href="/app/occs" className="text-xs text-orange-400 hover:text-orange-300 flex items-center gap-1">
              Ver todas <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {dashboard.occs_por_status?.length > 0 ? (
              <div className="space-y-2">
                {dashboard.occs_por_status
                  .sort((a: any, b: any) => b.count - a.count)
                  .map((s: any) => {
                    const maxCount = Math.max(...dashboard.occs_por_status.map((x: any) => x.count));
                    const pct = maxCount > 0 ? (s.count / maxCount) * 100 : 0;
                    return (
                      <div key={s.status} className="flex items-center gap-2">
                        <div className="w-20 shrink-0">
                          <span className={`text-xs font-medium ${STATUS_COLORS[s.status] ?? "text-gray-400"}`}>{s.status}</span>
                        </div>
                        <div className="flex-1 h-5 bg-gray-800 rounded overflow-hidden border border-gray-700/50">
                          <div
                            className="h-full rounded transition-all"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: STATUS_BAR_COLORS[s.status] ?? "#4b5563",
                              minWidth: pct > 0 ? "4px" : "0",
                            }}
                          />
                        </div>
                        <span className="font-bold text-sm text-gray-200 tabular-nums w-5 text-right shrink-0">{s.count}</span>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <div className="h-32 flex items-center justify-center text-gray-700 text-sm">Nenhuma OCC criada</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Alerts + Payments + Critical materials */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {dashboard.alertas?.length > 0 && (
          <Card className="border-red-900/40 bg-gray-900 border-l-2 border-l-red-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                <Bell className="w-4 h-4 text-red-400" />
                Alertas do Sistema ({dashboard.alertas.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {dashboard.alertas.slice(0, 6).map((alerta: any) => (
                  <li key={alerta.id} className="flex gap-2.5 items-start text-sm">
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${alerta.nivel === "critical" ? "bg-red-500" : "bg-amber-500"}`} />
                    <span className="text-gray-300">{alerta.mensagem}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {dashboard.pagamentos_proximos?.length > 0 && (
          <Card className="border-gray-800 bg-gray-900 border-l-2 border-l-amber-600">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                Próximos Vencimentos
              </CardTitle>
              <Link href="/app/financeiro" className="text-xs text-orange-400 hover:text-orange-300">Ver todos</Link>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5">
                {dashboard.pagamentos_proximos.slice(0, 5).map((p: any) => (
                  <li key={p.id} className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium text-gray-200">{p.fornecedor_nome ?? "—"}</p>
                      <p className="text-xs font-mono text-gray-500">{p.occ_numero} · Vence {formatDate(p.data_vencimento)}</p>
                    </div>
                    <span className="font-bold text-amber-400 tabular-nums">{formatCurrency(p.valor)}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {dashboard.materiais_criticos?.length > 0 && (
          <Card className={`border-red-900/40 bg-gray-900 border-l-2 border-l-red-700 ${dashboard.alertas?.length > 0 ? "" : "lg:col-span-2"}`}>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                <Package className="w-4 h-4 text-red-400" />
                Materiais com Estoque Crítico
              </CardTitle>
              <Link href="/app/materiais" className="text-xs text-orange-400 hover:text-orange-300">Ver todos</Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {dashboard.materiais_criticos.map((m: any) => {
                  const pct = m.estoque_minimo > 0 ? Math.min((m.estoque_atual / m.estoque_minimo) * 100, 100) : 0;
                  return (
                    <div key={m.id} className="flex items-center gap-3">
                      <span className="font-mono text-orange-400 font-semibold text-xs w-16 shrink-0">{m.codv2}</span>
                      <span className="text-gray-300 text-xs flex-1 truncate">{m.nome}</span>
                      <div className="w-20 h-1.5 bg-gray-800 rounded overflow-hidden">
                        <div className="h-full bg-red-500 rounded" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-red-400 font-bold text-xs tabular-nums shrink-0 w-16 text-right">
                        {m.estoque_atual}/{m.estoque_minimo} {m.unidade}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
