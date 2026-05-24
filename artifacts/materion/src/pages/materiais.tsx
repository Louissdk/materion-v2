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
import { Plus, Search, Edit, Trash2, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Material {
  id: number; codv2: string; nome: string; descricao?: string; categoria: string;
  unidade: string; estoque_atual: number; estoque_minimo: number; setor_nome?: string;
  localizacao_setor?: string; ativo: boolean; estoque_critico: boolean; created_at: string;
}

const CATEGORIAS = ["Matéria-Prima", "Insumo", "EPI", "Ferramenta", "Elétrico", "Hidráulico", "Manutenção", "Outros"];
const UNIDADES = ["un", "kg", "g", "L", "mL", "m", "cm", "m²", "m³", "cx", "pc", "pç", "par", "rolo"];

export default function Materiais() {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("todos");
  const [criticoFilter, setCriticoFilter] = useState(false);
  const [open, setOpen] = useState(false);
  const [editItem, setEditItem] = useState<Material | null>(null);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: materiais = [], isLoading } = useQuery<Material[]>({
    queryKey: ["materiais"],
    queryFn: async () => (await api.get("/materiais")).data,
  });

  const { data: setores = [] } = useQuery<any[]>({
    queryKey: ["setores"],
    queryFn: async () => (await api.get("/almoxarifado/setores")).data,
  });

  const salvarMutation = useMutation({
    mutationFn: async (payload: any) => editItem
      ? (await api.patch(`/materiais/${editItem.id}`, payload)).data
      : (await api.post("/materiais", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["materiais"] });
      setOpen(false); setEditItem(null);
      toast({ title: editItem ? "Material atualizado" : "Material cadastrado" });
    },
    onError: () => toast({ title: "Erro ao salvar", variant: "destructive" }),
  });

  const deletarMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/materiais/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["materiais"] }); toast({ title: "Material desativado" }); },
  });

  let filtered = materiais;
  if (search) filtered = filtered.filter(m => m.nome.toLowerCase().includes(search.toLowerCase()) || m.codv2.toLowerCase().includes(search.toLowerCase()));
  if (catFilter !== "todos") filtered = filtered.filter(m => m.categoria === catFilter);
  if (criticoFilter) filtered = filtered.filter(m => m.estoque_critico);

  const criticos = materiais.filter(m => m.estoque_critico).length;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload: any = {};
    fd.forEach((v, k) => { if (v !== "") payload[k] = v; });
    if (payload.estoque_atual) payload.estoque_atual = payload.estoque_atual;
    if (payload.estoque_minimo) payload.estoque_minimo = payload.estoque_minimo;
    if (payload.setor_id) payload.setor_id = parseInt(payload.setor_id);
    salvarMutation.mutate(payload);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Materiais</h1>
          <p className="text-sm text-gray-500 mt-1">
            {materiais.length} materiais cadastrados
            {criticos > 0 && <span className="ml-2 text-red-400 font-semibold">• {criticos} em estoque crítico</span>}
          </p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditItem(null); }}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-400 text-white"><Plus className="h-4 w-4 mr-2" />Novo Material</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto bg-gray-900 border-gray-700">
            <DialogHeader><DialogTitle className="text-gray-100">{editItem ? "Editar Material" : "Novo Material"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><Label className="text-gray-300">CODv2 *</Label><Input name="codv2" required placeholder="Ex: EL-001" defaultValue={editItem?.codv2} className="bg-gray-800 border-gray-700 text-gray-100 font-mono" /></div>
              <div><Label className="text-gray-300">Nome *</Label><Input name="nome" required placeholder="Nome do material" defaultValue={editItem?.nome} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div><Label className="text-gray-300">Descrição</Label><Textarea name="descricao" rows={2} defaultValue={editItem?.descricao} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-gray-300">Categoria *</Label>
                  <Select name="categoria" defaultValue={editItem?.categoria ?? "Outros"}>
                    <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">{CATEGORIAS.map(c => <SelectItem key={c} value={c} className="text-gray-200">{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-gray-300">Unidade *</Label>
                  <Select name="unidade" defaultValue={editItem?.unidade ?? "un"}>
                    <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">{UNIDADES.map(u => <SelectItem key={u} value={u} className="text-gray-200">{u}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-gray-300">Estoque Atual</Label><Input name="estoque_atual" type="number" step="0.01" defaultValue={editItem?.estoque_atual ?? "0"} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                <div><Label className="text-gray-300">Estoque Mínimo</Label><Input name="estoque_minimo" type="number" step="0.01" defaultValue={editItem?.estoque_minimo ?? "0"} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              </div>
              <div>
                <Label className="text-gray-300">Setor</Label>
                <Select name="setor_id">
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Selecione o setor" /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    {(setores as any[]).map((s: any) => <SelectItem key={s.id} value={String(s.id)} className="text-gray-200">{s.codigo} — {s.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label className="text-gray-300">Localização no Setor</Label><Input name="localizacao_setor" placeholder="Ex: Prateleira A-3" defaultValue={editItem?.localizacao_setor} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
                <Button type="button" variant="outline" onClick={() => setOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
                <Button type="submit" disabled={salvarMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Salvar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          <Input className="pl-9 bg-gray-900 border-gray-700 text-gray-100 placeholder:text-gray-600" placeholder="Buscar por código ou nome..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={catFilter} onValueChange={setCatFilter}>
          <SelectTrigger className="w-44 bg-gray-900 border-gray-700 text-gray-300"><SelectValue /></SelectTrigger>
          <SelectContent className="bg-gray-800 border-gray-700">
            <SelectItem value="todos" className="text-gray-200">Todas categorias</SelectItem>
            {CATEGORIAS.map(c => <SelectItem key={c} value={c} className="text-gray-200">{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <button
          onClick={() => setCriticoFilter(!criticoFilter)}
          className={`flex items-center gap-2 px-3 py-2 rounded border text-sm transition-colors ${criticoFilter ? "bg-red-950 border-red-800 text-red-400" : "bg-gray-900 border-gray-700 text-gray-500 hover:border-gray-600"}`}
        >
          <AlertTriangle className="h-4 w-4" />
          Só críticos
          {criticos > 0 && <span className="bg-red-500 text-white rounded-full text-xs w-5 h-5 flex items-center justify-center">{criticos}</span>}
        </button>
      </div>

      <Card className="border-gray-800 bg-gray-900">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-800">
                <TableHead className="text-gray-400">CODv2</TableHead>
                <TableHead className="text-gray-400">Nome</TableHead>
                <TableHead className="text-gray-400">Categoria</TableHead>
                <TableHead className="text-gray-400">Setor</TableHead>
                <TableHead className="text-gray-400">Estoque Atual</TableHead>
                <TableHead className="text-gray-400">Estoque Mín.</TableHead>
                <TableHead className="text-gray-400">Unidade</TableHead>
                <TableHead className="text-right text-gray-400">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-gray-600">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-gray-600">Nenhum material encontrado</TableCell></TableRow>
              ) : filtered.map(m => (
                <TableRow key={m.id} className={`border-gray-800 hover:bg-gray-800/30 ${m.estoque_critico ? "border-l-2 border-l-red-700" : ""}`}>
                  <TableCell className="font-mono font-semibold text-orange-400 text-sm">{m.codv2}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      {m.estoque_critico && <AlertTriangle className="h-3.5 w-3.5 text-red-400 shrink-0" />}
                      <span className="font-medium text-gray-200">{m.nome}</span>
                    </div>
                    {m.descricao && <p className="text-xs text-gray-500 truncate max-w-48">{m.descricao}</p>}
                  </TableCell>
                  <TableCell><span className="text-xs bg-gray-800 text-gray-400 border border-gray-700 px-2 py-0.5 rounded">{m.categoria}</span></TableCell>
                  <TableCell className="text-gray-400 text-sm">{m.setor_nome ?? "—"}{m.localizacao_setor && <span className="text-xs text-gray-600 block">{m.localizacao_setor}</span>}</TableCell>
                  <TableCell className={`font-bold tabular-nums ${m.estoque_critico ? "text-red-400" : "text-gray-200"}`}>{m.estoque_atual}</TableCell>
                  <TableCell className="text-gray-500 tabular-nums">{m.estoque_minimo}</TableCell>
                  <TableCell className="text-gray-400">{m.unidade}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-gray-200 hover:bg-gray-800" onClick={() => { setEditItem(m); setOpen(true); }}><Edit className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-600 hover:text-red-400 hover:bg-gray-800" onClick={() => { if (confirm("Desativar este material?")) deletarMutation.mutate(m.id); }}>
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
