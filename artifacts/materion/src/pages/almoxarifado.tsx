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
          <h1 className="text-2xl font-bold text-gray-900">Almoxarifado</h1>
          <p className="text-sm text-gray-500 mt-1">Gestão de estoque e movimentações</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={setorOpen} onOpenChange={setSetorOpen}>
            <DialogTrigger asChild><Button variant="outline"><Plus className="h-4 w-4 mr-2" />Novo Setor</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Novo Setor</DialogTitle></DialogHeader>
              <form onSubmit={handleSetorSubmit} className="space-y-4">
                <div><Label>Código *</Label><Input name="codigo" required placeholder="Ex: ALM-01" /></div>
                <div><Label>Nome *</Label><Input name="nome" required placeholder="Nome do setor" /></div>
                <div><Label>Responsável</Label><Input name="responsavel" /></div>
                <div><Label>Localização</Label><Input name="localizacao" /></div>
                <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setSetorOpen(false)}>Cancelar</Button><Button type="submit">Criar</Button></div>
              </form>
            </DialogContent>
          </Dialog>
          <Dialog open={movOpen} onOpenChange={setMovOpen}>
            <DialogTrigger asChild><Button><ArrowLeftRight className="h-4 w-4 mr-2" />Registrar Movimentação</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Registrar Movimentação</DialogTitle></DialogHeader>
              <form onSubmit={handleMovSubmit} className="space-y-4">
                <div>
                  <Label>Tipo *</Label>
                  <Select name="tipo" required defaultValue="Entrada">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["Entrada", "Saída", "Consumo", "Transferência", "Ajuste", "Devolução"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Material *</Label>
                  <Select name="material_id" required>
                    <SelectTrigger><SelectValue placeholder="Selecione o material" /></SelectTrigger>
                    <SelectContent>
                      {materiais.map((m: any) => <SelectItem key={m.id} value={String(m.id)}>{m.codv2} — {m.nome}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Quantidade *</Label><Input name="quantidade" type="number" step="0.01" min="0.01" required /></div>
                  <div>
                    <Label>Unidade *</Label>
                    <Select name="unidade" required defaultValue="un">
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{["un", "kg", "g", "L", "mL", "m", "m²", "cx", "pc", "par"].map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Setor Destino</Label>
                  <Select name="setor_destino_id">
                    <SelectTrigger><SelectValue placeholder="Selecione o setor (opcional)" /></SelectTrigger>
                    <SelectContent>{setores.map((s: any) => <SelectItem key={s.id} value={String(s.id)}>{s.codigo} — {s.nome}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Justificativa</Label><Input name="justificativa" placeholder="Motivo da movimentação" /></div>
                <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setMovOpen(false)}>Cancelar</Button><Button type="submit" disabled={movMutation.isPending}>Registrar</Button></div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-4"><p className="text-sm text-gray-500">Total de Itens</p><p className="text-2xl font-bold">{resumo?.total_itens ?? 0}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><p className="text-sm text-gray-500">Setores Ativos</p><p className="text-2xl font-bold">{resumo?.total_setores ?? 0}</p></CardContent></Card>
        <Card className={criticos.length > 0 ? "border-red-200" : ""}><CardContent className="pt-4"><p className="text-sm text-gray-500">Em Alerta</p><p className={`text-2xl font-bold ${criticos.length > 0 ? "text-red-600" : ""}`}>{resumo?.materiais_criticos ?? 0}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><p className="text-sm text-gray-500">Valor Total (est.)</p><p className="text-2xl font-bold">R$ —</p></CardContent></Card>
      </div>

      <Tabs defaultValue="setores">
        <TabsList>
          <TabsTrigger value="setores">Setores</TabsTrigger>
          <TabsTrigger value="criticos">Estoque Crítico {criticos.length > 0 && <span className="ml-1 bg-red-500 text-white rounded-full text-xs w-5 h-5 flex items-center justify-center">{criticos.length}</span>}</TabsTrigger>
          <TabsTrigger value="movimentacoes">Movimentações</TabsTrigger>
        </TabsList>

        <TabsContent value="setores">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            {setores.map((s: any) => (
              <Card key={s.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <PackageOpen className="h-5 w-5 text-blue-500" />
                    <span>{s.codigo}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-medium">{s.nome}</p>
                  {s.responsavel && <p className="text-sm text-gray-500">Resp: {s.responsavel}</p>}
                  {s.localizacao && <p className="text-sm text-gray-500">Local: {s.localizacao}</p>}
                  <div className="mt-3 pt-3 border-t flex justify-between text-sm">
                    <span className="text-gray-500">{s.total_itens ?? 0} itens</span>
                    <span className={s.ativo ? "text-green-600" : "text-gray-400"}>{s.ativo ? "Ativo" : "Inativo"}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="criticos">
          <Card className="mt-4">
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>CODv2</TableHead><TableHead>Nome</TableHead><TableHead>Setor</TableHead>
                  <TableHead>Estoque Atual</TableHead><TableHead>Estoque Mín.</TableHead><TableHead>Unidade</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {criticos.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-gray-500">Nenhum material em estoque crítico</TableCell></TableRow>
                  ) : criticos.map((m: any) => (
                    <TableRow key={m.id} className="bg-red-50">
                      <TableCell className="font-mono font-semibold text-blue-700">{m.codv2}</TableCell>
                      <TableCell className="flex items-center gap-1"><AlertTriangle className="h-4 w-4 text-red-500" />{m.nome}</TableCell>
                      <TableCell>{m.setor_nome ?? "—"}</TableCell>
                      <TableCell className="text-red-600 font-bold">{m.estoque_atual}</TableCell>
                      <TableCell>{m.estoque_minimo}</TableCell>
                      <TableCell>{m.unidade}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="movimentacoes">
          <Card className="mt-4">
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Data</TableHead><TableHead>Tipo</TableHead><TableHead>Material</TableHead>
                  <TableHead>Quantidade</TableHead><TableHead>Usuário</TableHead><TableHead>Justificativa</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {movimentacoes.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-gray-500">Nenhuma movimentação registrada</TableCell></TableRow>
                  ) : movimentacoes.slice(0, 50).map((m: any) => (
                    <TableRow key={m.id}>
                      <TableCell className="text-sm">{formatDate(m.created_at)}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded font-medium ${m.tipo === "Entrada" ? "bg-green-100 text-green-700" : m.tipo === "Saída" || m.tipo === "Consumo" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}`}>
                          {m.tipo === "Entrada" ? <ArrowDown className="h-3 w-3" /> : m.tipo === "Saída" ? <ArrowUp className="h-3 w-3" /> : <ArrowLeftRight className="h-3 w-3" />}
                          {m.tipo}
                        </span>
                      </TableCell>
                      <TableCell><span className="font-mono text-xs text-blue-600">{m.codv2}</span> {m.material_nome}</TableCell>
                      <TableCell>{m.quantidade} {m.unidade}</TableCell>
                      <TableCell className="text-sm">{m.usuario_nome ?? "—"}</TableCell>
                      <TableCell className="text-sm text-gray-500">{m.justificativa ?? "—"}</TableCell>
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
