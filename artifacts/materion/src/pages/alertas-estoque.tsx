import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, formatDate } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Bell, BellOff, Trash2, AlertTriangle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const NIVEL_CLASS: Record<string, string> = {
  info: "bg-blue-950 text-blue-300 border-blue-800",
  warning: "bg-yellow-950 text-yellow-300 border-yellow-800",
  critical: "bg-red-950 text-red-300 border-red-800",
};

const NIVEL_ICON: Record<string, React.ReactNode> = {
  info: <AlertCircle className="h-4 w-4 text-blue-400" />,
  warning: <AlertTriangle className="h-4 w-4 text-yellow-400" />,
  critical: <AlertTriangle className="h-4 w-4 text-red-400" />,
};

export default function AlertasEstoque() {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: alertas = [], isLoading } = useQuery<any[]>({
    queryKey: ["alertas-estoque"],
    queryFn: async () => (await api.get("/alertas-estoque")).data,
    refetchInterval: 30000,
  });

  const { data: materiais = [] } = useQuery<any[]>({
    queryKey: ["materiais"],
    queryFn: async () => (await api.get("/materiais")).data,
  });

  const criarMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post("/alertas-estoque", payload)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["alertas-estoque"] }); setOpen(false); toast({ title: "Alerta configurado" }); },
    onError: (e: any) => toast({ title: e?.response?.data?.error ?? "Erro ao criar alerta", variant: "destructive" }),
  });

  const resolverMutation = useMutation({
    mutationFn: async (id: number) => (await api.patch(`/alertas-estoque/${id}/resolver`)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["alertas-estoque"] }); toast({ title: "Alerta resolvido" }); },
  });

  const deletarMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/alertas-estoque/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["alertas-estoque"] }); toast({ title: "Alerta removido" }); },
  });

  const ativos = alertas.filter((a: any) => !a.resolvido);
  const resolvidos = alertas.filter((a: any) => a.resolvido);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    criarMutation.mutate({
      material_id: fd.get("material_id") ? parseInt(fd.get("material_id") as string) : undefined,
      nivel: fd.get("nivel"),
      mensagem: fd.get("mensagem"),
      limiar_estoque: fd.get("limiar_estoque") ? parseFloat(fd.get("limiar_estoque") as string) : undefined,
    });
  }

  const AlertRow = ({ a }: { a: any }) => (
    <TableRow className={`border-gray-800 hover:bg-gray-800/30 ${a.resolvido ? "opacity-60" : a.nivel === "critical" ? "border-l-2 border-l-red-700" : ""}`}>
      <TableCell>
        <div className="flex items-center gap-2">
          {NIVEL_ICON[a.nivel] ?? <Bell className="h-4 w-4 text-gray-500" />}
          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${NIVEL_CLASS[a.nivel] ?? ""}`}>
            {a.nivel === "critical" ? "Crítico" : a.nivel === "warning" ? "Atenção" : "Info"}
          </span>
        </div>
      </TableCell>
      <TableCell className="text-gray-300">{a.mensagem}</TableCell>
      <TableCell>
        {a.material_nome ? (
          <span><span className="font-mono text-xs text-orange-400">{a.codv2}</span><span className="text-gray-300 ml-1 text-sm">{a.material_nome}</span></span>
        ) : "—"}
      </TableCell>
      <TableCell className="text-gray-500 text-sm">{formatDate(a.created_at)}</TableCell>
      <TableCell>
        {a.resolvido
          ? <span className="text-gray-500 text-sm">Resolvido em {formatDate(a.resolvido_em)}</span>
          : <span className="flex items-center gap-1 text-amber-400 text-sm">Pendente</span>}
      </TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-1">
          {!a.resolvido && (
            <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-green-400 hover:bg-gray-800" title="Marcar como resolvido" onClick={() => resolverMutation.mutate(a.id)}>
              <BellOff className="h-4 w-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-600 hover:text-red-400 hover:bg-gray-800" onClick={() => { if (confirm("Remover este alerta?")) deletarMutation.mutate(a.id); }}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Alertas de Estoque</h1>
          <p className="text-sm text-gray-500 mt-1">
            {ativos.length > 0 ? <span className="text-red-400 font-medium">{ativos.length} alertas ativos</span> : "Sem alertas ativos"} · {resolvidos.length} resolvidos
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-400 text-white"><Plus className="h-4 w-4 mr-2" />Novo Alerta</Button>
          </DialogTrigger>
          <DialogContent className="bg-gray-900 border-gray-700">
            <DialogHeader><DialogTitle className="text-gray-100">Configurar Alerta de Estoque</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="text-gray-300">Material (opcional)</Label>
                <Select name="material_id">
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Alerta global ou selecione material" /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    {(materiais as any[]).map((m: any) => (
                      <SelectItem key={m.id} value={String(m.id)} className="text-gray-200">
                        <span className="font-mono text-orange-400 mr-2">{m.codv2}</span>{m.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-gray-300">Nível *</Label>
                <Select name="nivel" defaultValue="warning">
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    <SelectItem value="info" className="text-gray-200">Info</SelectItem>
                    <SelectItem value="warning" className="text-gray-200">Atenção</SelectItem>
                    <SelectItem value="critical" className="text-gray-200">Crítico</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label className="text-gray-300">Mensagem *</Label><Input name="mensagem" required placeholder="Descreva o alerta..." className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div><Label className="text-gray-300">Limiar de Estoque</Label><Input name="limiar_estoque" type="number" step="0.001" min="0" placeholder="Quantidade mínima para disparar" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
                <Button type="button" variant="outline" onClick={() => setOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
                <Button type="submit" disabled={criarMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Criar Alerta</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {ativos.length > 0 && (
        <div>
          <p className="text-xs text-red-400 font-semibold uppercase tracking-widest mb-2">Alertas Ativos</p>
          <Card className="border-red-800/30 bg-gray-900">
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow className="border-gray-800">
                  <TableHead className="text-gray-400">Nível</TableHead><TableHead className="text-gray-400">Mensagem</TableHead><TableHead className="text-gray-400">Material</TableHead>
                  <TableHead className="text-gray-400">Criado</TableHead><TableHead className="text-gray-400">Status</TableHead><TableHead className="text-right text-gray-400">Ações</TableHead>
                </TableRow></TableHeader>
                <TableBody>{ativos.map(a => <AlertRow key={a.id} a={a} />)}</TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="border-gray-800 bg-gray-900">
        {ativos.length > 0 && <div className="px-4 pt-3 pb-1"><p className="text-xs text-gray-500 font-semibold uppercase tracking-widest">Histórico</p></div>}
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow className="border-gray-800">
              <TableHead className="text-gray-400">Nível</TableHead><TableHead className="text-gray-400">Mensagem</TableHead><TableHead className="text-gray-400">Material</TableHead>
              <TableHead className="text-gray-400">Criado</TableHead><TableHead className="text-gray-400">Status</TableHead><TableHead className="text-right text-gray-400">Ações</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-12 text-gray-600">Carregando...</TableCell></TableRow>
              ) : alertas.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-12 text-gray-600">Nenhum alerta configurado</TableCell></TableRow>
              ) : resolvidos.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-gray-600 text-sm">Nenhum alerta resolvido ainda</TableCell></TableRow>
              ) : resolvidos.map(a => <AlertRow key={a.id} a={a} />)}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
