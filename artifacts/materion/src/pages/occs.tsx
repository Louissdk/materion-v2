import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, formatCurrency, formatDate } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Eye, Edit, Trash2, Copy, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

const STATUS_COLORS: Record<string, string> = {
  Rascunho: "secondary", Enviada: "default", "Em Negociação": "outline", Respondida: "default",
  Aprovada: "default", Comprada: "default", "Em Produção": "default", "Em Rota": "default",
  Recebida: "default", Finalizada: "default",
};

const STATUS_BADGE_CLASS: Record<string, string> = {
  Rascunho: "bg-gray-100 text-gray-700",
  Enviada: "bg-blue-100 text-blue-700",
  "Em Negociação": "bg-yellow-100 text-yellow-700",
  Respondida: "bg-purple-100 text-purple-700",
  Aprovada: "bg-green-100 text-green-700",
  Comprada: "bg-teal-100 text-teal-700",
  "Em Produção": "bg-orange-100 text-orange-700",
  "Em Rota": "bg-indigo-100 text-indigo-700",
  Recebida: "bg-emerald-100 text-emerald-700",
  Finalizada: "bg-slate-100 text-slate-700",
};

const PRIORIDADE_CLASS: Record<string, string> = {
  Baixa: "bg-gray-100 text-gray-600",
  Normal: "bg-blue-100 text-blue-700",
  Alta: "bg-orange-100 text-orange-700",
  Urgente: "bg-red-100 text-red-700",
};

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
      const r = await api.get("/occs", { params });
      return r.data as { data: any[]; total: number };
    },
  });

  const { data: fornecedores } = useQuery({
    queryKey: ["fornecedores-select"],
    queryFn: async () => (await api.get("/fornecedores")).data as any[],
  });

  const criarMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post("/occs", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["occs"] });
      setNovaOccOpen(false);
      toast({ title: "OCC criada com sucesso" });
    },
    onError: () => toast({ title: "Erro ao criar OCC", variant: "destructive" }),
  });

  const deletarMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/occs/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["occs"] }); toast({ title: "OCC excluída" }); },
  });

  const occs = data?.data ?? [];
  const filtered = search ? occs.filter((o: any) => o.numero?.toLowerCase().includes(search.toLowerCase()) || o.fornecedor_nome?.toLowerCase().includes(search.toLowerCase())) : occs;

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
          <h1 className="text-2xl font-bold text-gray-900">OCCs — Ordens de Compra</h1>
          <p className="text-sm text-gray-500 mt-1">{data?.total ?? 0} ordens no total</p>
        </div>
        <Dialog open={novaOccOpen} onOpenChange={setNovaOccOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />Nova OCC</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nova Ordem de Compra</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Fornecedor *</Label>
                <Select name="fornecedor_id" required>
                  <SelectTrigger><SelectValue placeholder="Selecione o fornecedor" /></SelectTrigger>
                  <SelectContent>
                    {fornecedores?.map((f: any) => (
                      <SelectItem key={f.id} value={String(f.id)}>{f.razao_social}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Prioridade</Label>
                <Select name="prioridade" defaultValue="Normal">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["Baixa", "Normal", "Alta", "Urgente"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Data de Entrega</Label>
                <Input type="date" name="data_entrega" />
              </div>
              <div>
                <Label>Observações</Label>
                <Textarea name="observacoes" rows={3} />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setNovaOccOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={criarMutation.isPending}>Criar OCC</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input className="pl-9" placeholder="Buscar por número ou fornecedor..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os status</SelectItem>
            {["Rascunho", "Enviada", "Em Negociação", "Respondida", "Aprovada", "Comprada", "Em Produção", "Em Rota", "Recebida", "Finalizada"].map(s => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Número</TableHead>
                <TableHead>Fornecedor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Prioridade</TableHead>
                <TableHead>Entrega</TableHead>
                <TableHead>Valor Total</TableHead>
                <TableHead>Criado em</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-gray-500">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-gray-500">Nenhuma OCC encontrada</TableCell></TableRow>
              ) : filtered.map((o: any) => (
                <TableRow key={o.id} className={o.atrasada ? "bg-red-50" : ""}>
                  <TableCell className="font-mono font-medium">
                    <Link to={`/app/occs/${o.id}`} className="text-blue-600 hover:underline">{o.numero}</Link>
                    {o.atrasada && <span className="ml-2 text-xs text-red-600 font-semibold">ATRASADA</span>}
                  </TableCell>
                  <TableCell>{o.fornecedor_nome ?? "—"}</TableCell>
                  <TableCell><span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_BADGE_CLASS[o.status] ?? ""}`}>{o.status}</span></TableCell>
                  <TableCell><span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${PRIORIDADE_CLASS[o.prioridade] ?? ""}`}>{o.prioridade}</span></TableCell>
                  <TableCell>{formatDate(o.data_entrega)}</TableCell>
                  <TableCell>{o.total_valor > 0 ? formatCurrency(o.total_valor) : "—"}</TableCell>
                  <TableCell>{formatDate(o.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Link to={`/app/occs/${o.id}`}>
                        <Button variant="ghost" size="icon" title="Ver detalhes"><Eye className="h-4 w-4" /></Button>
                      </Link>
                      <Button variant="ghost" size="icon" title="Excluir" onClick={() => { if (confirm("Excluir esta OCC?")) deletarMutation.mutate(o.id); }}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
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
