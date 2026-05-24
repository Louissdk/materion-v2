import { useQuery } from "@tanstack/react-query";
import { api, formatCurrency, formatDate } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, AlertTriangle, Wallet, Users, TrendingUp, Factory, Package, Clock } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Link } from "wouter";

function useGetDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => (await api.get("/dashboard")).data as any,
  });
}

export default function Dashboard() {
  const { data: dashboard, isLoading } = useGetDashboard();

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-400 animate-pulse">Carregando dashboard...</div>
    </div>
  );
  if (!dashboard) return null;

  const kpis = dashboard.kpis;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Visão Geral</h1>
        <p className="text-sm text-gray-500 mt-1">Monitoramento do setor de suprimentos</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/app/occs">
          <Card className="hover:border-blue-300 transition-colors cursor-pointer">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">OCCs Abertas</p>
                <div className="p-1.5 bg-blue-100 rounded"><FileText className="w-3.5 h-3.5 text-blue-600" /></div>
              </div>
              <p className="text-3xl font-bold text-gray-900">{kpis.occs_abertas}</p>
              {kpis.occs_atrasadas > 0 && (
                <p className="text-xs text-red-600 mt-1 font-medium">{kpis.occs_atrasadas} atrasadas</p>
              )}
            </CardContent>
          </Card>
        </Link>

        <Link href="/app/materiais">
          <Card className={`hover:border-red-300 transition-colors cursor-pointer ${kpis.materiais_em_alerta > 0 ? "border-red-200" : ""}`}>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Estoque Crítico</p>
                <div className="p-1.5 bg-red-100 rounded"><AlertTriangle className="w-3.5 h-3.5 text-red-600" /></div>
              </div>
              <p className={`text-3xl font-bold ${kpis.materiais_em_alerta > 0 ? "text-red-600" : "text-gray-900"}`}>{kpis.materiais_em_alerta}</p>
              <p className="text-xs text-gray-400 mt-1">materiais abaixo do mínimo</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/app/financeiro">
          <Card className="hover:border-amber-300 transition-colors cursor-pointer">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Pagamentos</p>
                <div className="p-1.5 bg-amber-100 rounded"><Wallet className="w-3.5 h-3.5 text-amber-600" /></div>
              </div>
              <p className="text-3xl font-bold text-gray-900">{kpis.pagamentos_vencendo}</p>
              <p className="text-xs text-gray-400 mt-1">vencendo em 7 dias</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/app/fornecedores">
          <Card className="hover:border-green-300 transition-colors cursor-pointer">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Fornecedores</p>
                <div className="p-1.5 bg-green-100 rounded"><Users className="w-3.5 h-3.5 text-green-600" /></div>
              </div>
              <p className="text-3xl font-bold text-gray-900">{kpis.total_fornecedores}</p>
              <p className="text-xs text-gray-400 mt-1">ativos</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gastos Recentes */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-gray-700">Pagamentos — Últimos 6 Meses</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard.gastos_recentes?.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={dashboard.gastos_recentes}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={(v) => `R$ ${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Bar dataKey="pago" name="Pago" fill="#16a34a" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="pendente" name="Pendente" fill="#ca8a04" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-gray-400 text-sm">Sem dados de pagamento ainda</div>
            )}
          </CardContent>
        </Card>

        {/* OCCs por status */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-gray-700">OCCs por Status</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard.occs_por_status?.length > 0 ? (
              <div className="space-y-2">
                {dashboard.occs_por_status.map((s: any) => (
                  <div key={s.status} className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">{s.status}</span>
                    <span className="font-semibold text-sm text-gray-900">{s.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-32 flex items-center justify-center text-gray-400 text-sm">Nenhuma OCC ainda</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alertas */}
        {dashboard.alertas?.length > 0 && (
          <Card className="border-red-100">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                Alertas ({dashboard.alertas.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {dashboard.alertas.slice(0, 6).map((alerta: any) => (
                  <li key={alerta.id} className="flex gap-2 items-start text-sm">
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${alerta.nivel === "critical" ? "bg-red-500" : "bg-amber-500"}`} />
                    <span className="text-gray-700">{alerta.mensagem}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Próximos pagamentos */}
        {dashboard.pagamentos_proximos?.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                Pagamentos em {dashboard.pagamentos_proximos.length > 0 ? "Aberto" : "Dia"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {dashboard.pagamentos_proximos.slice(0, 5).map((p: any) => (
                  <li key={p.id} className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium text-gray-800">{p.fornecedor_nome ?? "—"}</p>
                      <p className="text-xs text-gray-500">{p.occ_numero} · Vence {formatDate(p.data_vencimento)}</p>
                    </div>
                    <span className="font-semibold text-gray-900">{formatCurrency(p.valor)}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Materiais críticos */}
        {dashboard.materiais_criticos?.length > 0 && (
          <Card className={dashboard.alertas?.length > 0 ? "" : "lg:col-span-2"}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                <Package className="w-4 h-4 text-red-500" />
                Materiais com Estoque Crítico
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {dashboard.materiais_criticos.map((m: any) => (
                  <li key={m.id} className="flex items-center justify-between text-sm">
                    <div>
                      <span className="font-mono text-blue-600 font-semibold text-xs">{m.codv2}</span>
                      <span className="ml-2 text-gray-700">{m.nome}</span>
                    </div>
                    <span className="text-red-600 font-semibold">{m.estoque_atual}/{m.estoque_minimo} {m.unidade}</span>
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
