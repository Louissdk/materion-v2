import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, formatCurrency, formatDate } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { CheckCircle2, Clock, AlertCircle, TrendingUp, TrendingDown, DollarSign } from "lucide-react";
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
  const atrasados = calendario.filter((p: any) => p.status === "Atrasado" || (p.status === "Pendente" && new Date(p.data_vencimento) < now));
  const totalMes = calendario.reduce((acc: number, p: any) => acc + (p.valor ?? 0), 0);
  const totalPago = pagos.reduce((acc: number, p: any) => acc + (p.valor ?? 0), 0);
  const totalPendente = pendentes.reduce((acc: number, p: any) => acc + (p.valor ?? 0), 0);

  const STATUS_CLASS: Record<string, string> = {
    Pago: "bg-green-100 text-green-700",
    Pendente: "bg-yellow-100 text-yellow-700",
    Atrasado: "bg-red-100 text-red-700",
    Cancelado: "bg-slate-100 text-slate-500",
  };

  const meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const anos = [String(now.getFullYear() - 1), String(now.getFullYear()), String(now.getFullYear() + 1)];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Financeiro</h1>
          <p className="text-sm text-gray-500 mt-1">Controle de pagamentos e projeções</p>
        </div>
        <div className="flex gap-2">
          <Select value={mes} onValueChange={setMes}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>{meses.map((m, i) => <SelectItem key={i + 1} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={ano} onValueChange={setAno}>
            <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
            <SelectContent>{anos.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4 flex items-start gap-3">
            <div className="p-2 bg-blue-100 rounded-lg"><DollarSign className="h-5 w-5 text-blue-600" /></div>
            <div><p className="text-sm text-gray-500">Total do Mês</p><p className="text-xl font-bold">{formatCurrency(totalMes)}</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-start gap-3">
            <div className="p-2 bg-green-100 rounded-lg"><CheckCircle2 className="h-5 w-5 text-green-600" /></div>
            <div><p className="text-sm text-gray-500">Pago</p><p className="text-xl font-bold text-green-700">{formatCurrency(totalPago)}</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-start gap-3">
            <div className="p-2 bg-yellow-100 rounded-lg"><Clock className="h-5 w-5 text-yellow-600" /></div>
            <div><p className="text-sm text-gray-500">Pendente</p><p className="text-xl font-bold text-yellow-700">{formatCurrency(totalPendente)}</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-start gap-3">
            <div className="p-2 bg-red-100 rounded-lg"><AlertCircle className="h-5 w-5 text-red-600" /></div>
            <div><p className="text-sm text-gray-500">Em Atraso</p><p className="text-xl font-bold text-red-700">{atrasados.length} pagamentos</p></div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="calendario">
        <TabsList>
          <TabsTrigger value="calendario">Calendário de Pagamentos</TabsTrigger>
          <TabsTrigger value="projecao">Projeção Anual</TabsTrigger>
        </TabsList>

        <TabsContent value="calendario">
          <Card className="mt-4">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vencimento</TableHead>
                    <TableHead>OCC</TableHead>
                    <TableHead>Fornecedor</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Pagamento</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {calendario.length === 0 ? (
                    <TableRow><TableCell colSpan={8} className="text-center py-8 text-gray-500">Nenhum pagamento para este mês</TableCell></TableRow>
                  ) : calendario.map((p: any) => {
                    const vencido = p.status === "Pendente" && new Date(p.data_vencimento) < now;
                    return (
                      <TableRow key={p.id} className={vencido ? "bg-red-50" : ""}>
                        <TableCell className={vencido ? "text-red-600 font-semibold" : ""}>{formatDate(p.data_vencimento)}</TableCell>
                        <TableCell className="font-mono text-sm">{p.occ_numero ?? "—"}</TableCell>
                        <TableCell>{p.fornecedor_nome ?? "—"}</TableCell>
                        <TableCell className="max-w-40 truncate">{p.descricao ?? "—"}</TableCell>
                        <TableCell className="font-semibold">{formatCurrency(p.valor)}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_CLASS[vencido ? "Atrasado" : p.status] ?? ""}`}>
                            {vencido ? "Atrasado" : p.status}
                          </span>
                        </TableCell>
                        <TableCell>{p.data_pagamento ? formatDate(p.data_pagamento) : "—"}</TableCell>
                        <TableCell className="text-right">
                          {p.status === "Pendente" && (
                            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => pagarMutation.mutate({ id: p.id })}>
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
                <Card><CardContent className="pt-4"><p className="text-sm text-gray-500">Total Previsto {ano}</p><p className="text-2xl font-bold">{formatCurrency(projecoes.total_previsto)}</p></CardContent></Card>
                <Card><CardContent className="pt-4"><p className="text-sm text-gray-500">Pago</p><p className="text-2xl font-bold text-green-700">{formatCurrency(projecoes.total_pago)}</p></CardContent></Card>
                <Card><CardContent className="pt-4"><p className="text-sm text-gray-500">Pendente</p><p className="text-2xl font-bold text-yellow-700">{formatCurrency(projecoes.total_pendente)}</p></CardContent></Card>
                <Card><CardContent className="pt-4"><p className="text-sm text-gray-500">Atrasado</p><p className="text-2xl font-bold text-red-700">{formatCurrency(projecoes.total_atrasado)}</p></CardContent></Card>
              </div>
            )}
            <Card>
              <CardHeader><CardTitle className="text-base">Gastos por Mês — {ano}</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={gastosData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" />
                    <YAxis tickFormatter={(v) => `R$ ${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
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
