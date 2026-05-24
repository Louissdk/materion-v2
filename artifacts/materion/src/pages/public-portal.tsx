import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api, formatDate, formatCurrency } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Truck, CheckCircle2, AlertCircle, Clock, Send, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function PublicPortal({ params }: { params: { token: string } }) {
  const token = params.token ?? "";
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [respondidoPor, setRespondidoPor] = useState("");
  const [email, setEmail] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [precos, setPrecos] = useState<Record<number, string>>({});

  const { data: portal, isLoading, isError } = useQuery({
    queryKey: ["portal-publico", token],
    queryFn: async () => (await api.get(`/portal/publico/${token}`)).data as any,
    enabled: !!token,
  });

  const responderMutation = useMutation({
    mutationFn: async () => (await api.post(`/portal/publico/${token}/responder`, {
      respondido_por_nome: respondidoPor || undefined,
      respondido_por_email: email || undefined,
      observacoes_fornecedor: observacoes || undefined,
      itens: portal?.itens?.map((item: any) => ({
        occ_item_id: item.id,
        preco_unitario: parseFloat(precos[item.id] ?? "0") || 0,
      })) ?? [],
    })).data,
    onSuccess: () => {
      setSubmitted(true);
      toast({ title: "Resposta enviada com sucesso!" });
    },
    onError: () => toast({ title: "Erro ao enviar resposta. Tente novamente.", variant: "destructive" }),
  });

  if (isLoading) return (
    <div className="min-h-screen bg-[hsl(222,47%,4%)] flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500">Carregando cotação...</p>
      </div>
    </div>
  );

  if (isError || !portal) return (
    <div className="min-h-screen bg-[hsl(222,47%,4%)] flex items-center justify-center">
      <div className="text-center max-w-sm">
        <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-gray-200 mb-2">Portal não encontrado</h2>
        <p className="text-gray-500 text-sm">Este link pode ter expirado ou ser inválido. Entre em contato com a empresa.</p>
      </div>
    </div>
  );

  const expirado = portal.validade_resposta && new Date(portal.validade_resposta) < new Date();
  const jaRespondido = portal.status === "Respondido" || portal.status === "Aprovado Internamente" || portal.status === "Reprovado Internamente";

  return (
    <div className="min-h-screen bg-[hsl(222,47%,4%)] py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-4 p-4 bg-gray-900 border border-gray-800 rounded-xl">
          <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center shrink-0">
            <Truck className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">Portal de Cotação — {portal.empresa_nome ?? "MATERION"}</h1>
            <p className="text-sm text-gray-500">{portal.titulo}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <Card className="border-gray-800 bg-gray-900">
            <CardContent className="pt-4">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Fornecedor</p>
              <p className="font-medium text-gray-200 text-sm">{portal.fornecedor_nome ?? "—"}</p>
            </CardContent>
          </Card>
          <Card className="border-gray-800 bg-gray-900">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="h-3.5 w-3.5 text-gray-500" />
                <p className="text-xs text-gray-500 uppercase tracking-wide">Validade</p>
              </div>
              <p className={`font-medium text-sm ${expirado ? "text-red-400" : "text-gray-200"}`}>
                {portal.validade_resposta ? formatDate(portal.validade_resposta) : "Sem limite"}
              </p>
            </CardContent>
          </Card>
          <Card className="border-gray-800 bg-gray-900">
            <CardContent className="pt-4">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Status</p>
              <p className="font-medium text-gray-200 text-sm">{portal.status}</p>
            </CardContent>
          </Card>
        </div>

        {portal.mensagem_fornecedor && (
          <Card className="border-blue-800/40 bg-blue-950/20">
            <CardContent className="pt-4">
              <p className="text-xs text-blue-400 uppercase tracking-wide font-semibold mb-2">Mensagem da Empresa</p>
              <p className="text-gray-300 text-sm whitespace-pre-wrap">{portal.mensagem_fornecedor}</p>
            </CardContent>
          </Card>
        )}

        <Card className="border-gray-800 bg-gray-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-gray-300 flex items-center gap-2">
              <Package className="h-4 w-4 text-orange-400" />
              Itens para Cotação
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="border-gray-800">
                  <TableHead className="text-gray-400">CODv2</TableHead>
                  <TableHead className="text-gray-400">Material</TableHead>
                  <TableHead className="text-gray-400">Quantidade</TableHead>
                  <TableHead className="text-gray-400">Unidade</TableHead>
                  {!jaRespondido && !expirado && !submitted && <TableHead className="text-gray-400">Seu Preço Unitário (R$)</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {portal.itens?.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center py-8 text-gray-600">Sem itens nesta cotação</TableCell></TableRow>
                ) : portal.itens?.map((item: any) => (
                  <TableRow key={item.id} className="border-gray-800">
                    <TableCell className="font-mono text-xs text-orange-400">{item.codv2}</TableCell>
                    <TableCell className="text-gray-300">{item.nome_material ?? item.descricao_item}</TableCell>
                    <TableCell className="text-gray-300 tabular-nums">{item.quantidade}</TableCell>
                    <TableCell className="text-gray-400">{item.unidade}</TableCell>
                    {!jaRespondido && !expirado && !submitted && (
                      <TableCell>
                        <Input
                          type="number"
                          step="0.0001"
                          min="0"
                          placeholder="0,00"
                          value={precos[item.id] ?? ""}
                          onChange={e => setPrecos(p => ({ ...p, [item.id]: e.target.value }))}
                          className="w-36 bg-gray-800 border-gray-700 text-gray-100 h-8 text-sm"
                        />
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {submitted || jaRespondido ? (
          <Card className="border-green-800/40 bg-green-950/20">
            <CardContent className="pt-6 pb-6 text-center">
              <CheckCircle2 className="h-10 w-10 text-green-400 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-green-300 mb-1">Cotação Enviada!</h3>
              <p className="text-gray-400 text-sm">Sua resposta foi recebida e está em análise pela equipe de compras.</p>
            </CardContent>
          </Card>
        ) : expirado ? (
          <Card className="border-red-800/40 bg-red-950/20">
            <CardContent className="pt-6 pb-6 text-center">
              <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-red-300 mb-1">Prazo Expirado</h3>
              <p className="text-gray-400 text-sm">O prazo para resposta desta cotação encerrou em {formatDate(portal.validade_resposta)}.</p>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-gray-800 bg-gray-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-gray-300">Sua Resposta</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label className="text-gray-300">Seu Nome</Label><Input value={respondidoPor} onChange={e => setRespondidoPor(e.target.value)} placeholder="Nome do responsável" className="bg-gray-800 border-gray-700 text-gray-100 mt-1" /></div>
                <div><Label className="text-gray-300">E-mail</Label><Input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="seu@email.com" className="bg-gray-800 border-gray-700 text-gray-100 mt-1" /></div>
              </div>
              <div><Label className="text-gray-300">Observações / Condições</Label><Textarea value={observacoes} onChange={e => setObservacoes(e.target.value)} rows={3} placeholder="Prazo de entrega, condições de pagamento, observações..." className="bg-gray-800 border-gray-700 text-gray-100 mt-1" /></div>
              <Button onClick={() => responderMutation.mutate()} disabled={responderMutation.isPending} className="w-full bg-orange-500 hover:bg-orange-400 text-white h-11 text-base font-semibold">
                <Send className="h-4 w-4 mr-2" />
                {responderMutation.isPending ? "Enviando..." : "Enviar Cotação"}
              </Button>
            </CardContent>
          </Card>
        )}

        <p className="text-center text-xs text-gray-700">MATERION ERP · Portal Seguro de Cotações</p>
      </div>
    </div>
  );
}
