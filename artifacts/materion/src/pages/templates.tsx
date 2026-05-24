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
import { Plus, Search, Star, Trash2, FileText, Edit, Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const TIPOS = ["Padrão", "Elétrico", "Hidráulico", "Mecânico", "EPI", "Manutenção", "Personalizado"];

export default function Templates() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editItem, setEditItem] = useState<any | null>(null);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: templates = [], isLoading } = useQuery<any[]>({
    queryKey: ["templates"],
    queryFn: async () => (await api.get("/templates")).data,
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
    mutationFn: async ({ id, favorito }: { id: number; favorito: boolean }) =>
      (await api.patch(`/templates/${id}`, { favorito })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["templates"] }),
  });

  const duplicarMutation = useMutation({
    mutationFn: async (id: number) => (await api.post(`/templates/${id}/duplicate`)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["templates"] }); toast({ title: "Template duplicado" }); },
    onError: () => toast({ title: "Erro ao duplicar template", variant: "destructive" }),
  });

  const filtered = templates.filter((t: any) =>
    t.nome?.toLowerCase().includes(search.toLowerCase()) ||
    t.tipo?.toLowerCase().includes(search.toLowerCase())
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
    });
  }

  const TemplateRow = ({ t }: { t: any }) => (
    <TableRow className="border-gray-800 hover:bg-gray-800/30">
      <TableCell>
        <div className="flex items-center gap-2">
          <button onClick={() => favoritarMutation.mutate({ id: t.id, favorito: !t.favorito })}>
            <Star className={`h-4 w-4 ${t.favorito ? "fill-amber-400 text-amber-400" : "text-gray-600 hover:text-amber-400"}`} />
          </button>
          <FileText className="h-4 w-4 text-gray-600" />
          <span className="font-medium text-gray-200">{t.nome}</span>
        </div>
        {t.descricao && <p className="text-xs text-gray-500 mt-0.5 ml-10">{t.descricao}</p>}
      </TableCell>
      <TableCell><span className="text-xs bg-gray-800 text-gray-400 border border-gray-700 px-2 py-0.5 rounded">{t.tipo}</span></TableCell>
      <TableCell className="text-gray-500 text-sm tabular-nums">{t.contagem_uso} usos</TableCell>
      <TableCell className="text-gray-500 text-sm">{formatDate(t.created_at)}</TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-gray-200 hover:bg-gray-800" onClick={() => { setEditItem(t); setOpen(true); }}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-blue-400 hover:bg-gray-800" title="Duplicar" onClick={() => duplicarMutation.mutate(t.id)}>
            <Copy className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-600 hover:text-red-400 hover:bg-gray-800" onClick={() => { if (confirm("Excluir este template?")) deletarMutation.mutate(t.id); }}>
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
          <h1 className="text-2xl font-bold text-gray-100">Templates de OCC</h1>
          <p className="text-sm text-gray-500 mt-1">{templates.length} templates cadastrados</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditItem(null); }}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-400 text-white"><Plus className="h-4 w-4 mr-2" />Novo Template</Button>
          </DialogTrigger>
          <DialogContent className="bg-gray-900 border-gray-700">
            <DialogHeader><DialogTitle className="text-gray-100">{editItem ? "Editar Template" : "Novo Template"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><Label className="text-gray-300">Nome *</Label><Input name="nome" required defaultValue={editItem?.nome} placeholder="Nome do template" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div>
                <Label className="text-gray-300">Tipo</Label>
                <Select name="tipo" defaultValue={editItem?.tipo ?? "Padrão"}>
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    {TIPOS.map(t => <SelectItem key={t} value={t} className="text-gray-200">{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label className="text-gray-300">Descrição</Label><Textarea name="descricao" rows={3} defaultValue={editItem?.descricao} placeholder="Descrição e finalidade do template..." className="bg-gray-800 border-gray-700 text-gray-100" /></div>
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
        <Input className="pl-9 bg-gray-900 border-gray-700 text-gray-100 placeholder:text-gray-600" placeholder="Buscar por nome ou tipo..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {favoritos.length > 0 && (
        <div>
          <p className="text-xs text-amber-400 font-semibold uppercase tracking-widest mb-2 flex items-center gap-1"><Star className="h-3 w-3 fill-amber-400" />Favoritos</p>
          <Card className="border-amber-800/30 bg-gray-900">
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow className="border-gray-800">
                  <TableHead className="text-gray-400">Nome</TableHead><TableHead className="text-gray-400">Tipo</TableHead><TableHead className="text-gray-400">Uso</TableHead><TableHead className="text-gray-400">Criado</TableHead><TableHead className="text-right text-gray-400">Ações</TableHead>
                </TableRow></TableHeader>
                <TableBody>{favoritos.map(t => <TemplateRow key={t.id} t={t} />)}</TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="border-gray-800 bg-gray-900">
        {favoritos.length > 0 && <div className="px-4 pt-3 pb-1"><p className="text-xs text-gray-500 font-semibold uppercase tracking-widest">Todos os Templates</p></div>}
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow className="border-gray-800">
              <TableHead className="text-gray-400">Nome</TableHead><TableHead className="text-gray-400">Tipo</TableHead><TableHead className="text-gray-400">Uso</TableHead><TableHead className="text-gray-400">Criado</TableHead><TableHead className="text-right text-gray-400">Ações</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-12 text-gray-600">Carregando...</TableCell></TableRow>
              ) : outros.length === 0 && favoritos.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-12 text-gray-600">Nenhum template cadastrado</TableCell></TableRow>
              ) : outros.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-gray-600 text-sm">Todos os templates estão nos favoritos</TableCell></TableRow>
              ) : outros.map(t => <TemplateRow key={t.id} t={t} />)}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
