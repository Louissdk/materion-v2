import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, formatCurrency, formatDate } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

export default function HistoricoPrecos() {
  const [materialId, setMaterialId] = useState<string>("");

  const { data: materiais = [] } = useQuery<any[]>({
    queryKey: ["materiais"],
    queryFn: async () => (await api.get("/materiais")).data,
  });

  const { data: historico = [], isLoading } = useQuery<any[]>({
    queryKey: ["historico-precos", materialId],
    queryFn: async () => {
      if (!materialId) return [];
      return (await api.get(`/preco-historico`, { params: { material_id: materialId } })).data;
    },
    enabled: !!materialId,
  });

  const materialAtual = (materiais as any[]).find((m: any) => String(m.id) === materialId);

  const precoAtual = historico.length > 0 ? parseFloat(historico[0]?.preco_unitario ?? "0") : 0;
  const precoAnterior = historico.length > 1 ? parseFloat(historico[1]?.preco_unitario ?? "0") : 0;
  const variacao = precoAnterior > 0 ? ((precoAtual - precoAnterior) / precoAnterior) * 100 : 0;

  const chartData = [...historico].reverse().map((h: any, i: number) => ({
    label: formatDate(h.data_registro),
    preco: parseFloat(h.preco_unitario),
    fornecedor: h.fornecedor_nome ?? "—",
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Histórico de Preços</h1>
          <p className="text-sm text-gray-500 mt-1">Evolução de preços por material e fornecedor</p>
        </div>
        <Select value={materialId} onValueChange={setMaterialId}>
          <SelectTrigger className="w-72 bg-gray-900 border-gray-700 text-gray-300">
            <SelectValue placeholder="Selecione um material..." />
          </SelectTrigger>
          <SelectContent className="bg-gray-800 border-gray-700">
            {(materiais as any[]).map((m: any) => (
              <SelectItem key={m.id} value={String(m.id)} className="text-gray-200">
                <span className="font-mono text-orange-400 mr-2">{m.codv2}</span>{m.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!materialId ? (
        <div className="flex items-center justify-center h-64 text-gray-600 text-sm">
          Selecione um material para ver o histórico de preços
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4">
            <Card className="border-gray-800 bg-gray-900">
              <CardContent className="pt-4">
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Preço Atual</p>
                <p className="text-2xl font-bold text-gray-100">{precoAtual > 0 ? formatCurrency(precoAtual) : "—"}</p>
                <p className="text-xs text-gray-500 mt-1">{materialAtual?.unidade ? `por ${materialAtual.unidade}` : ""}</p>
              </CardContent>
            </Card>
            <Card className="border-gray-800 bg-gray-900">
              <CardContent className="pt-4">
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Variação</p>
                <div className="flex items-center gap-2">
                  {variacao > 0 ? <TrendingUp className="h-5 w-5 text-red-400" /> : variacao < 0 ? <TrendingDown className="h-5 w-5 text-green-400" /> : <Minus className="h-5 w-5 text-gray-500" />}
                  <p className={`text-2xl font-bold ${variacao > 0 ? "text-red-400" : variacao < 0 ? "text-green-400" : "text-gray-400"}`}>
                    {variacao !== 0 ? `${variacao > 0 ? "+" : ""}${variacao.toFixed(1)}%` : "—"}
                  </p>
                </div>
                <p className="text-xs text-gray-500 mt-1">vs. registro anterior</p>
              </CardContent>
            </Card>
            <Card className="border-gray-800 bg-gray-900">
              <CardContent className="pt-4">
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Registros</p>
                <p className="text-2xl font-bold text-gray-100">{historico.length}</p>
                <p className="text-xs text-gray-500 mt-1">entradas no histórico</p>
              </CardContent>
            </Card>
          </div>

          {chartData.length > 1 && (
            <Card className="border-gray-800 bg-gray-900">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-gray-300">Evolução do Preço</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#6b7280" }} />
                    <YAxis tickFormatter={(v) => formatCurrency(v)} tick={{ fontSize: 10, fill: "#6b7280" }} width={80} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ backgroundColor: "#111827", border: "1px solid #374151", borderRadius: "6px", color: "#d1d5db" }} />
                    <Line type="monotone" dataKey="preco" stroke="#f97316" strokeWidth={2} dot={{ fill: "#f97316", r: 3 }} name="Preço" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          <Card className="border-gray-800 bg-gray-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-gray-300">Registros de Preço</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-800">
                    <TableHead className="text-gray-400">Data</TableHead>
                    <TableHead className="text-gray-400">Fornecedor</TableHead>
                    <TableHead className="text-gray-400">Preço Unitário</TableHead>
                    <TableHead className="text-gray-400">Variação</TableHead>
                    <TableHead className="text-gray-400">OCC</TableHead>
                    <TableHead className="text-gray-400">Observações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-gray-600">Carregando...</TableCell></TableRow>
                  ) : historico.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-gray-600">Nenhum histórico para este material</TableCell></TableRow>
                  ) : historico.map((h: any, i: number) => {
                    const prev = historico[i + 1];
                    const prevPreco = prev ? parseFloat(prev.preco_unitario ?? "0") : 0;
                    const preco = parseFloat(h.preco_unitario ?? "0");
                    const var_ = prevPreco > 0 ? ((preco - prevPreco) / prevPreco) * 100 : 0;
                    return (
                      <TableRow key={h.id} className="border-gray-800 hover:bg-gray-800/30">
                        <TableCell className="text-gray-300 text-sm">{formatDate(h.data_registro)}</TableCell>
                        <TableCell className="text-gray-300">{h.fornecedor_nome ?? "—"}</TableCell>
                        <TableCell className="font-semibold text-gray-200 tabular-nums">{formatCurrency(preco)}</TableCell>
                        <TableCell>
                          {prevPreco > 0 && (
                            <span className={`text-sm font-medium ${var_ > 0 ? "text-red-400" : var_ < 0 ? "text-green-400" : "text-gray-500"}`}>
                              {var_ > 0 ? "+" : ""}{var_.toFixed(1)}%
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-orange-400">{h.occ_numero ?? "—"}</TableCell>
                        <TableCell className="text-gray-500 text-sm">{h.observacoes ?? "—"}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
