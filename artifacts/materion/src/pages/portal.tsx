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
import { Plus, Search, Link as LinkIcon, Send, CheckCircle, XCircle, Eye } from "lucide-react";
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

  const { data: occsData } = useQuery({
    queryKey: ["occs-select"],
    queryFn: async () => {
      const r = await api.get("/occs");
      return (r.data.data ?? []) as any[];
    },
  });
  const occs = occsData ?? [];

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
          <h1 className="text-2xl font-bold text-gray-100">Portal do Fornecedor</h1>
          <p className="text-sm text-gray-500 mt-1">Links tokenizados para cotação e resposta</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-400 text-white"><Plus className="h-4 w-4 mr-2" />Novo Portal</Button>
          </DialogTrigger>
          <DialogContent className="bg-gray-900 border-gray-700">
            <DialogHeader><DialogTitle className="text-gray-100">Criar Portal de Cotação</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="text-gray-300">OCC *</Label>
                <Select name="occ_id" required>
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Selecione a OCC" /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    {occs.map((o: any) => <SelectItem key={o.id} value={String(o.id)} className="text-gray-200">{o.numero} — {o.fornecedor_nome ?? "s/f"}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-gray-300">Fornecedor *</Label>
                <Select name="fornecedor_id" required>
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue placeholder="Selecione o fornecedor" /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    {(fornecedores as any[]).map((f: any) => <SelectItem key={f.id} value={String(f.id)} className="text-gray-200">{f.razao_social}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label className="text-gray-300">Título *</Label><Input name="titulo" required placeholder="Ex: Cotação de materiais elétricos" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div><Label className="text-gray-300">Mensagem ao Fornecedor</Label><Textarea name="mensagem_fornecedor" rows={3} placeholder="Instruções ou informações para o fornecedor..." className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div><Label className="text-gray-300">Validade da Resposta</Label><Input name="validade_resposta" type="datetime-local" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div className="flex justify-end gap-2 border-t border-gray-700 pt-3">
                <Button type="button" variant="outline" onClick={() => setOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
                <Button type="submit" disabled={criarMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Criar Portal</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
        <Input className="pl-9 bg-gray-900 border-gray-700 text-gray-100 placeholder:text-gray-600" placeholder="Buscar por fornecedor, OCC ou título..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <Card className="border-gray-800 bg-gray-900">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-800">
                <TableHead className="text-gray-400">Título</TableHead>
                <TableHead className="text-gray-400">OCC</TableHead>
                <TableHead className="text-gray-400">Fornecedor</TableHead>
                <TableHead className="text-gray-400">Status</TableHead>
                <TableHead className="text-gray-400">Acessos</TableHead>
                <TableHead className="text-gray-400">Respondido em</TableHead>
                <TableHead className="text-gray-400">Criado</TableHead>
                <TableHead className="text-right text-gray-400">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-gray-600">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-gray-600">Nenhum portal criado</TableCell></TableRow>
              ) : filtered.map((p: any) => (
                <TableRow key={p.id} className="border-gray-800 hover:bg-gray-800/30">
                  <TableCell className="font-medium max-w-40 truncate text-gray-200">{p.titulo}</TableCell>
                  <TableCell className="font-mono text-sm text-orange-400">{p.occ_numero ?? "—"}</TableCell>
                  <TableCell className="text-gray-300">{p.fornecedor_nome ?? "—"}</TableCell>
                  <TableCell><span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${STATUS_CLASS[p.status] ?? ""}`}>{p.status}</span></TableCell>
                  <TableCell className="text-gray-400">{p.acessos ?? 0}</TableCell>
                  <TableCell className="text-gray-500 text-sm">{p.respondido_em ? formatDate(p.respondido_em) : "—"}</TableCell>
                  <TableCell className="text-gray-500 text-sm">{formatDate(p.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Link href={`/app/portal/${p.id}`}>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-gray-200 hover:bg-gray-800">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-gray-200 hover:bg-gray-800" title="Copiar link" onClick={() => copyLink(p.token)}>
                        <LinkIcon className="h-4 w-4" />
                      </Button>
                      {p.status === "Aguardando Envio" && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-blue-400 hover:bg-gray-800" title="Enviar ao fornecedor" onClick={() => enviarMutation.mutate(p.id)}>
                          <Send className="h-4 w-4" />
                        </Button>
                      )}
                      {p.status === "Respondido" && (
                        <>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-green-400 hover:bg-gray-800" title="Aprovar" onClick={() => aprovarMutation.mutate({ id: p.id, aprovado: true })}>
                            <CheckCircle className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-red-400 hover:bg-gray-800" title="Reprovar" onClick={() => aprovarMutation.mutate({ id: p.id, aprovado: false })}>
                            <XCircle className="h-4 w-4" />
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
