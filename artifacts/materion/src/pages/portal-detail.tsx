import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, formatDate, formatDatetime } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Link as LinkIcon, Send, CheckCircle, XCircle, Globe, Clock, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

const STATUS_CLASS: Record<string, string> = {
  "Aguardando Envio": "bg-gray-800 text-gray-400 border-gray-700",
  "Enviado ao Fornecedor": "bg-blue-950 text-blue-300 border-blue-800",
  Respondido: "bg-purple-950 text-purple-300 border-purple-800",
  "Aprovado Internamente": "bg-green-950 text-green-300 border-green-800",
  "Reprovado Internamente": "bg-red-950 text-red-300 border-red-800",
  Expirado: "bg-slate-900 text-slate-500 border-slate-700",
};

export default function PortalDetail({ params }: { params: { id: string } }) {
  const id = parseInt(params.id ?? "");
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: portal, isLoading, isError } = useQuery({
    queryKey: ["portal", id],
    queryFn: async () => (await api.get(`/portal/${id}`)).data as any,
    enabled: !isNaN(id),
  });

  const enviarMutation = useMutation({
    mutationFn: async () => (await api.patch(`/portal/${id}/enviar`)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["portal", id] }); toast({ title: "Portal enviado ao fornecedor" }); },
  });

  const aprovarMutation = useMutation({
    mutationFn: async (aprovado: boolean) => (await api.patch(`/portal/${id}/aprovar`, { aprovado })).data,
    onSuccess: (_, aprovado) => { qc.invalidateQueries({ queryKey: ["portal", id] }); toast({ title: aprovado ? "Resposta aprovada" : "Resposta reprovada" }); },
  });

  function copyLink(token: string) {
    const base = import.meta.env.BASE_URL.replace(/\/$/, "");
    const url = `${window.location.origin}${base}/portal/${token}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Link público copiado!" });
  }

  function openPublicPortal(token: string) {
    const base = import.meta.env.BASE_URL.replace(/\/$/, "");
    window.open(`${window.location.origin}${base}/portal/${token}`, "_blank");
  }

  if (isLoading) return (
    <div className="space-y-4">
      <div className="h-8 w-64 bg-gray-800 rounded animate-pulse" />
      <div className="h-48 bg-gray-800 rounded animate-pulse" />
    </div>
  );

  if (isError || !portal) return (
    <div className="text-center py-20">
      <p className="text-gray-500 mb-4">Portal não encontrado</p>
      <Link href="/app/portal"><Button variant="outline" className="border-gray-700 text-gray-300"><ArrowLeft className="h-4 w-4 mr-2" />Voltar</Button></Link>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/app/portal">
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-200 hover:bg-gray-800">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-gray-100">{portal.titulo}</h1>
              <span className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold border ${STATUS_CLASS[portal.status] ?? ""}`}>
                {portal.status}
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-0.5 font-mono">{portal.occ_numero ?? "—"} · {portal.fornecedor_nome ?? "—"}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => copyLink(portal.token)} className="border-gray-600 text-gray-300 hover:bg-gray-800">
            <LinkIcon className="h-4 w-4 mr-2" />Copiar Link
          </Button>
          <Button variant="outline" size="sm" onClick={() => openPublicPortal(portal.token)} className="border-gray-600 text-gray-300 hover:bg-gray-800">
            <Globe className="h-4 w-4 mr-2" />Abrir Portal Público
          </Button>
          {portal.status === "Aguardando Envio" && (
            <Button size="sm" onClick={() => enviarMutation.mutate()} disabled={enviarMutation.isPending} className="bg-blue-600 hover:bg-blue-500 text-white">
              <Send className="h-4 w-4 mr-2" />Enviar ao Fornecedor
            </Button>
          )}
          {portal.status === "Respondido" && (
            <>
              <Button size="sm" onClick={() => aprovarMutation.mutate(true)} className="bg-green-700 hover:bg-green-600 text-white">
                <CheckCircle className="h-4 w-4 mr-2" />Aprovar
              </Button>
              <Button size="sm" variant="outline" onClick={() => aprovarMutation.mutate(false)} className="border-red-800 text-red-400 hover:bg-red-950">
                <XCircle className="h-4 w-4 mr-2" />Reprovar
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-gray-800 bg-gray-900">
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Fornecedor</p>
            <p className="font-medium text-gray-200 text-sm">{portal.fornecedor_nome ?? "—"}</p>
          </CardContent>
        </Card>
        <Card className="border-gray-800 bg-gray-900">
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Acessos</p>
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-gray-500" />
              <p className="font-bold text-gray-200">{portal.acessos ?? 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-gray-800 bg-gray-900">
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Validade</p>
            <p className="font-medium text-gray-200 text-sm">{portal.validade_resposta ? formatDate(portal.validade_resposta) : "Sem limite"}</p>
          </CardContent>
        </Card>
        <Card className="border-gray-800 bg-gray-900">
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Respondido em</p>
            <p className="font-medium text-gray-200 text-sm">{portal.respondido_em ? formatDate(portal.respondido_em) : "—"}</p>
          </CardContent>
        </Card>
      </div>

      {portal.mensagem_fornecedor && (
        <Card className="border-gray-800 bg-gray-900">
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Mensagem ao Fornecedor</p>
            <p className="text-gray-300 text-sm whitespace-pre-wrap">{portal.mensagem_fornecedor}</p>
          </CardContent>
        </Card>
      )}

      <Card className="border-gray-800 bg-gray-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-gray-300">Itens da Cotação</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-800">
                <TableHead className="text-gray-400">CODv2</TableHead>
                <TableHead className="text-gray-400">Descrição</TableHead>
                <TableHead className="text-gray-400">Quantidade</TableHead>
                <TableHead className="text-gray-400">Unidade</TableHead>
                <TableHead className="text-gray-400">Preço Cotado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!portal.itens || portal.itens.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-gray-600">Sem itens vinculados a esta cotação</TableCell></TableRow>
              ) : portal.itens.map((item: any) => (
                <TableRow key={item.id} className="border-gray-800 hover:bg-gray-800/30">
                  <TableCell className="font-mono text-xs text-orange-400">{item.codv2}</TableCell>
                  <TableCell className="text-gray-300">{item.nome_material ?? item.descricao}</TableCell>
                  <TableCell className="text-gray-300 tabular-nums">{item.quantidade}</TableCell>
                  <TableCell className="text-gray-400">{item.unidade}</TableCell>
                  <TableCell className="text-gray-500">—</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border-gray-800 bg-gray-900">
        <CardContent className="pt-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Link Público (Fornecedor)</p>
          <div className="flex items-center gap-2 bg-gray-800 rounded border border-gray-700 px-3 py-2">
            <Globe className="h-4 w-4 text-gray-500 shrink-0" />
            <code className="text-xs text-gray-300 flex-1 font-mono truncate">
              {window.location.origin}{import.meta.env.BASE_URL}portal/{portal.token}
            </code>
            <button onClick={() => copyLink(portal.token)} className="text-orange-400 hover:text-orange-300 text-xs shrink-0 font-medium">Copiar</button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
