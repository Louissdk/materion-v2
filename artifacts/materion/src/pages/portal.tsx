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
import { Plus, Search, Link as LinkIcon, Send, Eye, CheckCircle, XCircle, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const STATUS_CLASS: Record<string, string> = {
  "Aguardando Envio": "bg-gray-100 text-gray-600",
  "Enviado ao Fornecedor": "bg-blue-100 text-blue-700",
  Respondido: "bg-purple-100 text-purple-700",
  "Aprovado Internamente": "bg-green-100 text-green-700",
  "Reprovado Internamente": "bg-red-100 text-red-700",
  Expirado: "bg-slate-100 text-slate-500",
};

export default function Portal() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: portais = [], isLoading } = useQuery<any[]>({
    queryKey: ["portais"],
    queryFn: async () => (await api.get("/portal")).data,
  });

  const { data: fornecedores = [] } = useQuery<any[]>({
    queryKey: ["fornecedores-select"],
    queryFn: async () => (await api.get("/fornecedores")).data,
  });

  const { data: occs = [] } = useQuery<any[]>({
    queryKey: ["occs-select"],
    queryFn: async () => {
      const r = await api.get("/occs");
      return r.data.data ?? [];
    },
  });

  const criarMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post("/portal", payload)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["portais"] }); setOpen(false); toast({ title: "Portal criado" }); },
    onError: () => toast({ title: "Erro ao criar portal", variant: "destructive" }),
  });

  const enviarMutation = useMutation({
    mutationFn: async (id: number) => (await api.patch(`/portal/${id}/enviar`)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["portais"] }); toast({ title: "Portal enviado ao fornecedor" }); },
  });

  const aprovarMutation = useMutation({
    mutationFn: async ({ id, aprovado }: { id: number; aprovado: boolean }) => (await api.patch(`/portal/${id}/aprovar`, { aprovado })).data,
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["portais"] });
      toast({ title: vars.aprovado ? "Resposta aprovada" : "Resposta reprovada" });
    },
  });

  const filtered = portais.filter((p: any) =>
    p.fornecedor_nome?.toLowerCase().includes(search.toLowerCase()) ||
    p.occ_numero?.toLowerCase().includes(search.toLowerCase()) ||
    p.titulo?.toLowerCase().includes(search.toLowerCase())
  );

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    criarMutation.mutate({
      occ_id: parseInt(fd.get("occ_id") as string),
      fornecedor_id: parseInt(fd.get("fornecedor_id") as string),
      titulo: fd.get("titulo"),
      mensagem_fornecedor: fd.get("mensagem_fornecedor") || undefined,
      validade_resposta: fd.get("validade_resposta") ? new Date(fd.get("validade_resposta") as string) : undefined,
    });
  }

  function copyLink(token: string) {
    const url = `${window.location.origin}${import.meta.env.BASE_URL}portal/${token}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Link copiado para a área de transferência!" });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Portal do Fornecedor</h1>
          <p className="text-sm text-gray-500 mt-1">Links tokenizados para cotação e resposta</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" />Novo Portal</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Criar Portal de Cotação</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>OCC *</Label>
                <Select name="occ_id" required>
                  <SelectTrigger><SelectValue placeholder="Selecione a OCC" /></SelectTrigger>
                  <SelectContent>
                    {occs.map((o: any) => <SelectItem key={o.id} value={String(o.id)}>{o.numero} — {o.fornecedor_nome ?? "s/f"}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Fornecedor *</Label>
                <Select name="fornecedor_id" required>
                  <SelectTrigger><SelectValue placeholder="Selecione o fornecedor" /></SelectTrigger>
                  <SelectContent>
                    {fornecedores.map((f: any) => <SelectItem key={f.id} value={String(f.id)}>{f.razao_social}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Título *</Label><Input name="titulo" required placeholder="Ex: Cotação de materiais elétricos" /></div>
              <div><Label>Mensagem ao Fornecedor</Label><Textarea name="mensagem_fornecedor" rows={3} placeholder="Instruções ou informações para o fornecedor..." /></div>
              <div><Label>Validade da Resposta</Label><Input name="validade_resposta" type="datetime-local" /></div>
              <div className="flex justify-end gap-2 border-t pt-3">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={criarMutation.isPending}>Criar Portal</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input className="pl-9" placeholder="Buscar por fornecedor, OCC ou título..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Título</TableHead>
                <TableHead>OCC</TableHead>
                <TableHead>Fornecedor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Acessos</TableHead>
                <TableHead>Respondido em</TableHead>
                <TableHead>Criado</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-gray-500">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-gray-500">Nenhum portal criado</TableCell></TableRow>
              ) : filtered.map((p: any) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium max-w-40 truncate">{p.titulo}</TableCell>
                  <TableCell className="font-mono text-sm">{p.occ_numero ?? "—"}</TableCell>
                  <TableCell>{p.fornecedor_nome ?? "—"}</TableCell>
                  <TableCell><span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_CLASS[p.status] ?? "bg-gray-100"}`}>{p.status}</span></TableCell>
                  <TableCell>{p.acessos ?? 0}</TableCell>
                  <TableCell>{p.respondido_em ? formatDate(p.respondido_em) : "—"}</TableCell>
                  <TableCell>{formatDate(p.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" title="Copiar link" onClick={() => copyLink(p.token)}>
                        <LinkIcon className="h-4 w-4" />
                      </Button>
                      {p.status === "Aguardando Envio" && (
                        <Button variant="ghost" size="icon" title="Enviar ao fornecedor" onClick={() => enviarMutation.mutate(p.id)}>
                          <Send className="h-4 w-4 text-blue-500" />
                        </Button>
                      )}
                      {p.status === "Respondido" && (
                        <>
                          <Button variant="ghost" size="icon" title="Aprovar" onClick={() => aprovarMutation.mutate({ id: p.id, aprovado: true })}>
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          </Button>
                          <Button variant="ghost" size="icon" title="Reprovar" onClick={() => aprovarMutation.mutate({ id: p.id, aprovado: false })}>
                            <XCircle className="h-4 w-4 text-red-500" />
                          </Button>
                        </>
                      )}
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
