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
import {
  ArrowLeft, Plus, Trash2, ChevronRight, Download, Copy, Clock,
  CheckCircle2, AlertCircle, AlertTriangle, Edit2, CreditCard,
} from "lucide-react";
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
  "Em Negociação": ["Respondida", "Enviada"],
  Respondida: ["Aprovada", "Em Negociação"],
  Aprovada: ["Comprada"],
  Comprada: ["Em Produção", "Em Rota"],
  "Em Produção": ["Em Rota"],
  "Em Rota": ["Recebida"],
  Recebida: ["Finalizada"],
  Finalizada: [],
};

const STATUS_DESC: Record<string, string> = {
  Enviada: "Enviar a OCC ao fornecedor para cotação",
  "Em Negociação": "Negociação em andamento com o fornecedor",
  Respondida: "Fornecedor respondeu com preços",
  Aprovada: "OCC aprovada para compra",
  Comprada: "Pedido confirmado com o fornecedor",
  "Em Produção": "Material em produção no fornecedor",
  "Em Rota": "Material em trânsito para entrega",
  Recebida: "Material recebido no estoque",
  Finalizada: "OCC concluída e estoque atualizado",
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
  const [editItemData, setEditItemData] = useState<any | null>(null);
  const [addPagOpen, setAddPagOpen] = useState(false);
  const [editPagData, setEditPagData] = useState<any | null>(null);
  const [selectedMat, setSelectedMat] = useState<any | null>(null);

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
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      setStatusOpen(false);
      setComentario("");
      toast({ title: "Status atualizado com sucesso" });
    },
    onError: (e: any) => toast({ title: e?.response?.data?.error ?? "Erro ao atualizar status", variant: "destructive" }),
  });

  const addItemMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post(`/occs/${id}/itens`, payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["occ", id] });
      setAddItemOpen(false);
      setSelectedMat(null);
      toast({ title: "Item adicionado" });
    },
    onError: (e: any) => toast({ title: e?.response?.data?.error ?? "Erro ao adicionar item", variant: "destructive" }),
  });

  const editItemMutation = useMutation({
    mutationFn: async ({ itemId, payload }: { itemId: number; payload: any }) =>
      (await api.patch(`/occs/${id}/itens/${itemId}`, payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["occ", id] });
      setEditItemData(null);
      toast({ title: "Item atualizado" });
    },
    onError: (e: any) => toast({ title: e?.response?.data?.error ?? "Erro ao atualizar item", variant: "destructive" }),
  });

  const removeItemMutation = useMutation({
    mutationFn: async (itemId: number) => api.delete(`/occs/${id}/itens/${itemId}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["occ", id] }); toast({ title: "Item removido" }); },
    onError: (e: any) => toast({ title: e?.response?.data?.error ?? "Erro ao remover item", variant: "destructive" }),
  });

  const addPagMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post(`/occs/${id}/pagamentos`, payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["occ", id] });
      setAddPagOpen(false);
      toast({ title: "Pagamento adicionado" });
    },
  });

  const editPagMutation = useMutation({
    mutationFn: async ({ pagId, payload }: { pagId: number; payload: any }) =>
      (await api.patch(`/occs/${id}/pagamentos/${pagId}`, payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["occ", id] });
      setEditPagData(null);
      toast({ title: "Pagamento atualizado" });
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
      <div className="h-32 bg-gray-800 rounded animate-pulse" />
      <div className="h-48 bg-gray-800 rounded animate-pulse" />
    </div>
  );

  if (isError || !occ) return (
    <div className="text-center py-20">
      <AlertCircle className="h-12 w-12 text-gray-700 mx-auto mb-3" />
      <p className="text-gray-500 mb-4">OCC não encontrada</p>
      <Link href="/app/occs"><Button variant="outline" className="border-gray-700 text-gray-300"><ArrowLeft className="h-4 w-4 mr-2" />Voltar</Button></Link>
    </div>
  );

  const nextStatuses = STATUS_FLOW[occ.status] ?? [];
  const canEditItems = occ.status === "Rascunho" || occ.status === "Em Negociação";
  const showPdf = occ.status !== "Rascunho";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/app/occs">
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-200 hover:bg-gray-800">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-gray-100 font-mono">{occ.numero}</h1>
              <span className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold border ${STATUS_CLASS[occ.status] ?? ""}`}>
                {occ.status}
              </span>
              {occ.atrasada && (
                <span className="flex items-center gap-1 text-xs text-red-400 font-semibold border border-red-800 bg-red-950/60 px-2 py-0.5 rounded">
                  <AlertTriangle className="h-3 w-3" />ATRASADA
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 mt-0.5">{occ.fornecedor_nome ?? "—"} · Criado em {formatDate(occ.created_at)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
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

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-gray-800 bg-gray-900 border-l-2 border-l-blue-700">
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Fornecedor</p>
            <p className="font-medium text-gray-200 text-sm truncate">{occ.fornecedor_nome ?? "—"}</p>
          </CardContent>
        </Card>
        <Card className="border-gray-800 bg-gray-900 border-l-2 border-l-purple-700">
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Prioridade</p>
            <p className="font-medium text-gray-200 text-sm">{occ.prioridade}</p>
          </CardContent>
        </Card>
        <Card className={`border-gray-800 bg-gray-900 border-l-2 ${occ.atrasada ? "border-l-red-700" : "border-l-gray-700"}`}>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Entrega Prevista</p>
            <p className={`font-medium text-sm ${occ.atrasada ? "text-red-400" : "text-gray-200"}`}>{formatDate(occ.data_entrega) ?? "—"}</p>
          </CardContent>
        </Card>
        <Card className="border-gray-800 bg-gray-900 border-l-2 border-l-orange-600">
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Valor Total</p>
            <p className="font-bold text-orange-400 text-lg tabular-nums">{formatCurrency(occ.total_valor)}</p>
          </CardContent>
        </Card>
      </div>

      {occ.observacoes && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 flex gap-3">
          <AlertCircle className="h-4 w-4 text-gray-500 mt-0.5 shrink-0" />
          <p className="text-gray-300 text-sm">{occ.observacoes}</p>
        </div>
      )}

      <Tabs defaultValue="itens">
        <TabsList className="bg-gray-900 border border-gray-800">
          <TabsTrigger value="itens" className="data-[state=active]:bg-gray-800 data-[state=active]:text-orange-400">
            Itens ({occ.itens?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="timeline" className="data-[state=active]:bg-gray-800 data-[state=active]:text-orange-400">
            Timeline ({occ.timeline?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="pagamentos" className="data-[state=active]:bg-gray-800 data-[state=active]:text-orange-400">
            Pagamentos ({occ.pagamentos?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="dados" className="data-[state=active]:bg-gray-800 data-[state=active]:text-orange-400">
            Dados Gerais
          </TabsTrigger>
        </TabsList>

        {/* Items Tab */}
        <TabsContent value="itens" className="mt-4">
          <Card className="border-gray-800 bg-gray-900">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm text-gray-300">
                Itens da OCC
                {!canEditItems && <span className="ml-2 text-xs text-gray-600 font-normal">(somente leitura)</span>}
              </CardTitle>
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
                    <TableHead className="text-gray-400 text-right">Qtd</TableHead>
                    <TableHead className="text-gray-400 text-right">Qtd Recebida</TableHead>
                    <TableHead className="text-gray-400">Un.</TableHead>
                    <TableHead className="text-gray-400 text-right">Preço Unit.</TableHead>
                    <TableHead className="text-gray-400 text-right">Subtotal</TableHead>
                    {canEditItems && <TableHead className="text-gray-400 w-20" />}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {occ.itens?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-10 text-gray-600">
                        <Plus className="h-8 w-8 mx-auto mb-2 text-gray-700" />
                        Nenhum item adicionado
                        {canEditItems && <p className="text-xs mt-1">Clique em "Adicionar Item" para começar</p>}
                      </TableCell>
                    </TableRow>
                  ) : occ.itens?.map((item: any) => (
                    <TableRow key={item.id} className="border-gray-800 hover:bg-gray-800/30">
                      <TableCell className="font-mono text-orange-400 text-xs font-semibold">{item.codv2}</TableCell>
                      <TableCell className="text-gray-200 font-medium">{item.nome_material}</TableCell>
                      <TableCell className="text-gray-300 tabular-nums text-right">{item.quantidade}</TableCell>
                      <TableCell className="text-gray-400 tabular-nums text-right">{item.quantidade_recebida ?? "—"}</TableCell>
                      <TableCell className="text-gray-400">{item.unidade}</TableCell>
                      <TableCell className="text-gray-300 tabular-nums text-right">{formatCurrency(item.preco_unitario)}</TableCell>
                      <TableCell className="text-gray-200 font-semibold tabular-nums text-right">{formatCurrency(item.subtotal)}</TableCell>
                      {canEditItems && (
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-600 hover:text-blue-400"
                              onClick={() => setEditItemData(item)}>
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-600 hover:text-red-400"
                              onClick={() => { if (confirm("Remover este item?")) removeItemMutation.mutate(item.id); }}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                  {occ.itens?.length > 0 && (
                    <TableRow className="border-gray-800 bg-gray-800/30">
                      <TableCell colSpan={canEditItems ? 6 : 6} className="text-right text-gray-400 font-medium text-sm py-3 pr-4">
                        Total Geral
                      </TableCell>
                      <TableCell className="font-bold text-orange-400 tabular-nums text-right text-base">
                        {formatCurrency(occ.total_valor)}
                      </TableCell>
                      {canEditItems && <TableCell />}
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Timeline Tab */}
        <TabsContent value="timeline" className="mt-4">
          <Card className="border-gray-800 bg-gray-900">
            <CardContent className="pt-6">
              {occ.timeline?.length === 0 ? (
                <p className="text-center py-8 text-gray-600">Nenhum evento registrado</p>
              ) : (
                <div className="space-y-0">
                  {[...occ.timeline].reverse().map((t: any, i: number, arr: any[]) => (
                    <div key={t.id} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                          i === 0
                            ? "bg-orange-500/20 border-orange-500/50"
                            : "bg-gray-800 border-gray-700"
                        }`}>
                          {i === 0 ? <CheckCircle2 className="h-4 w-4 text-orange-400" /> : <Clock className="h-4 w-4 text-gray-500" />}
                        </div>
                        {i < arr.length - 1 && <div className="w-px flex-1 bg-gray-800 mt-1 mb-1" style={{ minHeight: "20px" }} />}
                      </div>
                      <div className="pb-5">
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          {t.status_anterior && (
                            <>
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs border ${STATUS_CLASS[t.status_anterior] ?? "bg-gray-800 text-gray-400 border-gray-700"}`}>{t.status_anterior}</span>
                              <ChevronRight className="h-3 w-3 text-gray-600" />
                            </>
                          )}
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs border font-medium ${STATUS_CLASS[t.status_novo] ?? "bg-gray-800 text-gray-400 border-gray-700"}`}>{t.status_novo}</span>
                        </div>
                        <p className="text-xs text-gray-500 font-mono">{formatDatetime(t.created_at)} · {t.usuario_nome}</p>
                        {t.comentario && (
                          <p className="text-sm text-gray-300 mt-2 bg-gray-800 rounded px-3 py-2 border border-gray-700">
                            {t.comentario}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="pagamentos" className="mt-4">
          <Card className="border-gray-800 bg-gray-900">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm text-gray-300 flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-gray-500" />Pagamentos
              </CardTitle>
              <Button size="sm" onClick={() => setAddPagOpen(true)} className="bg-orange-500 hover:bg-orange-400 text-white h-8">
                <Plus className="h-3.5 w-3.5 mr-1" />Adicionar
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-800">
                    <TableHead className="text-gray-400">Descrição</TableHead>
                    <TableHead className="text-gray-400 text-right">Valor</TableHead>
                    <TableHead className="text-gray-400">Vencimento</TableHead>
                    <TableHead className="text-gray-400">Status</TableHead>
                    <TableHead className="text-gray-400">Pagamento</TableHead>
                    <TableHead className="text-gray-400">Forma</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {occ.pagamentos?.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-gray-600">Nenhum pagamento cadastrado</TableCell></TableRow>
                  ) : occ.pagamentos?.map((p: any) => (
                    <TableRow key={p.id} className={`border-gray-800 hover:bg-gray-800/30 ${p.status === "Atrasado" ? "border-l-2 border-l-red-700" : ""}`}>
                      <TableCell className="text-gray-300">{p.descricao}</TableCell>
                      <TableCell className="font-semibold text-gray-200 tabular-nums text-right">{formatCurrency(p.valor)}</TableCell>
                      <TableCell className="text-gray-400 text-sm">{formatDate(p.data_vencimento)}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs border ${PAG_STATUS_CLASS[p.status] ?? ""}`}>{p.status}</span>
                      </TableCell>
                      <TableCell className="text-gray-400 text-sm">{p.data_pagamento ? formatDate(p.data_pagamento) : "—"}</TableCell>
                      <TableCell className="text-gray-400 text-sm">{p.forma_pagamento ?? "—"}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-600 hover:text-blue-400"
                          onClick={() => setEditPagData(p)}>
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* General Data Tab */}
        <TabsContent value="dados" className="mt-4">
          <Card className="border-gray-800 bg-gray-900">
            <CardContent className="pt-6 space-y-4">
              {occ.fornecedor && (
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">Dados do Fornecedor</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    <div><p className="text-xs text-gray-600">Razão Social</p><p className="text-sm text-gray-200">{occ.fornecedor.razao_social}</p></div>
                    <div><p className="text-xs text-gray-600">CNPJ</p><p className="text-sm text-gray-200 font-mono">{occ.fornecedor.cnpj}</p></div>
                    <div><p className="text-xs text-gray-600">E-mail</p><p className="text-sm text-gray-200">{occ.fornecedor.email ?? "—"}</p></div>
                    <div><p className="text-xs text-gray-600">Telefone</p><p className="text-sm text-gray-200">{occ.fornecedor.telefone ?? "—"}</p></div>
                    <div><p className="text-xs text-gray-600">Cidade/UF</p><p className="text-sm text-gray-200">{occ.fornecedor.cidade ? `${occ.fornecedor.cidade}/${occ.fornecedor.estado}` : "—"}</p></div>
                  </div>
                </div>
              )}
              <div className="border-t border-gray-800 pt-4">
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">Dados da OCC</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div><p className="text-xs text-gray-600">Número</p><p className="text-sm text-gray-200 font-mono">{occ.numero}</p></div>
                  <div><p className="text-xs text-gray-600">Prioridade</p><p className="text-sm text-gray-200">{occ.prioridade}</p></div>
                  <div><p className="text-xs text-gray-600">Data Criação</p><p className="text-sm text-gray-200">{formatDate(occ.created_at)}</p></div>
                  <div><p className="text-xs text-gray-600">Data Envio</p><p className="text-sm text-gray-200">{formatDate(occ.data_envio) ?? "—"}</p></div>
                  <div><p className="text-xs text-gray-600">Data Entrega Prev.</p><p className="text-sm text-gray-200">{formatDate(occ.data_entrega) ?? "—"}</p></div>
                  <div><p className="text-xs text-gray-600">Data Recebimento</p><p className="text-sm text-gray-200">{formatDate(occ.data_recebimento) ?? "—"}</p></div>
                  {occ.template_id && <div><p className="text-xs text-gray-600">Criado a partir de</p><p className="text-sm text-gray-400">Template #{occ.template_id}</p></div>}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Advance Status Dialog */}
      <Dialog open={statusOpen} onOpenChange={setStatusOpen}>
        <DialogContent className="bg-gray-900 border-gray-700">
          <DialogHeader><DialogTitle className="text-gray-100">Avançar Status da OCC</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-gray-800 rounded border border-gray-700">
              <span className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold border ${STATUS_CLASS[occ.status] ?? ""}`}>
                {occ.status}
              </span>
              <ChevronRight className="h-4 w-4 text-gray-500" />
              <span className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold border ${STATUS_CLASS[novoStatus] ?? ""}`}>
                {novoStatus}
              </span>
            </div>
            {STATUS_DESC[novoStatus] && (
              <p className="text-sm text-gray-400 bg-gray-800/50 px-3 py-2 rounded border border-gray-700/50">{STATUS_DESC[novoStatus]}</p>
            )}
            {nextStatuses.length > 1 && (
              <div>
                <Label className="text-gray-300">Selecionar Status</Label>
                <Select value={novoStatus} onValueChange={setNovoStatus}>
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    {nextStatuses.map(s => <SelectItem key={s} value={s} className="text-gray-200">{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label className="text-gray-300">Comentário (opcional)</Label>
              <Textarea value={comentario} onChange={e => setComentario(e.target.value)} rows={3}
                className="bg-gray-800 border-gray-700 text-gray-100"
                placeholder="Observações sobre a mudança de status..." />
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
              <Button variant="outline" onClick={() => setStatusOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
              <Button onClick={() => statusMutation.mutate({ status: novoStatus, comentario: comentario || undefined })}
                disabled={statusMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">
                {statusMutation.isPending ? "Aguarde..." : "Confirmar"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Item Dialog */}
      <Dialog open={addItemOpen} onOpenChange={(v) => { setAddItemOpen(v); if (!v) setSelectedMat(null); }}>
        <DialogContent className="bg-gray-900 border-gray-700">
          <DialogHeader><DialogTitle className="text-gray-100">Adicionar Item à OCC</DialogTitle></DialogHeader>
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
              <Select name="material_id" required onValueChange={(v) => {
                const mat = (materiais as any[]).find(m => m.id === parseInt(v));
                setSelectedMat(mat ?? null);
              }}>
                <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Selecione o material" /></SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700 max-h-60">
                  {(materiais as any[]).filter(m => m.ativo !== false).map((m: any) => (
                    <SelectItem key={m.id} value={String(m.id)} className="text-gray-200">
                      <span className="font-mono text-orange-400 mr-2">{m.codv2}</span>{m.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedMat && (
                <div className="mt-2 flex gap-3 text-xs text-gray-500 bg-gray-800/50 px-3 py-2 rounded border border-gray-700/50">
                  <span>Estoque: <span className={`font-semibold ${selectedMat.estoque_critico ? "text-red-400" : "text-gray-300"}`}>{selectedMat.estoque_atual} {selectedMat.unidade}</span></span>
                  <span>Mín: <span className="text-gray-400">{selectedMat.estoque_minimo} {selectedMat.unidade}</span></span>
                </div>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <Label className="text-gray-300">Quantidade *</Label>
                <Input name="quantidade" type="number" step="0.0001" min="0.0001" required className="bg-gray-800 border-gray-700 text-gray-100" />
              </div>
              <div>
                <Label className="text-gray-300">Unidade *</Label>
                <Select name="unidade" defaultValue={selectedMat?.unidade ?? "un"}>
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
              <Input name="preco_unitario" type="number" step="0.0001" min="0" className="bg-gray-800 border-gray-700 text-gray-100" placeholder="0,00" />
              <p className="text-xs text-gray-600 mt-1">Pode ser preenchido depois na etapa "Respondida"</p>
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
              <Button type="button" variant="outline" onClick={() => setAddItemOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
              <Button type="submit" disabled={addItemMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Adicionar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Item Dialog */}
      <Dialog open={!!editItemData} onOpenChange={(v) => { if (!v) setEditItemData(null); }}>
        <DialogContent className="bg-gray-900 border-gray-700">
          <DialogHeader><DialogTitle className="text-gray-100">Editar Item</DialogTitle></DialogHeader>
          {editItemData && (
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              editItemMutation.mutate({
                itemId: editItemData.id,
                payload: {
                  quantidade: parseFloat(fd.get("quantidade") as string),
                  preco_unitario: parseFloat(fd.get("preco_unitario") as string) || 0,
                  unidade: fd.get("unidade"),
                },
              });
            }} className="space-y-4">
              <div className="p-3 bg-gray-800 rounded border border-gray-700">
                <span className="font-mono text-orange-400 text-sm font-bold">{editItemData.codv2}</span>
                <span className="text-gray-300 text-sm ml-2">{editItemData.nome_material}</span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Label className="text-gray-300">Quantidade *</Label>
                  <Input name="quantidade" type="number" step="0.0001" min="0.0001" defaultValue={editItemData.quantidade} required className="bg-gray-800 border-gray-700 text-gray-100" />
                </div>
                <div>
                  <Label className="text-gray-300">Unidade</Label>
                  <Select name="unidade" defaultValue={editItemData.unidade}>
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
                <Input name="preco_unitario" type="number" step="0.0001" min="0" defaultValue={editItemData.preco_unitario} className="bg-gray-800 border-gray-700 text-gray-100" />
              </div>
              <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
                <Button type="button" variant="outline" onClick={() => setEditItemData(null)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
                <Button type="submit" disabled={editItemMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Salvar</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Payment Dialog */}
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
              <div><Label className="text-gray-300">Valor *</Label><Input name="valor" type="number" step="0.01" min="0.01" required className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div><Label className="text-gray-300">Vencimento *</Label><Input type="date" name="data_vencimento" required className="bg-gray-800 border-gray-700 text-gray-100" /></div>
            </div>
            <div>
              <Label className="text-gray-300">Forma de Pagamento</Label>
              <Select name="forma_pagamento">
                <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  {["Boleto", "PIX", "Transferência", "Cartão", "Cheque", "Dinheiro"].map(f => (
                    <SelectItem key={f} value={f} className="text-gray-200">{f}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
              <Button type="button" variant="outline" onClick={() => setAddPagOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
              <Button type="submit" disabled={addPagMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Adicionar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Payment Dialog */}
      <Dialog open={!!editPagData} onOpenChange={(v) => { if (!v) setEditPagData(null); }}>
        <DialogContent className="bg-gray-900 border-gray-700">
          <DialogHeader><DialogTitle className="text-gray-100">Editar Pagamento</DialogTitle></DialogHeader>
          {editPagData && (
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              editPagMutation.mutate({
                pagId: editPagData.id,
                payload: {
                  status: fd.get("status"),
                  data_pagamento: fd.get("data_pagamento") || undefined,
                  forma_pagamento: fd.get("forma_pagamento") || undefined,
                  observacoes: fd.get("observacoes") || undefined,
                },
              });
            }} className="space-y-4">
              <div className="p-3 bg-gray-800 rounded border border-gray-700 flex justify-between">
                <span className="text-gray-300">{editPagData.descricao}</span>
                <span className="font-semibold text-gray-200">{formatCurrency(editPagData.valor)}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-gray-300">Status</Label>
                  <Select name="status" defaultValue={editPagData.status}>
                    <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">
                      {["Pendente", "Pago", "Atrasado", "Cancelado"].map(s => (
                        <SelectItem key={s} value={s} className="text-gray-200">{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-gray-300">Data de Pagamento</Label>
                  <Input type="date" name="data_pagamento" className="bg-gray-800 border-gray-700 text-gray-100" />
                </div>
              </div>
              <div>
                <Label className="text-gray-300">Forma de Pagamento</Label>
                <Select name="forma_pagamento" defaultValue={editPagData.forma_pagamento ?? ""}>
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    {["Boleto", "PIX", "Transferência", "Cartão", "Cheque", "Dinheiro"].map(f => (
                      <SelectItem key={f} value={f} className="text-gray-200">{f}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
                <Button type="button" variant="outline" onClick={() => setEditPagData(null)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
                <Button type="submit" disabled={editPagMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Salvar</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
