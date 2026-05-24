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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, PackageOpen, ArrowDown, ArrowUp, ArrowLeftRight, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Almoxarifado() {
  const [movOpen, setMovOpen] = useState(false);
  const [setorOpen, setSetorOpen] = useState(false);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: resumo } = useQuery({
    queryKey: ["estoque-resumo"],
    queryFn: async () => (await api.get("/almoxarifado/estoque-resumo")).data as any,
  });

  const { data: setores = [] } = useQuery<any[]>({
    queryKey: ["setores"],
    queryFn: async () => (await api.get("/almoxarifado/setores")).data,
  });

  const { data: materiais = [] } = useQuery<any[]>({
    queryKey: ["materiais"],
    queryFn: async () => (await api.get("/materiais")).data,
  });

  const { data: movimentacoes = [] } = useQuery<any[]>({
    queryKey: ["movimentacoes"],
    queryFn: async () => (await api.get("/movimentacao")).data,
  });

  const movMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post("/movimentacao", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["movimentacoes"] });
      qc.invalidateQueries({ queryKey: ["materiais"] });
      qc.invalidateQueries({ queryKey: ["estoque-resumo"] });
      setMovOpen(false);
      toast({ title: "Movimentação registrada" });
    },
    onError: () => toast({ title: "Erro ao registrar movimentação", variant: "destructive" }),
  });

  const setorMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post("/almoxarifado/setores", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["setores"] });
      qc.invalidateQueries({ queryKey: ["estoque-resumo"] });
      setSetorOpen(false);
      toast({ title: "Setor criado" });
    },
    onError: () => toast({ title: "Erro ao criar setor", variant: "destructive" }),
  });

  function handleMovSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    movMutation.mutate({
      tipo: fd.get("tipo"),
      material_id: parseInt(fd.get("material_id") as string),
      quantidade: parseFloat(fd.get("quantidade") as string),
      unidade: fd.get("unidade"),
      setor_destino_id: fd.get("setor_destino_id") ? parseInt(fd.get("setor_destino_id") as string) : undefined,
      justificativa: fd.get("justificativa") || undefined,
    });
  }

  function handleSetorSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setorMutation.mutate({ codigo: fd.get("codigo"), nome: fd.get("nome"), responsavel: fd.get("responsavel") || undefined, localizacao: fd.get("localizacao") || undefined });
  }

  const criticos = materiais.filter((m: any) => m.estoque_critico);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Almoxarifado</h1>
          <p className="text-sm text-gray-500 mt-1">Gestão de estoque por setores</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={setorOpen} onOpenChange={setSetorOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-800"><Plus className="h-4 w-4 mr-2" />Novo Setor</Button>
            </DialogTrigger>
            <DialogContent className="bg-gray-900 border-gray-700">
              <DialogHeader><DialogTitle className="text-gray-100">Novo Setor</DialogTitle></DialogHeader>
              <form onSubmit={handleSetorSubmit} className="space-y-4">
                <div><Label className="text-gray-300">Código *</Label><Input name="codigo" required placeholder="Ex: ALM-01" className="bg-gray-800 border-gray-700 text-gray-100 font-mono" /></div>
                <div><Label className="text-gray-300">Nome *</Label><Input name="nome" required placeholder="Nome do setor" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                <div><Label className="text-gray-300">Responsável</Label><Input name="responsavel" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                <div><Label className="text-gray-300">Localização</Label><Input name="localizacao" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
                  <Button type="button" variant="outline" onClick={() => setSetorOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
                  <Button type="submit" className="bg-orange-500 hover:bg-orange-400 text-white">Criar</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          <Dialog open={movOpen} onOpenChange={setMovOpen}>
            <DialogTrigger asChild>
              <Button className="bg-orange-500 hover:bg-orange-400 text-white"><ArrowLeftRight className="h-4 w-4 mr-2" />Registrar Movimentação</Button>
            </DialogTrigger>
            <DialogContent className="bg-gray-900 border-gray-700">
              <DialogHeader><DialogTitle className="text-gray-100">Registrar Movimentação</DialogTitle></DialogHeader>
              <form onSubmit={handleMovSubmit} className="space-y-4">
                <div>
                  <Label className="text-gray-300">Tipo *</Label>
                  <Select name="tipo" required defaultValue="Entrada">
                    <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">
                      {["Entrada", "Saída", "Consumo", "Transferência", "Ajuste", "Devolução"].map(t => <SelectItem key={t} value={t} className="text-gray-200">{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-gray-300">Material *</Label>
                  <Select name="material_id" required>
                    <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Selecione o material" /></SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">
                      {(materiais as any[]).map((m: any) => <SelectItem key={m.id} value={String(m.id)} className="text-gray-200"><span className="font-mono text-orange-400 mr-1">{m.codv2}</span> — {m.nome}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-gray-300">Quantidade *</Label><Input name="quantidade" type="number" step="0.01" min="0.01" required className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                  <div>
                    <Label className="text-gray-300">Unidade *</Label>
                    <Select name="unidade" required defaultValue="un">
                      <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-700">{["un", "kg", "g", "L", "mL", "m", "m²", "cx", "pc", "par"].map(u => <SelectItem key={u} value={u} className="text-gray-200">{u}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label className="text-gray-300">Setor Destino</Label>
                  <Select name="setor_destino_id">
                    <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Selecione o setor (opcional)" /></SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">{(setores as any[]).map((s: any) => <SelectItem key={s.id} value={String(s.id)} className="text-gray-200">{s.codigo} — {s.nome}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label className="text-gray-300">Justificativa</Label><Input name="justificativa" placeholder="Motivo da movimentação" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
                  <Button type="button" variant="outline" onClick={() => setMovOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
                  <Button type="submit" disabled={movMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Registrar</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-gray-800 bg-gray-900"><CardContent className="pt-4"><p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Total de Itens</p><p className="text-2xl font-bold text-gray-100">{resumo?.total_itens ?? 0}</p></CardContent></Card>
        <Card className="border-gray-800 bg-gray-900"><CardContent className="pt-4"><p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Setores Ativos</p><p className="text-2xl font-bold text-gray-100">{resumo?.total_setores ?? 0}</p></CardContent></Card>
        <Card className={`bg-gray-900 ${criticos.length > 0 ? "border-red-800/60" : "border-gray-800"}`}><CardContent className="pt-4"><p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Em Alerta</p><p className={`text-2xl font-bold ${criticos.length > 0 ? "text-red-400" : "text-gray-100"}`}>{resumo?.materiais_criticos ?? 0}</p></CardContent></Card>
        <Card className="border-gray-800 bg-gray-900"><CardContent className="pt-4"><p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Movimentações</p><p className="text-2xl font-bold text-gray-100">{movimentacoes.length}</p></CardContent></Card>
      </div>

      <Tabs defaultValue="setores">
        <TabsList className="bg-gray-900 border border-gray-800">
          <TabsTrigger value="setores" className="data-[state=active]:bg-gray-800">Setores</TabsTrigger>
          <TabsTrigger value="criticos" className="data-[state=active]:bg-gray-800">
            Estoque Crítico {criticos.length > 0 && <span className="ml-1 bg-red-500 text-white rounded-full text-xs w-5 h-5 flex items-center justify-center">{criticos.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="movimentacoes" className="data-[state=active]:bg-gray-800">Movimentações Recentes</TabsTrigger>
        </TabsList>

        <TabsContent value="setores">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            {(setores as any[]).map((s: any) => (
              <Card key={s.id} className="border-gray-800 bg-gray-900 hover:border-gray-700 transition-colors">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <PackageOpen className="h-5 w-5 text-orange-400" />
                    <span className="font-mono text-orange-400">{s.codigo}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-medium text-gray-200">{s.nome}</p>
                  {s.responsavel && <p className="text-sm text-gray-500">Resp: {s.responsavel}</p>}
                  {s.localizacao && <p className="text-sm text-gray-500">Local: {s.localizacao}</p>}
                  <div className="mt-3 pt-3 border-t border-gray-800 flex justify-between text-sm">
                    <span className="text-gray-500">{s.total_itens ?? 0} itens</span>
                    <span className={s.ativo ? "text-green-400" : "text-gray-600"}>{s.ativo ? "Ativo" : "Inativo"}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="criticos">
          <Card className="mt-4 border-gray-800 bg-gray-900">
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow className="border-gray-800">
                  <TableHead className="text-gray-400">CODv2</TableHead><TableHead className="text-gray-400">Nome</TableHead>
                  <TableHead className="text-gray-400">Estoque Atual</TableHead><TableHead className="text-gray-400">Estoque Mín.</TableHead><TableHead className="text-gray-400">Unidade</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {criticos.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-gray-600">Nenhum material em estoque crítico</TableCell></TableRow>
                  ) : criticos.map((m: any) => (
                    <TableRow key={m.id} className="border-gray-800 border-l-2 border-l-red-700 hover:bg-gray-800/30">
                      <TableCell className="font-mono font-semibold text-orange-400 text-sm">{m.codv2}</TableCell>
                      <TableCell className="flex items-center gap-1.5 text-gray-200"><AlertTriangle className="h-4 w-4 text-red-400" />{m.nome}</TableCell>
                      <TableCell className="text-red-400 font-bold tabular-nums">{m.estoque_atual}</TableCell>
                      <TableCell className="text-gray-500 tabular-nums">{m.estoque_minimo}</TableCell>
                      <TableCell className="text-gray-400">{m.unidade}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="movimentacoes">
          <Card className="mt-4 border-gray-800 bg-gray-900">
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow className="border-gray-800">
                  <TableHead className="text-gray-400">Data</TableHead><TableHead className="text-gray-400">Tipo</TableHead><TableHead className="text-gray-400">Material</TableHead>
                  <TableHead className="text-gray-400">Quantidade</TableHead><TableHead className="text-gray-400">Usuário</TableHead><TableHead className="text-gray-400">Justificativa</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {movimentacoes.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-gray-600">Nenhuma movimentação registrada</TableCell></TableRow>
                  ) : movimentacoes.slice(0, 50).map((m: any) => (
                    <TableRow key={m.id} className="border-gray-800 hover:bg-gray-800/30">
                      <TableCell className="text-sm text-gray-500">{formatDate(m.created_at)}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded font-medium border ${m.tipo === "Entrada" ? "bg-green-950 text-green-300 border-green-800" : m.tipo === "Saída" || m.tipo === "Consumo" ? "bg-red-950 text-red-300 border-red-800" : "bg-blue-950 text-blue-300 border-blue-800"}`}>
                          {m.tipo === "Entrada" ? <ArrowDown className="h-3 w-3" /> : m.tipo === "Saída" ? <ArrowUp className="h-3 w-3" /> : <ArrowLeftRight className="h-3 w-3" />}
                          {m.tipo}
                        </span>
                      </TableCell>
                      <TableCell><span className="font-mono text-xs text-orange-400">{m.codv2}</span><span className="text-gray-300 ml-2">{m.material_nome}</span></TableCell>
                      <TableCell className="text-gray-300 tabular-nums">{m.quantidade} {m.unidade}</TableCell>
                      <TableCell className="text-sm text-gray-500">{m.usuario_nome ?? "—"}</TableCell>
                      <TableCell className="text-sm text-gray-600">{m.justificativa ?? "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
