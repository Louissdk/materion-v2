import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, formatDate } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Eye, Edit, Trash2, Building2, CheckCircle2, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Fornecedor {
  id: number; razao_social: string; cnpj: string; nome_fantasia?: string; email?: string;
  telefone?: string; cidade?: string; uf?: string; ativo: boolean; created_at: string;
}

export default function Fornecedores() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editItem, setEditItem] = useState<Fornecedor | null>(null);
  const [cnpjInput, setCnpjInput] = useState("");
  const [cnpjLoading, setCnpjLoading] = useState(false);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: fornecedores = [], isLoading } = useQuery<Fornecedor[]>({
    queryKey: ["fornecedores"],
    queryFn: async () => (await api.get("/fornecedores")).data,
  });

  const salvarMutation = useMutation({
    mutationFn: async (payload: any) => editItem
      ? (await api.patch(`/fornecedores/${editItem.id}`, payload)).data
      : (await api.post("/fornecedores", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fornecedores"] });
      setOpen(false); setEditItem(null);
      toast({ title: editItem ? "Fornecedor atualizado" : "Fornecedor cadastrado" });
    },
    onError: () => toast({ title: "Erro ao salvar", variant: "destructive" }),
  });

  const deletarMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/fornecedores/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fornecedores"] }); toast({ title: "Fornecedor desativado" }); },
  });

  const filtered = fornecedores.filter(f =>
    f.razao_social.toLowerCase().includes(search.toLowerCase()) ||
    f.cnpj.includes(search) ||
    (f.nome_fantasia ?? "").toLowerCase().includes(search.toLowerCase())
  );

  async function buscarCnpj(formRef: HTMLFormElement) {
    const cnpj = cnpjInput.replace(/\D/g, "");
    if (cnpj.length !== 14) return;
    setCnpjLoading(true);
    try {
      const r = await api.get(`/cnpj/${cnpj}`);
      const d = r.data;
      (formRef.elements.namedItem("razao_social") as HTMLInputElement).value = d.razao_social ?? "";
      (formRef.elements.namedItem("nome_fantasia") as HTMLInputElement).value = d.nome_fantasia ?? "";
      (formRef.elements.namedItem("email") as HTMLInputElement).value = d.email ?? "";
      (formRef.elements.namedItem("telefone") as HTMLInputElement).value = d.telefone ?? "";
      (formRef.elements.namedItem("logradouro") as HTMLInputElement).value = d.logradouro ?? "";
      (formRef.elements.namedItem("numero_end") as HTMLInputElement).value = d.numero ?? "";
      (formRef.elements.namedItem("bairro") as HTMLInputElement).value = d.bairro ?? "";
      (formRef.elements.namedItem("cidade") as HTMLInputElement).value = d.municipio ?? "";
      (formRef.elements.namedItem("uf") as HTMLInputElement).value = d.uf ?? "";
      (formRef.elements.namedItem("cep") as HTMLInputElement).value = d.cep ?? "";
      toast({ title: "CNPJ encontrado!" });
    } catch {
      toast({ title: "CNPJ não encontrado", variant: "destructive" });
    } finally {
      setCnpjLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload: any = {};
    fd.forEach((v, k) => { if (v) payload[k] = v; });
    if (payload.numero_end) { payload.numero = payload.numero_end; delete payload.numero_end; }
    salvarMutation.mutate(payload);
  }

  function openEdit(f: Fornecedor) { setEditItem(f); setOpen(true); }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fornecedores</h1>
          <p className="text-sm text-gray-500 mt-1">{fornecedores.length} fornecedores cadastrados</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditItem(null); }}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />Novo Fornecedor</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{editItem ? "Editar Fornecedor" : "Novo Fornecedor"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4" id="forn-form">
              <Tabs defaultValue="geral">
                <TabsList><TabsTrigger value="geral">Geral</TabsTrigger><TabsTrigger value="endereco">Endereço</TabsTrigger><TabsTrigger value="contato">Contato</TabsTrigger></TabsList>
                <TabsContent value="geral" className="space-y-3">
                  <div>
                    <Label>CNPJ *</Label>
                    <div className="flex gap-2">
                      <Input name="cnpj" placeholder="00.000.000/0000-00" required defaultValue={editItem?.cnpj}
                        onChange={e => setCnpjInput(e.target.value)} />
                      <Button type="button" variant="outline" disabled={cnpjLoading}
                        onClick={() => buscarCnpj(document.getElementById("forn-form") as HTMLFormElement)}>
                        {cnpjLoading ? "..." : "Buscar"}
                      </Button>
                    </div>
                  </div>
                  <div><Label>Razão Social *</Label><Input name="razao_social" required defaultValue={editItem?.razao_social} /></div>
                  <div><Label>Nome Fantasia</Label><Input name="nome_fantasia" defaultValue={editItem?.nome_fantasia} /></div>
                </TabsContent>
                <TabsContent value="endereco" className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2"><Label>Logradouro</Label><Input name="logradouro" /></div>
                    <div><Label>Número</Label><Input name="numero_end" /></div>
                  </div>
                  <div><Label>Bairro</Label><Input name="bairro" /></div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2"><Label>Cidade</Label><Input name="cidade" /></div>
                    <div><Label>UF</Label><Input name="uf" maxLength={2} /></div>
                  </div>
                  <div><Label>CEP</Label><Input name="cep" /></div>
                </TabsContent>
                <TabsContent value="contato" className="space-y-3">
                  <div><Label>E-mail</Label><Input name="email" type="email" defaultValue={editItem?.email} /></div>
                  <div><Label>Telefone</Label><Input name="telefone" defaultValue={editItem?.telefone} /></div>
                </TabsContent>
              </Tabs>
              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={salvarMutation.isPending}>Salvar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input className="pl-9" placeholder="Buscar por razão social, CNPJ ou nome fantasia..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Razão Social / Fantasia</TableHead>
                <TableHead>CNPJ</TableHead>
                <TableHead>Cidade/UF</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Cadastro</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-gray-500">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-gray-500">Nenhum fornecedor encontrado</TableCell></TableRow>
              ) : filtered.map(f => (
                <TableRow key={f.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-gray-400 shrink-0" />
                      <div>
                        <p className="font-medium">{f.razao_social}</p>
                        {f.nome_fantasia && <p className="text-xs text-gray-500">{f.nome_fantasia}</p>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm">{f.cnpj}</TableCell>
                  <TableCell>{f.cidade ? `${f.cidade}/${f.uf}` : "—"}</TableCell>
                  <TableCell className="text-sm">{f.email ?? "—"}</TableCell>
                  <TableCell>
                    {f.ativo
                      ? <span className="flex items-center gap-1 text-green-600 text-sm"><CheckCircle2 className="h-3.5 w-3.5" />Ativo</span>
                      : <span className="flex items-center gap-1 text-red-500 text-sm"><XCircle className="h-3.5 w-3.5" />Inativo</span>}
                  </TableCell>
                  <TableCell>{formatDate(f.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(f)}><Edit className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => { if (confirm("Desativar este fornecedor?")) deletarMutation.mutate(f.id); }}>
                        <Trash2 className="h-4 w-4 text-red-500" />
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
