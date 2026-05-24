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
import { Plus, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const STATUS_CLASS: Record<string, string> = {
  Pendente: "bg-yellow-950 text-yellow-300 border-yellow-800",
  "Em Análise": "bg-blue-950 text-blue-300 border-blue-800",
  Aprovado: "bg-green-950 text-green-300 border-green-800",
  "Em Compra": "bg-teal-950 text-teal-300 border-teal-800",
  Recebido: "bg-emerald-950 text-emerald-300 border-emerald-800",
  Cancelado: "bg-red-950 text-red-300 border-red-800",
};

const PRIORIDADE_CLASS: Record<string, string> = {
  Baixa: "bg-gray-800 text-gray-400 border-gray-700",
  Normal: "bg-blue-950 text-blue-300 border-blue-800",
  Alta: "bg-orange-950 text-orange-300 border-orange-800",
  Urgente: "bg-red-950 text-red-300 border-red-800",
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
          <h1 className="text-2xl font-bold text-gray-100">Pedidos de Fábrica</h1>
          <p className="text-sm text-gray-500 mt-1">{pedidos.length} pedidos registrados</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-400 text-white"><Plus className="h-4 w-4 mr-2" />Novo Pedido</Button>
          </DialogTrigger>
          <DialogContent className="bg-gray-900 border-gray-700">
            <DialogHeader><DialogTitle className="text-gray-100">Novo Pedido de Fábrica</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><Label className="text-gray-300">Setor Solicitante *</Label><Input name="setor_solicitante" required placeholder="Ex: Produção, Manutenção" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div>
                <Label className="text-gray-300">Prioridade</Label>
                <Select name="prioridade" defaultValue="Normal">
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">{["Baixa", "Normal", "Alta", "Urgente"].map(p => <SelectItem key={p} value={p} className="text-gray-200">{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-gray-300">Data Necessária</Label><Input name="data_necessaria" type="date" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div><Label className="text-gray-300">Observações</Label><Textarea name="observacoes" rows={3} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
                <Button type="button" variant="outline" onClick={() => setOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
                <Button type="submit" disabled={criarMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Criar Pedido</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          <Input className="pl-9 bg-gray-900 border-gray-700 text-gray-100 placeholder:text-gray-600" placeholder="Buscar por número, setor ou solicitante..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44 bg-gray-900 border-gray-700 text-gray-300"><SelectValue /></SelectTrigger>
          <SelectContent className="bg-gray-800 border-gray-700">
            <SelectItem value="todos" className="text-gray-200">Todos os status</SelectItem>
            {Object.keys(STATUS_CLASS).map(s => <SelectItem key={s} value={s} className="text-gray-200">{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card className="border-gray-800 bg-gray-900">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-800">
                <TableHead className="text-gray-400">Número</TableHead>
                <TableHead className="text-gray-400">Setor Solicitante</TableHead>
                <TableHead className="text-gray-400">Solicitante</TableHead>
                <TableHead className="text-gray-400">Status</TableHead>
                <TableHead className="text-gray-400">Prioridade</TableHead>
                <TableHead className="text-gray-400">Data Necessária</TableHead>
                <TableHead className="text-gray-400">Criado em</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12 text-gray-600">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12 text-gray-600">Nenhum pedido encontrado</TableCell></TableRow>
              ) : filtered.map((p: any) => (
                <TableRow key={p.id} className="border-gray-800 hover:bg-gray-800/30">
                  <TableCell className="font-mono font-semibold text-orange-400 text-sm">{p.numero}</TableCell>
                  <TableCell className="font-medium text-gray-200">{p.setor_solicitante}</TableCell>
                  <TableCell className="text-gray-400">{p.solicitante_nome ?? "—"}</TableCell>
                  <TableCell>
                    <Select value={p.status} onValueChange={(v) => atualizarStatusMutation.mutate({ id: p.id, status: v })}>
                      <SelectTrigger className="h-7 w-36 text-xs bg-gray-800 border-gray-700 text-gray-300">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-700">
                        {Object.keys(STATUS_CLASS).map(s => <SelectItem key={s} value={s} className="text-gray-200">{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell><span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${PRIORIDADE_CLASS[p.prioridade] ?? ""}`}>{p.prioridade}</span></TableCell>
                  <TableCell className="text-gray-500 text-sm">{formatDate(p.data_necessaria)}</TableCell>
                  <TableCell className="text-gray-500 text-sm">{formatDate(p.created_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
