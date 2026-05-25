import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, formatDate } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Star, Trash2, FileText, Edit, Copy, PlayCircle, Package, X, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

const TIPOS = ["Padrão", "Recorrente", "Urgente", "Elétrico", "Hidráulico", "Mecânico", "EPI", "Manutenção", "Personalizado"];

const TIPO_COLORS: Record<string, string> = {
  Recorrente: "bg-blue-950 text-blue-300 border-blue-800",
  Urgente: "bg-red-950 text-red-300 border-red-800",
  EPI: "bg-yellow-950 text-yellow-300 border-yellow-800",
  Elétrico: "bg-orange-950 text-orange-300 border-orange-800",
  Hidráulico: "bg-cyan-950 text-cyan-300 border-cyan-800",
  Padrão: "bg-gray-800 text-gray-400 border-gray-700",
};

export default function Templates() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editItem, setEditItem] = useState<any | null>(null);
  const [usarOpen, setUsarOpen] = useState(false);
  const [usarTemplate, setUsarTemplate] = useState<any | null>(null);
  const [itensOpen, setItensOpen] = useState(false);
  const [itensTemplate, setItensTemplate] = useState<any | null>(null);
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: templates = [], isLoading } = useQuery<any[]>({
    queryKey: ["templates"],
    queryFn: async () => (await api.get("/templates")).data,
  });

  const { data: fornecedores = [] } = useQuery<any[]>({
    queryKey: ["fornecedores"],
    queryFn: async () => (await api.get("/fornecedores")).data,
  });

  const { data: materiais = [] } = useQuery<any[]>({
    queryKey: ["materiais"],
    queryFn: async () => (await api.get("/materiais")).data,
  });

  const salvarMutation = useMutation({
    mutationFn: async (payload: any) => editItem
      ? (await api.patch(`/templates/${editItem.id}`, payload)).data
      : (await api.post("/templates", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["templates"] });
      setOpen(false); setEditItem(null);
      toast({ title: editItem ? "Template atualizado" : "Template criado" });
    },
    onError: (e: any) => toast({ title: e?.response?.data?.error ?? "Erro ao salvar", variant: "destructive" }),
  });

  const deletarMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/templates/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["templates"] }); toast({ title: "Template excluído" }); },
  });

  const favoritarMutation = useMutation({
    mutationFn: async (id: number) => (await api.patch(`/templates/${id}/favorite`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["templates"] }),
  });

  const duplicarMutation = useMutation({
    mutationFn: async (id: number) => (await api.post(`/templates/${id}/duplicate`)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["templates"] }); toast({ title: "Template duplicado" }); },
  });

  const usarMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: any }) =>
      (await api.post(`/templates/${id}/usar`, payload)).data,
    onSuccess: (data: any) => {
      qc.invalidateQueries({ queryKey: ["occs"] });
      toast({ title: `OCC ${data.occ_numero} criada a partir do template!` });
      setUsarOpen(false);
      setLocation(`/app/occs/${data.occ_id}`);
    },
    onError: (e: any) => toast({ title: e?.response?.data?.error ?? "Erro ao criar OCC", variant: "destructive" }),
  });

  const filtered = templates.filter((t: any) =>
    t.nome?.toLowerCase().includes(search.toLowerCase()) ||
    t.tipo?.toLowerCase().includes(search.toLowerCase()) ||
    t.fornecedor_nome?.toLowerCase().includes(search.toLowerCase())
  );

  const favoritos = filtered.filter((t: any) => t.favorito);
  const outros = filtered.filter((t: any) => !t.favorito);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    salvarMutation.mutate({
      nome: fd.get("nome"),
      tipo: fd.get("tipo"),
      descricao: fd.get("descricao") || undefined,
      fornecedor_id: fd.get("fornecedor_id") ? parseInt(fd.get("fornecedor_id") as string) : undefined,
      itens: editItem?.itens ?? [],
    });
  }

  function handleUsar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    usarMutation.mutate({
      id: usarTemplate.id,
      payload: {
        prioridade: fd.get("prioridade") ?? "Normal",
        data_entrega: fd.get("data_entrega") || undefined,
        observacoes: fd.get("observacoes") || undefined,
        fornecedor_id: fd.get("fornecedor_id") ? parseInt(fd.get("fornecedor_id") as string) : undefined,
      },
    });
  }

  const TemplateCard = ({ t }: { t: any }) => {
    const itens = (t.itens as any[]) ?? [];
    const tipoClass = TIPO_COLORS[t.tipo] ?? TIPO_COLORS["Padrão"]!;
    return (
      <div className={`group relative border rounded-lg p-4 bg-gray-900 transition-all hover:border-orange-500/40 hover:bg-gray-800/60 ${t.favorito ? "border-amber-700/50" : "border-gray-800"}`}>
        {/* Favorite badge */}
        {t.favorito && (
          <div className="absolute top-3 right-3">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          </div>
        )}

        <div className="flex items-start gap-3 mb-3">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${t.tipo === "Urgente" ? "bg-red-900/50 border border-red-700" : "bg-orange-900/30 border border-orange-700/40"}`}>
            <FileText className={`h-4 w-4 ${t.tipo === "Urgente" ? "text-red-400" : "text-orange-400"}`} />
          </div>
          <div className="flex-1 min-w-0 pr-6">
            <p className="font-semibold text-gray-100 truncate">{t.nome}</p>
            {t.descricao && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{t.descricao}</p>}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-3">
          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${tipoClass}`}>{t.tipo}</span>
          {t.fornecedor_nome && (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-gray-800 text-gray-400 border border-gray-700 truncate max-w-32">{t.fornecedor_nome}</span>
          )}
          {itens.length > 0 && (
            <button onClick={() => { setItensTemplate(t); setItensOpen(true); }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-blue-950 text-blue-400 border border-blue-800 hover:bg-blue-900 transition-colors">
              <Package className="h-3 w-3" />{itens.length} {itens.length === 1 ? "item" : "itens"}
            </button>
          )}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-xs text-gray-600">
            <span>{t.contagem_uso} uso{t.contagem_uso !== 1 ? "s" : ""}</span>
            <span>{formatDate(t.created_at)}</span>
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button variant="ghost" size="icon" className="h-7 w-7 text-green-500 hover:text-green-300 hover:bg-green-950"
              title="Usar template" onClick={() => { setUsarTemplate(t); setUsarOpen(true); }}>
              <PlayCircle className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-amber-500 hover:text-amber-300 hover:bg-amber-950"
              title={t.favorito ? "Remover favorito" : "Favoritar"} onClick={() => favoritarMutation.mutate(t.id)}>
              <Star className={`h-3.5 w-3.5 ${t.favorito ? "fill-amber-400" : ""}`} />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-500 hover:text-gray-200 hover:bg-gray-800"
              title="Editar" onClick={() => { setEditItem(t); setOpen(true); }}>
              <Edit className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-500 hover:text-blue-400 hover:bg-gray-800"
              title="Duplicar" onClick={() => duplicarMutation.mutate(t.id)}>
              <Copy className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-600 hover:text-red-400 hover:bg-gray-800"
              title="Excluir" onClick={() => { if (confirm("Excluir este template?")) deletarMutation.mutate(t.id); }}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Templates de OCC</h1>
          <p className="text-sm text-gray-500 mt-1">{templates.length} templates · {favoritos.length} favoritos</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditItem(null); }}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-400 text-white"><Plus className="h-4 w-4 mr-2" />Novo Template</Button>
          </DialogTrigger>
          <DialogContent className="bg-gray-900 border-gray-700 max-w-lg">
            <DialogHeader><DialogTitle className="text-gray-100">{editItem ? "Editar Template" : "Novo Template"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="text-gray-300">Nome *</Label>
                <Input name="nome" required defaultValue={editItem?.nome} placeholder="Nome do template" className="bg-gray-800 border-gray-700 text-gray-100" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-gray-300">Tipo</Label>
                  <Select name="tipo" defaultValue={editItem?.tipo ?? "Padrão"}>
                    <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">
                      {TIPOS.map(t => <SelectItem key={t} value={t} className="text-gray-200">{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-gray-300">Fornecedor Padrão</Label>
                  <Select name="fornecedor_id" defaultValue={editItem?.fornecedor_id ? String(editItem.fornecedor_id) : "none"}>
                    <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Opcional" /></SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">
                      <SelectItem value="none" className="text-gray-500">Nenhum</SelectItem>
                      {(fornecedores as any[]).filter(f => f.ativo).map((f: any) => (
                        <SelectItem key={f.id} value={String(f.id)} className="text-gray-200">{f.razao_social}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-gray-300">Descrição</Label>
                <Textarea name="descricao" rows={3} defaultValue={editItem?.descricao} placeholder="Finalidade e instruções de uso..." className="bg-gray-800 border-gray-700 text-gray-100" />
              </div>
              {editItem?.itens?.length > 0 && (
                <div className="bg-gray-800/50 border border-gray-700 rounded p-3">
                  <p className="text-xs text-gray-400 font-semibold mb-2 flex items-center gap-1"><Package className="h-3.5 w-3.5" />Itens incluídos ({editItem.itens.length})</p>
                  {(editItem.itens as any[]).map((item: any, i: number) => (
                    <div key={i} className="flex items-center justify-between py-1 border-b border-gray-700/50 last:border-0">
                      <span className="font-mono text-orange-400 text-xs mr-2">{item.codv2}</span>
                      <span className="text-gray-300 text-xs flex-1 truncate">{item.nome_material}</span>
                      <span className="text-gray-500 text-xs ml-2">{item.quantidade} {item.unidade}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
                <Button type="button" variant="outline" onClick={() => setOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
                <Button type="submit" disabled={salvarMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Salvar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
        <Input className="pl-9 bg-gray-900 border-gray-700 text-gray-100 placeholder:text-gray-600" placeholder="Buscar por nome, tipo ou fornecedor..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => <div key={i} className="h-40 bg-gray-800 rounded-lg animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-gray-700 rounded-lg">
          <FileText className="h-10 w-10 text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500">Nenhum template encontrado</p>
          <p className="text-sm text-gray-600 mt-1">Crie templates para agilizar a criação de OCCs</p>
        </div>
      ) : (
        <>
          {favoritos.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <p className="text-sm text-amber-400 font-semibold uppercase tracking-widest">Favoritos</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {favoritos.map(t => <TemplateCard key={t.id} t={t} />)}
              </div>
            </div>
          )}
          {outros.length > 0 && (
            <div>
              {favoritos.length > 0 && <p className="text-xs text-gray-500 font-semibold uppercase tracking-widest mb-3">Todos os Templates</p>}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {outros.map(t => <TemplateCard key={t.id} t={t} />)}
              </div>
            </div>
          )}
        </>
      )}

      {/* Usar template dialog */}
      <Dialog open={usarOpen} onOpenChange={setUsarOpen}>
        <DialogContent className="bg-gray-900 border-gray-700">
          <DialogHeader><DialogTitle className="text-gray-100">Criar OCC a partir do Template</DialogTitle></DialogHeader>
          {usarTemplate && (
            <div className="mb-4 p-3 bg-gray-800 border border-gray-700 rounded">
              <p className="text-sm font-medium text-gray-200">{usarTemplate.nome}</p>
              <p className="text-xs text-gray-500 mt-0.5">{(usarTemplate.itens as any[])?.length ?? 0} itens · Tipo: {usarTemplate.tipo}</p>
            </div>
          )}
          <form onSubmit={handleUsar} className="space-y-4">
            <div>
              <Label className="text-gray-300">Fornecedor *</Label>
              <Select name="fornecedor_id" defaultValue={usarTemplate?.fornecedor_id ? String(usarTemplate.fornecedor_id) : undefined} required>
                <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Selecione o fornecedor" /></SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  {(fornecedores as any[]).filter(f => f.ativo).map((f: any) => (
                    <SelectItem key={f.id} value={String(f.id)} className="text-gray-200">{f.razao_social}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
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
            </div>
            <div>
              <Label className="text-gray-300">Observações</Label>
              <Textarea name="observacoes" rows={2} className="bg-gray-800 border-gray-700 text-gray-100" placeholder="Observações adicionais..." />
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
              <Button type="button" variant="outline" onClick={() => setUsarOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
              <Button type="submit" disabled={usarMutation.isPending} className="bg-green-600 hover:bg-green-500 text-white">
                <PlayCircle className="h-4 w-4 mr-2" />Criar OCC
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Template items viewer */}
      <Dialog open={itensOpen} onOpenChange={setItensOpen}>
        <DialogContent className="bg-gray-900 border-gray-700">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-gray-100">Itens do Template</DialogTitle>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-500 hover:text-gray-200" onClick={() => setItensOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          {itensTemplate && (
            <>
              <p className="text-sm text-gray-400 -mt-2 mb-3">{itensTemplate.nome}</p>
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-800">
                    <TableHead className="text-gray-400">CODv2</TableHead>
                    <TableHead className="text-gray-400">Material</TableHead>
                    <TableHead className="text-gray-400">Qtd</TableHead>
                    <TableHead className="text-gray-400">Un.</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(itensTemplate.itens as any[])?.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center py-8 text-gray-600">
                      <AlertCircle className="h-6 w-6 mx-auto mb-2 text-gray-700" />
                      Nenhum item configurado neste template
                    </TableCell></TableRow>
                  ) : (itensTemplate.itens as any[]).map((item: any, i: number) => (
                    <TableRow key={i} className="border-gray-800">
                      <TableCell className="font-mono text-orange-400 text-xs font-semibold">{item.codv2}</TableCell>
                      <TableCell className="text-gray-200 text-sm">{item.nome_material}</TableCell>
                      <TableCell className="text-gray-300 tabular-nums text-sm">{item.quantidade}</TableCell>
                      <TableCell className="text-gray-400 text-sm">{item.unidade}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
