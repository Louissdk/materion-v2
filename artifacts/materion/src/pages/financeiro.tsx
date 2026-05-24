import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, formatCurrency, formatDate } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { CheckCircle2, Clock, AlertCircle, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const now = new Date();

export default function Financeiro() {
  const [mes, setMes] = useState(String(now.getMonth() + 1));
  const [ano, setAno] = useState(String(now.getFullYear()));
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: calendario = [] } = useQuery<any[]>({
    queryKey: ["financeiro-calendario", mes, ano],
    queryFn: async () => (await api.get("/financeiro/calendario", { params: { mes, ano } })).data,
  });

  const { data: projecoes } = useQuery({
    queryKey: ["financeiro-projecoes", ano],
    queryFn: async () => (await api.get("/financeiro/projecoes", { params: { ano } })).data as any,
  });

  const { data: gastosData = [] } = useQuery<any[]>({
    queryKey: ["financeiro-gastos", ano],
    queryFn: async () => (await api.get("/financeiro/gastos-mes", { params: { ano } })).data,
  });

  const pagarMutation = useMutation({
    mutationFn: async ({ id, forma }: { id: number; forma?: string }) =>
      (await api.patch(`/financeiro/pagamentos/${id}`, { status: "Pago", data_pagamento: new Date().toISOString().split("T")[0], forma_pagamento: forma })).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["financeiro-calendario"] });
      qc.invalidateQueries({ queryKey: ["financeiro-projecoes"] });
      toast({ title: "Pagamento registrado" });
    },
    onError: () => toast({ title: "Erro ao registrar pagamento", variant: "destructive" }),
  });

  const pendentes = calendario.filter((p: any) => p.status === "Pendente");
  const pagos = calendario.filter((p: any) => p.status === "Pago");
  const atrasados = calendario.filter((p: any) => p.status === "Pendente" && new Date(p.data_vencimento) < now);
  const totalMes = calendario.reduce((acc: number, p: any) => acc + (p.valor ?? 0), 0);
  const totalPago = pagos.reduce((acc: number, p: any) => acc + (p.valor ?? 0), 0);
  const totalPendente = pendentes.reduce((acc: number, p: any) => acc + (p.valor ?? 0), 0);

  const STATUS_CLASS: Record<string, string> = {
    Pago: "bg-green-950 text-green-300 border-green-800",
    Pendente: "bg-yellow-950 text-yellow-300 border-yellow-800",
    Atrasado: "bg-red-950 text-red-300 border-red-800",
    Cancelado: "bg-gray-800 text-gray-500 border-gray-700",
  };

  const meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const anos = [String(now.getFullYear() - 1), String(now.getFullYear()), String(now.getFullYear() + 1)];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Financeiro</h1>
          <p className="text-sm text-gray-500 mt-1">Controle de pagamentos e projeções</p>
        </div>
        <div className="flex gap-2">
          <Select value={mes} onValueChange={setMes}>
            <SelectTrigger className="w-32 bg-gray-900 border-gray-700 text-gray-300"><SelectValue /></SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-700">{meses.map((m, i) => <SelectItem key={i + 1} value={String(i + 1)} className="text-gray-200">{m}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={ano} onValueChange={setAno}>
            <SelectTrigger className="w-24 bg-gray-900 border-gray-700 text-gray-300"><SelectValue /></SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-700">{anos.map(a => <SelectItem key={a} value={a} className="text-gray-200">{a}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-gray-800 bg-gray-900">
          <CardContent className="pt-4 flex items-start gap-3">
            <div className="p-2 bg-blue-500/10 rounded border border-blue-500/20"><DollarSign className="h-5 w-5 text-blue-400" /></div>
            <div><p className="text-xs text-gray-500 uppercase tracking-wide">Total do Mês</p><p className="text-xl font-bold text-gray-100">{formatCurrency(totalMes)}</p></div>
          </CardContent>
        </Card>
        <Card className="border-gray-800 bg-gray-900">
          <CardContent className="pt-4 flex items-start gap-3">
            <div className="p-2 bg-green-500/10 rounded border border-green-500/20"><CheckCircle2 className="h-5 w-5 text-green-400" /></div>
            <div><p className="text-xs text-gray-500 uppercase tracking-wide">Pago</p><p className="text-xl font-bold text-green-400">{formatCurrency(totalPago)}</p></div>
          </CardContent>
        </Card>
        <Card className="border-gray-800 bg-gray-900">
          <CardContent className="pt-4 flex items-start gap-3">
            <div className="p-2 bg-yellow-500/10 rounded border border-yellow-500/20"><Clock className="h-5 w-5 text-yellow-400" /></div>
            <div><p className="text-xs text-gray-500 uppercase tracking-wide">Pendente</p><p className="text-xl font-bold text-yellow-400">{formatCurrency(totalPendente)}</p></div>
          </CardContent>
        </Card>
        <Card className={`bg-gray-900 ${atrasados.length > 0 ? "border-red-800/50" : "border-gray-800"}`}>
          <CardContent className="pt-4 flex items-start gap-3">
            <div className="p-2 bg-red-500/10 rounded border border-red-500/20"><AlertCircle className="h-5 w-5 text-red-400" /></div>
            <div><p className="text-xs text-gray-500 uppercase tracking-wide">Em Atraso</p><p className={`text-xl font-bold ${atrasados.length > 0 ? "text-red-400" : "text-gray-100"}`}>{atrasados.length} pag.</p></div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="calendario">
        <TabsList className="bg-gray-900 border border-gray-800">
          <TabsTrigger value="calendario" className="data-[state=active]:bg-gray-800">Calendário de Pagamentos</TabsTrigger>
          <TabsTrigger value="projecao" className="data-[state=active]:bg-gray-800">Projeção Anual</TabsTrigger>
        </TabsList>

        <TabsContent value="calendario">
          <Card className="mt-4 border-gray-800 bg-gray-900">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-800">
                    <TableHead className="text-gray-400">Vencimento</TableHead>
                    <TableHead className="text-gray-400">OCC</TableHead>
                    <TableHead className="text-gray-400">Fornecedor</TableHead>
                    <TableHead className="text-gray-400">Descrição</TableHead>
                    <TableHead className="text-gray-400">Valor</TableHead>
                    <TableHead className="text-gray-400">Status</TableHead>
                    <TableHead className="text-gray-400">Pagamento</TableHead>
                    <TableHead className="text-right text-gray-400">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {calendario.length === 0 ? (
                    <TableRow><TableCell colSpan={8} className="text-center py-8 text-gray-600">Nenhum pagamento para este mês</TableCell></TableRow>
                  ) : calendario.map((p: any) => {
                    const vencido = p.status === "Pendente" && new Date(p.data_vencimento) < now;
                    return (
                      <TableRow key={p.id} className={`border-gray-800 hover:bg-gray-800/30 ${vencido ? "border-l-2 border-l-red-700" : ""}`}>
                        <TableCell className={vencido ? "text-red-400 font-semibold" : "text-gray-300"}>{formatDate(p.data_vencimento)}</TableCell>
                        <TableCell className="font-mono text-sm text-orange-400">{p.occ_numero ?? "—"}</TableCell>
                        <TableCell className="text-gray-300">{p.fornecedor_nome ?? "—"}</TableCell>
                        <TableCell className="max-w-40 truncate text-gray-400 text-sm">{p.descricao ?? "—"}</TableCell>
                        <TableCell className="font-semibold text-gray-200 tabular-nums">{formatCurrency(p.valor)}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${STATUS_CLASS[vencido ? "Atrasado" : p.status] ?? ""}`}>
                            {vencido ? "Atrasado" : p.status}
                          </span>
                        </TableCell>
                        <TableCell className="text-gray-500 text-sm">{p.data_pagamento ? formatDate(p.data_pagamento) : "—"}</TableCell>
                        <TableCell className="text-right">
                          {p.status === "Pendente" && (
                            <Button size="sm" variant="outline" className="h-7 text-xs border-gray-600 text-gray-300 hover:bg-gray-800" onClick={() => pagarMutation.mutate({ id: p.id })}>
                              <CheckCircle2 className="h-3 w-3 mr-1" />Pagar
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="projecao">
          <div className="mt-4 space-y-6">
            {projecoes && (
              <div className="grid grid-cols-4 gap-4">
                <Card className="border-gray-800 bg-gray-900"><CardContent className="pt-4"><p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Total Previsto {ano}</p><p className="text-2xl font-bold text-gray-100">{formatCurrency(projecoes.total_previsto)}</p></CardContent></Card>
                <Card className="border-gray-800 bg-gray-900"><CardContent className="pt-4"><p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Pago</p><p className="text-2xl font-bold text-green-400">{formatCurrency(projecoes.total_pago)}</p></CardContent></Card>
                <Card className="border-gray-800 bg-gray-900"><CardContent className="pt-4"><p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Pendente</p><p className="text-2xl font-bold text-yellow-400">{formatCurrency(projecoes.total_pendente)}</p></CardContent></Card>
                <Card className="border-gray-800 bg-gray-900"><CardContent className="pt-4"><p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Atrasado</p><p className="text-2xl font-bold text-red-400">{formatCurrency(projecoes.total_atrasado)}</p></CardContent></Card>
              </div>
            )}
            <Card className="border-gray-800 bg-gray-900">
              <CardHeader><CardTitle className="text-sm font-semibold text-gray-300">Gastos por Mês — {ano}</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={gastosData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6b7280" }} />
                    <YAxis tickFormatter={(v) => `R$ ${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 10, fill: "#6b7280" }} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ backgroundColor: "#111827", border: "1px solid #374151", borderRadius: "6px", color: "#d1d5db" }} />
                    <Legend />
                    <Bar dataKey="pago" name="Pago" fill="#16a34a" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="pendente" name="Pendente" fill="#ca8a04" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
