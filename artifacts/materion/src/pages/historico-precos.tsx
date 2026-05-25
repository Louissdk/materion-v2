import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, formatCurrency, formatDate } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, TrendingUp, TrendingDown, Minus, History } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Link } from "wouter";

export interface PrecoHistorico {
  id: number;
  material_id: number;
  codv2: string;
  fornecedor_id: number;
  occ_id?: number;
  preco: number;
  quantidade: number;
  variacao?: number;
  created_at: string;
  material_nome?: string;
  fornecedor_nome?: string;
  occ_numero?: string;
}

export default function HistoricoPrecos() {
  const [search, setSearch] = useState("");
  const [codv2Filter, setCodv2Filter] = useState("todos");
  const [fornFilter, setFornFilter] = useState("todos");

  const { data: historico = [], isLoading } = useQuery<PrecoHistorico[]>({
    queryKey: ["preco-historico"],
    queryFn: async () => (await api.get("/preco-historico")).data,
  });

  const { data: fornecedores = [] } = useQuery<any[]>({
    queryKey: ["fornecedores"],
    queryFn: async () => (await api.get("/fornecedores")).data,
  });

  const codv2List = [...new Set(historico.map(h => h.codv2))].sort();

  let filtered = historico;
  if (search) {
    filtered = filtered.filter(h =>
      h.codv2?.toLowerCase().includes(search.toLowerCase()) ||
      h.material_nome?.toLowerCase().includes(search.toLowerCase()) ||
      h.fornecedor_nome?.toLowerCase().includes(search.toLowerCase()) ||
      h.occ_numero?.toLowerCase().includes(search.toLowerCase())
    );
  }
  if (codv2Filter !== "todos") filtered = filtered.filter(h => h.codv2 === codv2Filter);
  if (fornFilter !== "todos") filtered = filtered.filter(h => String(h.fornecedor_id) === fornFilter);

  // Chart data for selected material
  const chartData = codv2Filter !== "todos"
    ? [...filtered]
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
        .map(h => ({
          data: formatDate(h.created_at),
          preco: h.preco,
        }))
    : [];

  // Summary per material
  const summaryByMat: Record<string, { codv2: string; nome: string; precos: number[]; last: number; variacao: number | null }> = {};
  for (const h of historico) {
    if (!summaryByMat[h.codv2]) {
      summaryByMat[h.codv2] = { codv2: h.codv2, nome: h.material_nome ?? h.codv2, precos: [], last: 0, variacao: null };
    }
    summaryByMat[h.codv2]!.precos.push(h.preco);
  }
  for (const item of Object.values(summaryByMat)) {
    const sorted = [...item.precos];
    item.last = sorted[sorted.length - 1] ?? 0;
    const prev = sorted[sorted.length - 2] ?? 0;
    if (prev > 0) item.variacao = ((item.last - prev) / prev) * 100;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2">
            <History className="h-6 w-6 text-orange-400" />
            Histórico de Preços
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {historico.length} registros · gravados automaticamente ao finalizar OCCs
          </p>
        </div>
      </div>

      {/* Summary cards */}
      {Object.keys(summaryByMat).length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {Object.values(summaryByMat).slice(0, 10).map(item => (
            <button
              key={item.codv2}
              onClick={() => setCodv2Filter(codv2Filter === item.codv2 ? "todos" : item.codv2)}
              className={`text-left p-3 rounded-lg border transition-all ${
                codv2Filter === item.codv2
                  ? "border-orange-500/60 bg-orange-500/5"
                  : "border-gray-800 bg-gray-900 hover:border-gray-700"
              }`}
            >
              <p className="font-mono text-orange-400 font-bold text-xs mb-1">{item.codv2}</p>
              <p className="text-gray-200 text-xs truncate mb-2">{item.nome}</p>
              <div className="flex items-center justify-between">
                <span className="text-gray-100 font-semibold tabular-nums text-sm">{formatCurrency(item.last)}</span>
                {item.variacao !== null && (
                  <span className={`flex items-center gap-0.5 text-xs font-semibold ${
                    item.variacao > 0 ? "text-red-400" : item.variacao < 0 ? "text-green-400" : "text-gray-400"
                  }`}>
                    {item.variacao > 0 ? <TrendingUp className="h-3 w-3" /> : item.variacao < 0 ? <TrendingDown className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                    {Math.abs(item.variacao).toFixed(1)}%
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-600 mt-1">{item.precos.length} compra{item.precos.length !== 1 ? "s" : ""}</p>
            </button>
          ))}
        </div>
      )}

      {/* Price evolution chart */}
      {codv2Filter !== "todos" && chartData.length > 1 && (
        <Card className="border-gray-800 bg-gray-900 border-l-2 border-l-orange-600">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-gray-300">
              Evolução de Preço — <span className="font-mono text-orange-400">{codv2Filter}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="data" tick={{ fontSize: 10, fill: "#6b7280" }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatCurrency(v)}
                  tick={{ fontSize: 10, fill: "#6b7280" }}
                  axisLine={false} tickLine={false} width={90}
                />
                <Tooltip
                  formatter={(v: number) => [formatCurrency(v), "Preço"]}
                  contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #374151", borderRadius: "8px", color: "#d1d5db" }}
                />
                <Line type="monotone" dataKey="preco" stroke="#f97316" strokeWidth={2}
                  dot={{ fill: "#f97316", r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-56">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          <Input className="pl-9 bg-gray-900 border-gray-700 text-gray-100 placeholder:text-gray-600"
            placeholder="Buscar por código, material ou fornecedor..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={codv2Filter} onValueChange={setCodv2Filter}>
          <SelectTrigger className="w-44 bg-gray-900 border-gray-700 text-gray-300"><SelectValue placeholder="Filtrar material" /></SelectTrigger>
          <SelectContent className="bg-gray-800 border-gray-700">
            <SelectItem value="todos" className="text-gray-200">Todos os materiais</SelectItem>
            {codv2List.map(c => <SelectItem key={c} value={c} className="text-gray-200 font-mono">{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={fornFilter} onValueChange={setFornFilter}>
          <SelectTrigger className="w-52 bg-gray-900 border-gray-700 text-gray-300"><SelectValue placeholder="Filtrar fornecedor" /></SelectTrigger>
          <SelectContent className="bg-gray-800 border-gray-700">
            <SelectItem value="todos" className="text-gray-200">Todos os fornecedores</SelectItem>
            {(fornecedores as any[]).map(f => (
              <SelectItem key={f.id} value={String(f.id)} className="text-gray-200">{f.razao_social}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card className="border-gray-800 bg-gray-900">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-800">
                <TableHead className="text-gray-400">CODv2</TableHead>
                <TableHead className="text-gray-400">Material</TableHead>
                <TableHead className="text-gray-400">Fornecedor</TableHead>
                <TableHead className="text-gray-400">OCC</TableHead>
                <TableHead className="text-gray-400 text-right">Preço Unit.</TableHead>
                <TableHead className="text-gray-400 text-right">Qtd</TableHead>
                <TableHead className="text-gray-400 text-right">Variação</TableHead>
                <TableHead className="text-gray-400">Data</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-gray-600">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-16">
                    <History className="h-10 w-10 text-gray-700 mx-auto mb-3" />
                    <p className="text-gray-500">Nenhum histórico de preço encontrado</p>
                    <p className="text-xs text-gray-700 mt-1">Os preços são gravados automaticamente ao finalizar uma OCC</p>
                  </TableCell>
                </TableRow>
              ) : filtered.map(h => (
                <TableRow key={h.id} className="border-gray-800 hover:bg-gray-800/30">
                  <TableCell className="font-mono font-bold text-orange-400 text-xs">{h.codv2}</TableCell>
                  <TableCell className="text-gray-200 text-sm">{h.material_nome ?? "—"}</TableCell>
                  <TableCell className="text-gray-300 text-sm">{h.fornecedor_nome ?? `Forn. ${h.fornecedor_id}`}</TableCell>
                  <TableCell>
                    {h.occ_numero ? (
                      <Link href={`/app/occs/${h.occ_id}`} className="font-mono text-orange-400 text-xs hover:text-orange-300">
                        {h.occ_numero}
                      </Link>
                    ) : <span className="text-gray-600">—</span>}
                  </TableCell>
                  <TableCell className="text-gray-100 font-semibold tabular-nums text-right">{formatCurrency(h.preco)}</TableCell>
                  <TableCell className="text-gray-400 tabular-nums text-right">{h.quantidade ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    {h.variacao != null ? (
                      <span className={`flex items-center justify-end gap-1 font-semibold text-xs ${
                        Number(h.variacao) > 0 ? "text-red-400" : Number(h.variacao) < 0 ? "text-green-400" : "text-gray-400"
                      }`}>
                        {Number(h.variacao) > 0
                          ? <TrendingUp className="h-3 w-3" />
                          : Number(h.variacao) < 0
                            ? <TrendingDown className="h-3 w-3" />
                            : <Minus className="h-3 w-3" />}
                        {Math.abs(Number(h.variacao)).toFixed(2)}%
                      </span>
                    ) : <span className="text-gray-600 text-xs">—</span>}
                  </TableCell>
                  <TableCell className="text-gray-500 text-xs">{formatDate(h.created_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
