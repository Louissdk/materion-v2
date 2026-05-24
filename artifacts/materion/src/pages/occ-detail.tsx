import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, formatCurrency, formatDate, formatDatetime } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Plus, Trash2, ChevronRight, Download, Copy, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";

const STATUS_CLASS: Record<string, string> = {
  Rascunho: "bg-gray-800 text-gray-400 border-gray-700",
  Enviada: "bg-blue-950 text-blue-300 border-blue-800",
  "Em Negociação": "bg-yellow-950 text-yellow-300 border-yellow-800",
  Respondida: "bg-purple-950 text-purple-300 border-purple-800",
  Aprovada: "bg-green-950 text-green-300 border-green-800",
  Comprada: "bg-teal-950 text-teal-300 border-teal-800",
  "Em Produção": "bg-orange-950 text-orange-300 border-orange-800",
  "Em Rota": "bg-indigo-950 text-indigo-300 border-indigo-800",
  Recebida: "bg-emerald-950 text-emerald-300 border-emerald-800",
  Finalizada: "bg-slate-900 text-slate-400 border-slate-700",
};

const STATUS_FLOW: Record<string, string[]> = {
  Rascunho: ["Enviada"],
  Enviada: ["Em Negociação", "Aprovada"],
  "Em Negociação": ["Respondida", "Aprovada"],
  Respondida: ["Aprovada", "Em Negociação"],
  Aprovada: ["Comprada"],
  Comprada: ["Em Produção", "Em Rota"],
  "Em Produção": ["Em Rota"],
  "Em Rota": ["Recebida"],
  Recebida: ["Finalizada"],
  Finalizada: [],
};

const PAG_STATUS_CLASS: Record<string, string> = {
  Pendente: "bg-yellow-950 text-yellow-300 border-yellow-800",
  Pago: "bg-green-950 text-green-300 border-green-800",
  Atrasado: "bg-red-950 text-red-300 border-red-800",
  Cancelado: "bg-gray-800 text-gray-500 border-gray-700",
};

export default function OCCDetail({ params }: { params: { id: string } }) {
  const id = parseInt(params.id ?? "");
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [statusOpen, setStatusOpen] = useState(false);
  const [novoStatus, setNovoStatus] = useState("");
  const [comentario, setComentario] = useState("");
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [addPagOpen, setAddPagOpen] = useState(false);

  const { data: occ, isLoading, isError } = useQuery({
    queryKey: ["occ", id],
    queryFn: async () => (await api.get(`/occs/${id}`)).data as any,
    enabled: !isNaN(id),
  });

  const { data: materiais = [] } = useQuery<any[]>({
    queryKey: ["materiais"],
    queryFn: async () => (await api.get("/materiais")).data,
  });

  const statusMutation = useMutation({
    mutationFn: async ({ status, comentario }: { status: string; comentario?: string }) =>
      (await api.patch(`/occs/${id}/status`, { status, comentario })).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["occ", id] });
      qc.invalidateQueries({ queryKey: ["occs"] });
      setStatusOpen(false);
      setComentario("");
      toast({ title: "Status atualizado" });
    },
    onError: (e: any) => toast({ title: e?.response?.data?.error ?? "Erro ao atualizar status", variant: "destructive" }),
  });

  const addItemMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post(`/occs/${id}/itens`, payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["occ", id] });
      setAddItemOpen(false);
      toast({ title: "Item adicionado" });
    },
    onError: (e: any) => toast({ title: e?.response?.data?.error ?? "Erro ao adicionar item", variant: "destructive" }),
  });

  const removeItemMutation = useMutation({
    mutationFn: async (itemId: number) => api.delete(`/occs/${id}/itens/${itemId}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["occ", id] }); toast({ title: "Item removido" }); },
  });

  const addPagMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post(`/occs/${id}/pagamentos`, payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["occ", id] });
      setAddPagOpen(false);
      toast({ title: "Pagamento adicionado" });
    },
  });

  const duplicarMutation = useMutation({
    mutationFn: async () => (await api.post(`/occs/${id}/duplicate`)).data,
    onSuccess: (data: any) => {
      qc.invalidateQueries({ queryKey: ["occs"] });
      toast({ title: `OCC ${data.numero} duplicada` });
      setLocation(`/app/occs/${data.id}`);
    },
  });

  const downloadPdf = async () => {
    try {
      const response = await api.get(`/occs/${id}/pdf`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${occ.numero}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast({ title: "PDF indisponível para o status atual", variant: "destructive" });
    }
  };

  if (isLoading) return (
    <div className="space-y-4">
      <div className="h-8 w-64 bg-gray-800 rounded animate-pulse" />
      <div className="h-48 bg-gray-800 rounded animate-pulse" />
    </div>
  );

  if (isError || !occ) return (
    <div className="text-center py-20">
      <p className="text-gray-500 mb-4">OCC não encontrada</p>
      <Link href="/app/occs"><Button variant="outline" className="border-gray-700 text-gray-300"><ArrowLeft className="h-4 w-4 mr-2" />Voltar</Button></Link>
    </div>
  );

  const nextStatuses = STATUS_FLOW[occ.status] ?? [];
  const canEditItems = occ.status === "Rascunho" || occ.status === "Em Negociação";
  const showPdf = occ.status !== "Rascunho";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/app/occs">
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-200 hover:bg-gray-800">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-gray-100 font-mono">{occ.numero}</h1>
              <span className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold border ${STATUS_CLASS[occ.status] ?? ""}`}>
                {occ.status}
              </span>
              {occ.atrasada && <span className="text-xs text-red-400 font-semibold border border-red-800 bg-red-950 px-2 py-0.5 rounded">ATRASADA</span>}
            </div>
            <p className="text-sm text-gray-500 mt-0.5">{occ.fornecedor_nome ?? "—"} · {formatDate(occ.created_at)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {showPdf && (
            <Button variant="outline" size="sm" onClick={downloadPdf} className="border-gray-700 text-gray-300 hover:bg-gray-800">
              <Download className="h-4 w-4 mr-2" />PDF
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => duplicarMutation.mutate()} disabled={duplicarMutation.isPending} className="border-gray-700 text-gray-300 hover:bg-gray-800">
            <Copy className="h-4 w-4 mr-2" />Duplicar
          </Button>
          {nextStatuses.length > 0 && (
            <Button size="sm" onClick={() => { setNovoStatus(nextStatuses[0]!); setStatusOpen(true); }} className="bg-orange-500 hover:bg-orange-400 text-white">
              Avançar Status <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-gray-800 bg-gray-900">
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Fornecedor</p>
            <p className="font-medium text-gray-200 text-sm">{occ.fornecedor_nome ?? "—"}</p>
          </CardContent>
        </Card>
        <Card className="border-gray-800 bg-gray-900">
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Prioridade</p>
            <p className="font-medium text-gray-200 text-sm">{occ.prioridade}</p>
          </CardContent>
        </Card>
        <Card className="border-gray-800 bg-gray-900">
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Entrega Prevista</p>
            <p className="font-medium text-gray-200 text-sm">{formatDate(occ.data_entrega)}</p>
          </CardContent>
        </Card>
        <Card className="border-gray-800 bg-gray-900">
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Valor Total</p>
            <p className="font-bold text-orange-400 text-lg tabular-nums">{formatCurrency(occ.total_valor)}</p>
          </CardContent>
        </Card>
      </div>

      {occ.observacoes && (
        <Card className="border-gray-800 bg-gray-900">
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Observações</p>
            <p className="text-gray-300 text-sm">{occ.observacoes}</p>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="itens">
        <TabsList className="bg-gray-900 border border-gray-800">
          <TabsTrigger value="itens" className="data-[state=active]:bg-gray-800">
            Itens ({occ.itens?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="timeline" className="data-[state=active]:bg-gray-800">
            Timeline ({occ.timeline?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="pagamentos" className="data-[state=active]:bg-gray-800">
            Pagamentos ({occ.pagamentos?.length ?? 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="itens" className="mt-4">
          <Card className="border-gray-800 bg-gray-900">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm text-gray-300">Itens da OCC</CardTitle>
              {canEditItems && (
                <Button size="sm" onClick={() => setAddItemOpen(true)} className="bg-orange-500 hover:bg-orange-400 text-white h-8">
                  <Plus className="h-3.5 w-3.5 mr-1" />Adicionar Item
                </Button>
              )}
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-800">
                    <TableHead className="text-gray-400">CODv2</TableHead>
                    <TableHead className="text-gray-400">Material</TableHead>
                    <TableHead className="text-gray-400">Qtd</TableHead>
                    <TableHead className="text-gray-400">Qtd Recebida</TableHead>
                    <TableHead className="text-gray-400">Un.</TableHead>
                    <TableHead className="text-gray-400">Preço Unit.</TableHead>
                    <TableHead className="text-gray-400">Subtotal</TableHead>
                    {canEditItems && <TableHead className="text-gray-400" />}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {occ.itens?.length === 0 ? (
                    <TableRow><TableCell colSpan={8} className="text-center py-8 text-gray-600">Nenhum item adicionado</TableCell></TableRow>
                  ) : occ.itens?.map((item: any) => (
                    <TableRow key={item.id} className="border-gray-800 hover:bg-gray-800/30">
                      <TableCell className="font-mono text-orange-400 text-xs font-semibold">{item.codv2}</TableCell>
                      <TableCell className="text-gray-200">{item.nome_material}</TableCell>
                      <TableCell className="text-gray-300 tabular-nums">{item.quantidade}</TableCell>
                      <TableCell className="text-gray-300 tabular-nums">{item.quantidade_recebida ?? "—"}</TableCell>
                      <TableCell className="text-gray-400">{item.unidade}</TableCell>
                      <TableCell className="text-gray-300 tabular-nums">{formatCurrency(item.preco_unitario)}</TableCell>
                      <TableCell className="text-gray-200 font-medium tabular-nums">{formatCurrency(item.subtotal)}</TableCell>
                      {canEditItems && (
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-600 hover:text-red-400"
                            onClick={() => removeItemMutation.mutate(item.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                  {occ.itens?.length > 0 && (
                    <TableRow className="border-gray-800 bg-gray-800/20">
                      <TableCell colSpan={6} className="text-right text-gray-400 font-medium text-sm py-3">Total</TableCell>
                      <TableCell className="font-bold text-orange-400 tabular-nums">{formatCurrency(occ.total_valor)}</TableCell>
                      {canEditItems && <TableCell />}
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeline" className="mt-4">
          <Card className="border-gray-800 bg-gray-900">
            <CardContent className="pt-4">
              {occ.timeline?.length === 0 ? (
                <p className="text-center py-8 text-gray-600">Nenhum evento registrado</p>
              ) : (
                <div className="space-y-4">
                  {[...occ.timeline].reverse().map((t: any, i: number) => (
                    <div key={t.id} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${i === 0 ? "bg-orange-500/20 border border-orange-500/40" : "bg-gray-800 border border-gray-700"}`}>
                          {i === 0 ? <CheckCircle2 className="h-4 w-4 text-orange-400" /> : <Clock className="h-4 w-4 text-gray-500" />}
                        </div>
                        {i < occ.timeline.length - 1 && <div className="w-px flex-1 bg-gray-800 mt-2" />}
                      </div>
                      <div className="pb-4">
                        <div className="flex items-center gap-2 mb-1">
                          {t.status_anterior && (
                            <>
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs border ${STATUS_CLASS[t.status_anterior] ?? ""}`}>{t.status_anterior}</span>
                              <ChevronRight className="h-3 w-3 text-gray-600" />
                            </>
                          )}
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs border ${STATUS_CLASS[t.status_novo] ?? ""}`}>{t.status_novo}</span>
                        </div>
                        <p className="text-xs text-gray-500 font-mono">{formatDatetime(t.created_at)} · {t.usuario_nome}</p>
                        {t.comentario && <p className="text-sm text-gray-300 mt-1 bg-gray-800 rounded px-3 py-2 border border-gray-700">{t.comentario}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pagamentos" className="mt-4">
          <Card className="border-gray-800 bg-gray-900">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm text-gray-300">Pagamentos</CardTitle>
              <Button size="sm" onClick={() => setAddPagOpen(true)} className="bg-orange-500 hover:bg-orange-400 text-white h-8">
                <Plus className="h-3.5 w-3.5 mr-1" />Adicionar
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-800">
                    <TableHead className="text-gray-400">Descrição</TableHead>
                    <TableHead className="text-gray-400">Valor</TableHead>
                    <TableHead className="text-gray-400">Vencimento</TableHead>
                    <TableHead className="text-gray-400">Status</TableHead>
                    <TableHead className="text-gray-400">Pagamento</TableHead>
                    <TableHead className="text-gray-400">Forma</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {occ.pagamentos?.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-gray-600">Nenhum pagamento cadastrado</TableCell></TableRow>
                  ) : occ.pagamentos?.map((p: any) => (
                    <TableRow key={p.id} className="border-gray-800 hover:bg-gray-800/30">
                      <TableCell className="text-gray-300">{p.descricao}</TableCell>
                      <TableCell className="font-medium text-gray-200 tabular-nums">{formatCurrency(p.valor)}</TableCell>
                      <TableCell className="text-gray-400 text-sm">{formatDate(p.data_vencimento)}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs border ${PAG_STATUS_CLASS[p.status] ?? ""}`}>{p.status}</span>
                      </TableCell>
                      <TableCell className="text-gray-400 text-sm">{p.data_pagamento ? formatDate(p.data_pagamento) : "—"}</TableCell>
                      <TableCell className="text-gray-400 text-sm">{p.forma_pagamento ?? "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Advance status dialog */}
      <Dialog open={statusOpen} onOpenChange={setStatusOpen}>
        <DialogContent className="bg-gray-900 border-gray-700">
          <DialogHeader><DialogTitle className="text-gray-100">Avançar Status</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-gray-300">Novo Status</Label>
              <Select value={novoStatus} onValueChange={setNovoStatus}>
                <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  {nextStatuses.map(s => <SelectItem key={s} value={s} className="text-gray-200">{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-gray-300">Comentário (opcional)</Label>
              <Textarea value={comentario} onChange={e => setComentario(e.target.value)} rows={3} className="bg-gray-800 border-gray-700 text-gray-100" placeholder="Observações sobre a mudança de status..." />
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
              <Button variant="outline" onClick={() => setStatusOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
              <Button onClick={() => statusMutation.mutate({ status: novoStatus, comentario: comentario || undefined })} disabled={statusMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">
                Confirmar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add item dialog */}
      <Dialog open={addItemOpen} onOpenChange={setAddItemOpen}>
        <DialogContent className="bg-gray-900 border-gray-700">
          <DialogHeader><DialogTitle className="text-gray-100">Adicionar Item</DialogTitle></DialogHeader>
          <form onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            addItemMutation.mutate({
              material_id: parseInt(fd.get("material_id") as string),
              quantidade: parseFloat(fd.get("quantidade") as string),
              preco_unitario: parseFloat(fd.get("preco_unitario") as string) || 0,
              unidade: fd.get("unidade"),
            });
          }} className="space-y-4">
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
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <Label className="text-gray-300">Quantidade *</Label>
                <Input name="quantidade" type="number" step="0.0001" min="0.0001" required className="bg-gray-800 border-gray-700 text-gray-100" />
              </div>
              <div>
                <Label className="text-gray-300">Unidade *</Label>
                <Select name="unidade" defaultValue="un">
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    {["un", "kg", "g", "L", "mL", "m", "cm", "m²", "cx", "pc", "pç", "par", "rolo"].map(u => (
                      <SelectItem key={u} value={u} className="text-gray-200">{u}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-gray-300">Preço Unitário (R$)</Label>
              <Input name="preco_unitario" type="number" step="0.0001" min="0" className="bg-gray-800 border-gray-700 text-gray-100" placeholder="0.00" />
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
              <Button type="button" variant="outline" onClick={() => setAddItemOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
              <Button type="submit" disabled={addItemMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Adicionar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add payment dialog */}
      <Dialog open={addPagOpen} onOpenChange={setAddPagOpen}>
        <DialogContent className="bg-gray-900 border-gray-700">
          <DialogHeader><DialogTitle className="text-gray-100">Adicionar Pagamento</DialogTitle></DialogHeader>
          <form onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            addPagMutation.mutate({
              descricao: fd.get("descricao"),
              valor: parseFloat(fd.get("valor") as string),
              data_vencimento: fd.get("data_vencimento"),
              forma_pagamento: fd.get("forma_pagamento") || undefined,
              observacoes: fd.get("observacoes") || undefined,
            });
          }} className="space-y-4">
            <div><Label className="text-gray-300">Descrição *</Label><Input name="descricao" required placeholder="Ex: Parcela 1/3" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-gray-300">Valor (R$) *</Label><Input name="valor" type="number" step="0.01" min="0.01" required className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div><Label className="text-gray-300">Vencimento *</Label><Input name="data_vencimento" type="date" required className="bg-gray-800 border-gray-700 text-gray-100" /></div>
            </div>
            <div>
              <Label className="text-gray-300">Forma de Pagamento</Label>
              <Select name="forma_pagamento">
                <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  {["Boleto", "PIX", "Transferência", "Cheque", "Cartão"].map(f => <SelectItem key={f} value={f} className="text-gray-200">{f}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label className="text-gray-300">Observações</Label><Textarea name="observacoes" rows={2} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
            <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
              <Button type="button" variant="outline" onClick={() => setAddPagOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
              <Button type="submit" disabled={addPagMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Adicionar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
