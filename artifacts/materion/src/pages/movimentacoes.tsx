import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, formatDate, formatDatetime } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, ArrowDown, ArrowUp, ArrowLeftRight } from "lucide-react";

const TIPO_CLASS: Record<string, string> = {
  Entrada: "bg-green-950 text-green-300 border-green-800",
  Saída: "bg-red-950 text-red-300 border-red-800",
  Consumo: "bg-orange-950 text-orange-300 border-orange-800",
  Transferência: "bg-blue-950 text-blue-300 border-blue-800",
  Ajuste: "bg-purple-950 text-purple-300 border-purple-800",
  Devolução: "bg-teal-950 text-teal-300 border-teal-800",
};

const TIPO_ICON: Record<string, React.ReactNode> = {
  Entrada: <ArrowDown className="h-3 w-3" />,
  Saída: <ArrowUp className="h-3 w-3" />,
  Consumo: <ArrowUp className="h-3 w-3" />,
  Transferência: <ArrowLeftRight className="h-3 w-3" />,
  Ajuste: <ArrowLeftRight className="h-3 w-3" />,
  Devolução: <ArrowDown className="h-3 w-3" />,
};

export default function Movimentacoes() {
  const [search, setSearch] = useState("");
  const [tipoFilter, setTipoFilter] = useState("todos");

  const { data: movimentacoes = [], isLoading } = useQuery<any[]>({
    queryKey: ["movimentacoes-all"],
    queryFn: async () => (await api.get("/movimentacao")).data,
    refetchInterval: 30000,
  });

  const filtered = movimentacoes.filter((m: any) => {
    const matchSearch = !search ||
      m.material_nome?.toLowerCase().includes(search.toLowerCase()) ||
      m.codv2?.toLowerCase().includes(search.toLowerCase()) ||
      m.justificativa?.toLowerCase().includes(search.toLowerCase());
    const matchTipo = tipoFilter === "todos" || m.tipo === tipoFilter;
    return matchSearch && matchTipo;
  });

  const entradas = movimentacoes.filter((m: any) => m.tipo === "Entrada").length;
  const saidas = movimentacoes.filter((m: any) => m.tipo === "Saída" || m.tipo === "Consumo").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-100">Movimentações de Estoque</h1>
        <p className="text-sm text-gray-500 mt-1">{movimentacoes.length} movimentações · {entradas} entradas · {saidas} saídas</p>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          <Input className="pl-9 bg-gray-900 border-gray-700 text-gray-100 placeholder:text-gray-600" placeholder="Buscar por material ou justificativa..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={tipoFilter} onValueChange={setTipoFilter}>
          <SelectTrigger className="w-44 bg-gray-900 border-gray-700 text-gray-300"><SelectValue /></SelectTrigger>
          <SelectContent className="bg-gray-800 border-gray-700">
            <SelectItem value="todos" className="text-gray-200">Todos os tipos</SelectItem>
            {Object.keys(TIPO_CLASS).map(t => <SelectItem key={t} value={t} className="text-gray-200">{t}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card className="border-gray-800 bg-gray-900">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-800">
                <TableHead className="text-gray-400">Data/Hora</TableHead>
                <TableHead className="text-gray-400">Tipo</TableHead>
                <TableHead className="text-gray-400">Material</TableHead>
                <TableHead className="text-gray-400">Quantidade</TableHead>
                <TableHead className="text-gray-400">Setor</TableHead>
                <TableHead className="text-gray-400">Usuário</TableHead>
                <TableHead className="text-gray-400">Justificativa</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12 text-gray-600">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12 text-gray-600">Nenhuma movimentação encontrada</TableCell></TableRow>
              ) : filtered.map((m: any) => (
                <TableRow key={m.id} className="border-gray-800 hover:bg-gray-800/30">
                  <TableCell className="text-gray-500 text-xs font-mono">{formatDatetime(m.created_at)}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded font-medium border ${TIPO_CLASS[m.tipo] ?? "bg-gray-800 text-gray-400 border-gray-700"}`}>
                      {TIPO_ICON[m.tipo]}
                      {m.tipo}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-xs text-orange-400 font-semibold">{m.codv2}</span>
                    <span className="text-gray-300 ml-2 text-sm">{m.material_nome}</span>
                  </TableCell>
                  <TableCell className="text-gray-300 font-semibold tabular-nums">{m.quantidade} {m.unidade}</TableCell>
                  <TableCell className="text-gray-500 text-sm">{m.setor_nome ?? "—"}</TableCell>
                  <TableCell className="text-gray-500 text-sm">{m.usuario_nome ?? "—"}</TableCell>
                  <TableCell className="text-gray-600 text-sm max-w-48 truncate">{m.justificativa ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
