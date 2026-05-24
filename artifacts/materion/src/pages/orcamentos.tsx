import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, formatCurrency, formatDate } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Trash2, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const STATUS_CLASS: Record<string, string> = {
  Rascunho: "bg-gray-800 text-gray-400 border-gray-700",
  Enviado: "bg-blue-950 text-blue-300 border-blue-800",
  Respondido: "bg-purple-950 text-purple-300 border-purple-800",
  Aprovado: "bg-green-950 text-green-300 border-green-800",
  Reprovado: "bg-red-950 text-red-300 border-red-800",
  Cancelado: "bg-slate-900 text-slate-500 border-slate-700",
};

export default function Orcamentos() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: orcamentos = [], isLoading } = useQuery<any[]>({
    queryKey: ["orcamentos"],
    queryFn: async () => (await api.get("/orcamentos")).data,
  });

  const { data: fornecedores = [] } = useQuery<any[]>({
    queryKey: ["fornecedores-select"],
    queryFn: async () => (await api.get("/fornecedores")).data,
  });

  const criarMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post("/orcamentos", payload)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orcamentos"] }); setOpen(false); toast({ title: "Orçamento criado" }); },
    onError: () => toast({ title: "Erro ao criar orçamento", variant: "destructive" }),
  });

  const deletarMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/orcamentos/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orcamentos"] }); toast({ title: "Orçamento excluído" }); },
  });

  const gerarOccMutation = useMutation({
    mutationFn: async (id: number) => (await api.post(`/orcamentos/${id}/gerar-occ`)).data,
    onSuccess: (data: any) => {
      qc.invalidateQueries({ queryKey: ["orcamentos"] });
      qc.invalidateQueries({ queryKey: ["occs"] });
      toast({ title: `OCC ${data.occ_numero} gerada com sucesso!` });
    },
    onError: () => toast({ title: "Erro ao gerar OCC", variant: "destructive" }),
  });

  const filtered = orcamentos.filter((o: any) =>
    o.numero?.toLowerCase().includes(search.toLowerCase()) ||
    o.titulo?.toLowerCase().includes(search.toLowerCase()) ||
    o.fornecedor_nome?.toLowerCase().includes(search.toLowerCase())
  );

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    criarMutation.mutate({
      titulo: fd.get("titulo"),
      descricao: fd.get("descricao") || undefined,
      fornecedor_id: parseInt(fd.get("fornecedor_id") as string),
      data_cotacao: fd.get("data_cotacao"),
      data_validade: fd.get("data_validade") || undefined,
      prazo_entrega_dias: fd.get("prazo_entrega_dias") ? parseInt(fd.get("prazo_entrega_dias") as string) : undefined,
      condicao_pagamento: fd.get("condicao_pagamento") || undefined,
      notas_internas: fd.get("notas_internas") || undefined,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Orçamentos</h1>
          <p className="text-sm text-gray-500 mt-1">{orcamentos.length} orçamentos cadastrados</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-400 text-white"><Plus className="h-4 w-4 mr-2" />Novo Orçamento</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto bg-gray-900 border-gray-700">
            <DialogHeader><DialogTitle className="text-gray-100">Novo Orçamento</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><Label className="text-gray-300">Título *</Label><Input name="titulo" required placeholder="Título do orçamento" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div>
                <Label className="text-gray-300">Fornecedor *</Label>
                <Select name="fornecedor_id" required>
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Selecione o fornecedor" /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">{(fornecedores as any[]).map((f: any) => <SelectItem key={f.id} value={String(f.id)} className="text-gray-200">{f.razao_social}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-gray-300">Data Cotação *</Label><Input name="data_cotacao" type="date" required defaultValue={new Date().toISOString().split("T")[0]} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                <div><Label className="text-gray-300">Validade</Label><Input name="data_validade" type="date" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-gray-300">Prazo Entrega (dias)</Label><Input name="prazo_entrega_dias" type="number" min="1" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                <div><Label className="text-gray-300">Condição de Pgto.</Label><Input name="condicao_pagamento" placeholder="Ex: 30/60/90 dias" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              </div>
              <div><Label className="text-gray-300">Descrição</Label><Textarea name="descricao" rows={2} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div><Label className="text-gray-300">Notas Internas</Label><Textarea name="notas_internas" rows={2} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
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
        <Input className="pl-9 bg-gray-900 border-gray-700 text-gray-100 placeholder:text-gray-600" placeholder="Buscar por número, título ou fornecedor..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <Card className="border-gray-800 bg-gray-900">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-800">
                <TableHead className="text-gray-400">Número</TableHead>
                <TableHead className="text-gray-400">Título</TableHead>
                <TableHead className="text-gray-400">Fornecedor</TableHead>
                <TableHead className="text-gray-400">Status</TableHead>
                <TableHead className="text-gray-400">Data Cotação</TableHead>
                <TableHead className="text-gray-400">Validade</TableHead>
                <TableHead className="text-gray-400">Valor Total</TableHead>
                <TableHead className="text-right text-gray-400">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-gray-600">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-gray-600">Nenhum orçamento encontrado</TableCell></TableRow>
              ) : filtered.map((o: any) => (
                <TableRow key={o.id} className="border-gray-800 hover:bg-gray-800/30">
                  <TableCell className="font-mono font-semibold text-orange-400 text-sm">{o.numero}</TableCell>
                  <TableCell className="font-medium max-w-48 truncate text-gray-200">{o.titulo}</TableCell>
                  <TableCell className="text-gray-300">{o.fornecedor_nome ?? "—"}</TableCell>
                  <TableCell><span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${STATUS_CLASS[o.status] ?? ""}`}>{o.status}</span></TableCell>
                  <TableCell className="text-gray-500 text-sm">{formatDate(o.data_cotacao)}</TableCell>
                  <TableCell className="text-gray-500 text-sm">{formatDate(o.data_validade)}</TableCell>
                  <TableCell className="text-gray-200 font-medium tabular-nums">{o.total_valor ? formatCurrency(o.total_valor) : "—"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {o.status === "Aprovado" && !o.occ_id && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-green-400 hover:bg-gray-800" title="Gerar OCC" onClick={() => gerarOccMutation.mutate(o.id)}>
                          <CheckCircle className="h-4 w-4" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-600 hover:text-red-400 hover:bg-gray-800" title="Excluir" onClick={() => { if (confirm("Excluir este orçamento?")) deletarMutation.mutate(o.id); }}>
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
