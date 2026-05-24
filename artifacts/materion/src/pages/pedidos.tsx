import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, formatDate } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Eye, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

const STATUS_CLASS: Record<string, string> = {
  Pendente: "bg-yellow-100 text-yellow-700",
  "Em Análise": "bg-blue-100 text-blue-700",
  Aprovado: "bg-green-100 text-green-700",
  "Em Compra": "bg-teal-100 text-teal-700",
  Recebido: "bg-emerald-100 text-emerald-700",
  Cancelado: "bg-red-100 text-red-700",
};

const PRIORIDADE_CLASS: Record<string, string> = {
  Baixa: "bg-gray-100 text-gray-600",
  Normal: "bg-blue-100 text-blue-700",
  Alta: "bg-orange-100 text-orange-700",
  Urgente: "bg-red-100 text-red-700",
};

export default function PedidosFabrica() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: pedidos = [], isLoading } = useQuery<any[]>({
    queryKey: ["pedidos-fabrica", statusFilter],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (statusFilter !== "todos") params["status"] = statusFilter;
      return (await api.get("/pedidos-fabrica", { params })).data;
    },
  });

  const criarMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post("/pedidos-fabrica", payload)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["pedidos-fabrica"] }); setOpen(false); toast({ title: "Pedido criado" }); },
    onError: () => toast({ title: "Erro ao criar pedido", variant: "destructive" }),
  });

  const atualizarStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => (await api.patch(`/pedidos-fabrica/${id}/status`, { status })).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["pedidos-fabrica"] }); toast({ title: "Status atualizado" }); },
  });

  const filtered = pedidos.filter((p: any) =>
    p.numero?.toLowerCase().includes(search.toLowerCase()) ||
    p.setor_solicitante?.toLowerCase().includes(search.toLowerCase()) ||
    p.solicitante_nome?.toLowerCase().includes(search.toLowerCase())
  );

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    criarMutation.mutate({
      setor_solicitante: fd.get("setor_solicitante"),
      prioridade: fd.get("prioridade"),
      data_necessaria: fd.get("data_necessaria") || undefined,
      observacoes: fd.get("observacoes") || undefined,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pedidos de Fábrica</h1>
          <p className="text-sm text-gray-500 mt-1">{pedidos.length} pedidos registrados</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" />Novo Pedido</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Novo Pedido de Fábrica</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><Label>Setor Solicitante *</Label><Input name="setor_solicitante" required placeholder="Ex: Produção, Manutenção" /></div>
              <div>
                <Label>Prioridade</Label>
                <Select name="prioridade" defaultValue="Normal">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Baixa", "Normal", "Alta", "Urgente"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Data Necessária</Label><Input name="data_necessaria" type="date" /></div>
              <div><Label>Observações</Label><Textarea name="observacoes" rows={3} /></div>
              <div className="flex justify-end gap-2 border-t pt-3">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={criarMutation.isPending}>Criar Pedido</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input className="pl-9" placeholder="Buscar por número, setor ou solicitante..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os status</SelectItem>
            {["Pendente", "Em Análise", "Aprovado", "Em Compra", "Recebido", "Cancelado"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Número</TableHead>
                <TableHead>Setor Solicitante</TableHead>
                <TableHead>Solicitante</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Prioridade</TableHead>
                <TableHead>Data Necessária</TableHead>
                <TableHead>Criado em</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-gray-500">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-gray-500">Nenhum pedido encontrado</TableCell></TableRow>
              ) : filtered.map((p: any) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono font-medium">{p.numero}</TableCell>
                  <TableCell className="font-medium">{p.setor_solicitante}</TableCell>
                  <TableCell>{p.solicitante_nome ?? "—"}</TableCell>
                  <TableCell>
                    <Select value={p.status} onValueChange={(v) => atualizarStatusMutation.mutate({ id: p.id, status: v })}>
                      <SelectTrigger className="h-7 w-36 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.keys(STATUS_CLASS).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell><span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${PRIORIDADE_CLASS[p.prioridade] ?? ""}`}>{p.prioridade}</span></TableCell>
                  <TableCell>{formatDate(p.data_necessaria)}</TableCell>
                  <TableCell>{formatDate(p.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon"><ChevronRight className="h-4 w-4" /></Button>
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
