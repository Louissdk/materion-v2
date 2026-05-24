import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, formatDate } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Trash2, Play, Pause, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const FREQUENCIAS = ["Diário", "Semanal", "Quinzenal", "Mensal", "Trimestral", "Semestral", "Anual"];

export default function ConsumoProgramado() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: consumos = [], isLoading } = useQuery<any[]>({
    queryKey: ["consumos-programados"],
    queryFn: async () => (await api.get("/consumo-programado")).data,
  });

  const { data: materiais = [] } = useQuery<any[]>({
    queryKey: ["materiais"],
    queryFn: async () => (await api.get("/materiais")).data,
  });

  const { data: setores = [] } = useQuery<any[]>({
    queryKey: ["setores"],
    queryFn: async () => (await api.get("/almoxarifado/setores")).data,
  });

  const criarMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post("/consumo-programado", payload)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["consumos-programados"] }); setOpen(false); toast({ title: "Consumo programado criado" }); },
    onError: (e: any) => toast({ title: e?.response?.data?.error ?? "Erro ao criar consumo", variant: "destructive" }),
  });

  const toggleAtivo = useMutation({
    mutationFn: async ({ id, ativo }: { id: number; ativo: boolean }) =>
      (await api.patch(`/consumo-programado/${id}`, { ativo })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["consumos-programados"] }),
  });

  const deletarMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/consumo-programado/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["consumos-programados"] }); toast({ title: "Consumo programado removido" }); },
  });

  const filtered = consumos.filter((c: any) =>
    c.material_nome?.toLowerCase().includes(search.toLowerCase()) ||
    c.setor_nome?.toLowerCase().includes(search.toLowerCase())
  );

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    criarMutation.mutate({
      material_id: parseInt(fd.get("material_id") as string),
      setor_id: fd.get("setor_id") ? parseInt(fd.get("setor_id") as string) : undefined,
      quantidade: parseFloat(fd.get("quantidade") as string),
      frequencia: fd.get("frequencia"),
      descricao: fd.get("descricao") || undefined,
      data_inicio: fd.get("data_inicio") || undefined,
    });
  }

  const ativos = consumos.filter((c: any) => c.ativo).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Consumo Programado</h1>
          <p className="text-sm text-gray-500 mt-1">{ativos} consumos ativos de {consumos.length} cadastrados</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-400 text-white"><Plus className="h-4 w-4 mr-2" />Novo Consumo</Button>
          </DialogTrigger>
          <DialogContent className="bg-gray-900 border-gray-700">
            <DialogHeader><DialogTitle className="text-gray-100">Novo Consumo Programado</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="text-gray-300">Material *</Label>
                <Select name="material_id" required>
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Selecione o material" /></SelectTrigger>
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
                <Label className="text-gray-300">Setor</Label>
                <Select name="setor_id">
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Selecione o setor (opcional)" /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    {(setores as any[]).map((s: any) => <SelectItem key={s.id} value={String(s.id)} className="text-gray-200">{s.codigo} — {s.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-gray-300">Quantidade *</Label><Input name="quantidade" type="number" step="0.001" min="0.001" required className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                <div>
                  <Label className="text-gray-300">Frequência *</Label>
                  <Select name="frequencia" defaultValue="Mensal">
                    <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">
                      {FREQUENCIAS.map(f => <SelectItem key={f} value={f} className="text-gray-200">{f}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label className="text-gray-300">Data de Início</Label><Input name="data_inicio" type="date" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div><Label className="text-gray-300">Descrição</Label><Input name="descricao" placeholder="Observação sobre o consumo" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
                <Button type="button" variant="outline" onClick={() => setOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
                <Button type="submit" disabled={criarMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Criar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
        <Input className="pl-9 bg-gray-900 border-gray-700 text-gray-100 placeholder:text-gray-600" placeholder="Buscar por material ou setor..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <Card className="border-gray-800 bg-gray-900">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-800">
                <TableHead className="text-gray-400">Material</TableHead>
                <TableHead className="text-gray-400">Setor</TableHead>
                <TableHead className="text-gray-400">Quantidade</TableHead>
                <TableHead className="text-gray-400">Frequência</TableHead>
                <TableHead className="text-gray-400">Próx. Execução</TableHead>
                <TableHead className="text-gray-400">Última Execução</TableHead>
                <TableHead className="text-gray-400">Status</TableHead>
                <TableHead className="text-right text-gray-400">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-gray-600">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-gray-600">Nenhum consumo programado cadastrado</TableCell></TableRow>
              ) : filtered.map((c: any) => (
                <TableRow key={c.id} className={`border-gray-800 hover:bg-gray-800/30 ${!c.ativo ? "opacity-60" : ""}`}>
                  <TableCell>
                    <span className="font-mono text-xs text-orange-400 mr-1">{c.codv2}</span>
                    <span className="font-medium text-gray-200">{c.material_nome}</span>
                  </TableCell>
                  <TableCell className="text-gray-400">{c.setor_nome ?? "—"}</TableCell>
                  <TableCell className="text-gray-300 tabular-nums">{c.quantidade} {c.unidade}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1 text-xs bg-gray-800 text-gray-400 border border-gray-700 px-2 py-0.5 rounded">
                      <Calendar className="h-3 w-3" />{c.frequencia}
                    </span>
                  </TableCell>
                  <TableCell className="text-gray-400 text-sm">{c.proxima_execucao ? formatDate(c.proxima_execucao) : "—"}</TableCell>
                  <TableCell className="text-gray-500 text-sm">{c.ultima_execucao ? formatDate(c.ultima_execucao) : "Nunca"}</TableCell>
                  <TableCell>
                    {c.ativo
                      ? <span className="flex items-center gap-1 text-green-400 text-sm"><Play className="h-3 w-3" />Ativo</span>
                      : <span className="flex items-center gap-1 text-gray-500 text-sm"><Pause className="h-3 w-3" />Pausado</span>}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className={`h-8 w-8 hover:bg-gray-800 ${c.ativo ? "text-gray-500 hover:text-amber-400" : "text-gray-500 hover:text-green-400"}`}
                        onClick={() => toggleAtivo.mutate({ id: c.id, ativo: !c.ativo })}
                        title={c.ativo ? "Pausar" : "Ativar"}>
                        {c.ativo ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-600 hover:text-red-400 hover:bg-gray-800"
                        onClick={() => { if (confirm("Remover este consumo programado?")) deletarMutation.mutate(c.id); }}>
                        <Trash2 className="h-4 w-4" />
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
