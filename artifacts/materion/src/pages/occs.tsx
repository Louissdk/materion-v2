import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, formatCurrency, formatDate } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Eye, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

const STATUS_CLASS: Record<string, string> = {
  Rascunho: "bg-gray-800 text-gray-400 border-gray-700",
  Enviada: "bg-blue-950 text-blue-300 border-blue-800",
  "Em Negociação": "bg-yellow-950 text-yellow-300 border-yellow-800",
  Respondida: "bg-purple-950 text-purple-300 border-purple-800",
  Aprovada: "bg-green-950 text-green-300 border-green-800",
  Comprada: "bg-teal-950 text-teal-300 border-teal-800",
  "Em Produção": "bg-orange-950 text-orange-300 border-orange-800",
  "Em Rota": "bg-indigo-950 text-indigo-300 border-indigo-800",
  Recebida: "bg-emerald-950 text-emerald-300 border-emerald-800",
  Finalizada: "bg-slate-900 text-slate-400 border-slate-700",
};

const PRIORIDADE_CLASS: Record<string, string> = {
  Baixa: "bg-gray-800 text-gray-400 border-gray-700",
  Normal: "bg-blue-950 text-blue-300 border-blue-800",
  Alta: "bg-orange-950 text-orange-300 border-orange-800",
  Urgente: "bg-red-950 text-red-300 border-red-800",
};

const OCC_STATUSES = ["Rascunho", "Enviada", "Em Negociação", "Respondida", "Aprovada", "Comprada", "Em Produção", "Em Rota", "Recebida", "Finalizada"];

export default function OCCs() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [novaOccOpen, setNovaOccOpen] = useState(false);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ["occs", statusFilter],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (statusFilter !== "todos") params["status"] = statusFilter;
      return (await api.get("/occs", { params })).data as { data: any[]; total: number };
    },
  });

  const { data: fornecedores = [] } = useQuery<any[]>({
    queryKey: ["fornecedores-select"],
    queryFn: async () => (await api.get("/fornecedores")).data,
  });

  const criarMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post("/occs", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["occs"] });
      setNovaOccOpen(false);
      toast({ title: "OCC criada com sucesso" });
    },
    onError: (e: any) => toast({ title: e?.response?.data?.error ?? "Erro ao criar OCC", variant: "destructive" }),
  });

  const deletarMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/occs/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["occs"] }); toast({ title: "OCC excluída" }); },
    onError: () => toast({ title: "Apenas OCCs em Rascunho podem ser excluídas", variant: "destructive" }),
  });

  const occs = data?.data ?? [];
  const filtered = search
    ? occs.filter((o: any) =>
        o.numero?.toLowerCase().includes(search.toLowerCase()) ||
        o.fornecedor_nome?.toLowerCase().includes(search.toLowerCase())
      )
    : occs;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    criarMutation.mutate({
      fornecedor_id: parseInt(fd.get("fornecedor_id") as string),
      prioridade: fd.get("prioridade"),
      data_entrega: fd.get("data_entrega") || undefined,
      observacoes: fd.get("observacoes") || undefined,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">OCCs — Ordens de Compra</h1>
          <p className="text-sm text-gray-500 mt-1">{data?.total ?? 0} ordens no total</p>
        </div>
        <Dialog open={novaOccOpen} onOpenChange={setNovaOccOpen}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-400 text-white">
              <Plus className="h-4 w-4 mr-2" />Nova OCC
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-gray-900 border-gray-700">
            <DialogHeader><DialogTitle className="text-gray-100">Nova Ordem de Compra</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="text-gray-300">Fornecedor *</Label>
                <Select name="fornecedor_id" required>
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100">
                    <SelectValue placeholder="Selecione o fornecedor" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    {(fornecedores as any[]).filter(f => f.ativo).map((f: any) => (
                      <SelectItem key={f.id} value={String(f.id)} className="text-gray-200">{f.razao_social}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-gray-300">Prioridade</Label>
                <Select name="prioridade" defaultValue="Normal">
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    {["Baixa", "Normal", "Alta", "Urgente"].map(p => <SelectItem key={p} value={p} className="text-gray-200">{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-gray-300">Data de Entrega</Label>
                <Input type="date" name="data_entrega" className="bg-gray-800 border-gray-700 text-gray-100" />
              </div>
              <div>
                <Label className="text-gray-300">Observações</Label>
                <Textarea name="observacoes" rows={3} className="bg-gray-800 border-gray-700 text-gray-100" />
              </div>
              <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
                <Button type="button" variant="outline" onClick={() => setNovaOccOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
                <Button type="submit" disabled={criarMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Criar OCC</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          <Input className="pl-9 bg-gray-900 border-gray-700 text-gray-100 placeholder:text-gray-600" placeholder="Buscar por número ou fornecedor..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48 bg-gray-900 border-gray-700 text-gray-300"><SelectValue /></SelectTrigger>
          <SelectContent className="bg-gray-800 border-gray-700">
            <SelectItem value="todos" className="text-gray-200">Todos os status</SelectItem>
            {OCC_STATUSES.map(s => <SelectItem key={s} value={s} className="text-gray-200">{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card className="border-gray-800 bg-gray-900">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-800 hover:bg-transparent">
                <TableHead className="text-gray-400">Número</TableHead>
                <TableHead className="text-gray-400">Fornecedor</TableHead>
                <TableHead className="text-gray-400">Status</TableHead>
                <TableHead className="text-gray-400">Prioridade</TableHead>
                <TableHead className="text-gray-400">Entrega</TableHead>
                <TableHead className="text-gray-400">Valor Total</TableHead>
                <TableHead className="text-gray-400">Criado em</TableHead>
                <TableHead className="text-right text-gray-400">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-gray-600">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-gray-600">Nenhuma OCC encontrada</TableCell></TableRow>
              ) : filtered.map((o: any) => (
                <TableRow key={o.id} className={`border-gray-800 hover:bg-gray-800/30 ${o.atrasada ? "border-l-2 border-l-red-700" : ""}`}>
                  <TableCell>
                    <Link to={`/app/occs/${o.id}`} className="font-mono font-semibold text-orange-400 hover:text-orange-300 text-sm">
                      {o.numero}
                    </Link>
                    {o.atrasada && <span className="ml-2 text-xs text-red-400 font-semibold">ATRASADA</span>}
                  </TableCell>
                  <TableCell className="text-gray-300">{o.fornecedor_nome ?? "—"}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${STATUS_CLASS[o.status] ?? "bg-gray-800 text-gray-400 border-gray-700"}`}>
                      {o.status}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${PRIORIDADE_CLASS[o.prioridade] ?? ""}`}>
                      {o.prioridade}
                    </span>
                  </TableCell>
                  <TableCell className="text-gray-400 text-sm">{formatDate(o.data_entrega)}</TableCell>
                  <TableCell className="text-gray-300 font-medium tabular-nums">{o.total_valor > 0 ? formatCurrency(o.total_valor) : "—"}</TableCell>
                  <TableCell className="text-gray-500 text-sm">{formatDate(o.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Link to={`/app/occs/${o.id}`}>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-gray-200 hover:bg-gray-800">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                      {o.status === "Rascunho" && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-600 hover:text-red-400 hover:bg-gray-800"
                          onClick={() => { if (confirm("Excluir esta OCC?")) deletarMutation.mutate(o.id); }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
