import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, formatDate } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Edit, Building2, CheckCircle2, XCircle, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Fornecedor {
  id: number; razao_social: string; cnpj: string; nome_fantasia?: string; email?: string;
  telefone?: string; cidade?: string; estado?: string; ativo: boolean; created_at: string;
}

export default function Fornecedores() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"todos" | "ativo" | "inativo">("todos");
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
    onError: (e: any) => toast({ title: e?.response?.data?.error ?? "Erro ao salvar", variant: "destructive" }),
  });

  const toggleAtivoMutation = useMutation({
    mutationFn: async ({ id, ativo }: { id: number; ativo: boolean }) =>
      (await api.patch(`/fornecedores/${id}`, { ativo })).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fornecedores"] }); },
  });

  const filtered = fornecedores.filter(f => {
    const matchSearch = f.razao_social.toLowerCase().includes(search.toLowerCase()) ||
      f.cnpj.includes(search) || (f.nome_fantasia ?? "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "todos" || (statusFilter === "ativo" ? f.ativo : !f.ativo);
    return matchSearch && matchStatus;
  });

  async function buscarCnpj(formRef: HTMLFormElement) {
    const cnpj = cnpjInput.replace(/\D/g, "");
    if (cnpj.length !== 14) { toast({ title: "CNPJ deve ter 14 dígitos", variant: "destructive" }); return; }
    setCnpjLoading(true);
    try {
      const r = await api.get(`/cnpj/${cnpj}`);
      const d = r.data;
      const set = (name: string, val: string) => {
        const el = formRef.elements.namedItem(name) as HTMLInputElement;
        if (el) el.value = val ?? "";
      };
      set("razao_social", d.razao_social);
      set("nome_fantasia", d.nome_fantasia);
      set("email", d.email);
      set("telefone", d.telefone);
      set("endereco", d.logradouro);
      set("numero", d.numero);
      set("bairro", d.bairro);
      set("cidade", d.municipio);
      set("estado", d.uf);
      set("cep", d.cep);
      toast({ title: "Dados do CNPJ preenchidos!" });
    } catch {
      toast({ title: "CNPJ não encontrado na Receita Federal", variant: "destructive" });
    } finally {
      setCnpjLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload: Record<string, string> = {};
    fd.forEach((v, k) => { if (v) payload[k] = v as string; });
    salvarMutation.mutate(payload);
  }

  function openEdit(f: Fornecedor) {
    setEditItem(f);
    setCnpjInput(f.cnpj);
    setOpen(true);
  }

  const ativos = fornecedores.filter(f => f.ativo).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Fornecedores</h1>
          <p className="text-sm text-gray-500 mt-1">{ativos} ativos de {fornecedores.length} cadastrados</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setEditItem(null); setCnpjInput(""); } }}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-400 text-white">
              <Plus className="h-4 w-4 mr-2" />Novo Fornecedor
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-gray-900 border-gray-700">
            <DialogHeader><DialogTitle className="text-gray-100">{editItem ? "Editar Fornecedor" : "Novo Fornecedor"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4" id="forn-form">
              <Tabs defaultValue="geral">
                <TabsList className="bg-gray-800 border border-gray-700">
                  <TabsTrigger value="geral" className="data-[state=active]:bg-gray-700">Geral</TabsTrigger>
                  <TabsTrigger value="endereco" className="data-[state=active]:bg-gray-700">Endereço</TabsTrigger>
                  <TabsTrigger value="contato" className="data-[state=active]:bg-gray-700">Contato</TabsTrigger>
                </TabsList>
                <TabsContent value="geral" className="space-y-3 mt-4">
                  <div>
                    <Label className="text-gray-300">CNPJ *</Label>
                    <div className="flex gap-2">
                      <Input name="cnpj" placeholder="00.000.000/0000-00" required defaultValue={editItem?.cnpj}
                        onChange={e => setCnpjInput(e.target.value)}
                        className="bg-gray-800 border-gray-700 text-gray-100 font-mono" />
                      <Button type="button" variant="outline" disabled={cnpjLoading} onClick={() => buscarCnpj(document.getElementById("forn-form") as HTMLFormElement)}
                        className="border-gray-600 text-gray-300 hover:bg-gray-700 shrink-0">
                        <RefreshCw className={`h-4 w-4 mr-1 ${cnpjLoading ? "animate-spin" : ""}`} />
                        {cnpjLoading ? "Buscando..." : "Buscar"}
                      </Button>
                    </div>
                  </div>
                  <div><Label className="text-gray-300">Razão Social *</Label><Input name="razao_social" required defaultValue={editItem?.razao_social} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                  <div><Label className="text-gray-300">Nome Fantasia</Label><Input name="nome_fantasia" defaultValue={editItem?.nome_fantasia} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                </TabsContent>
                <TabsContent value="endereco" className="space-y-3 mt-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2"><Label className="text-gray-300">Logradouro</Label><Input name="endereco" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                    <div><Label className="text-gray-300">Número</Label><Input name="numero" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                  </div>
                  <div><Label className="text-gray-300">Bairro</Label><Input name="bairro" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2"><Label className="text-gray-300">Cidade</Label><Input name="cidade" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                    <div><Label className="text-gray-300">UF</Label><Input name="estado" maxLength={2} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                  </div>
                  <div><Label className="text-gray-300">CEP</Label><Input name="cep" className="bg-gray-800 border-gray-700 text-gray-100 font-mono" /></div>
                </TabsContent>
                <TabsContent value="contato" className="space-y-3 mt-4">
                  <div><Label className="text-gray-300">E-mail</Label><Input name="email" type="email" defaultValue={editItem?.email} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                  <div><Label className="text-gray-300">Telefone</Label><Input name="telefone" defaultValue={editItem?.telefone} className="bg-gray-800 border-gray-700 text-gray-100 font-mono" /></div>
                  <div><Label className="text-gray-300">WhatsApp</Label><Input name="whatsapp" className="bg-gray-800 border-gray-700 text-gray-100 font-mono" /></div>
                </TabsContent>
              </Tabs>
              <div className="flex justify-end gap-2 pt-2 border-t border-gray-700">
                <Button type="button" variant="outline" onClick={() => setOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-800">Cancelar</Button>
                <Button type="submit" disabled={salvarMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">Salvar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          <Input className="pl-9 bg-gray-900 border-gray-700 text-gray-100 placeholder:text-gray-600" placeholder="Buscar por razão social, CNPJ ou nome fantasia..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex rounded border border-gray-700 overflow-hidden">
          {(["todos", "ativo", "inativo"] as const).map(s => (
            <button key={s} onClick={() => setStatusFilter(s)} className={`px-3 py-2 text-sm transition-colors ${statusFilter === s ? "bg-gray-700 text-gray-100" : "text-gray-500 hover:bg-gray-800"}`}>
              {s === "todos" ? "Todos" : s === "ativo" ? "Ativos" : "Inativos"}
            </button>
          ))}
        </div>
      </div>

      <Card className="border-gray-800 bg-gray-900">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-800">
                <TableHead className="text-gray-400">Razão Social / Fantasia</TableHead>
                <TableHead className="text-gray-400">CNPJ</TableHead>
                <TableHead className="text-gray-400">Cidade/UF</TableHead>
                <TableHead className="text-gray-400">E-mail</TableHead>
                <TableHead className="text-gray-400">Status</TableHead>
                <TableHead className="text-gray-400">Cadastro</TableHead>
                <TableHead className="text-right text-gray-400">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12 text-gray-600">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12 text-gray-600">Nenhum fornecedor encontrado</TableCell></TableRow>
              ) : filtered.map(f => (
                <TableRow key={f.id} className={`border-gray-800 hover:bg-gray-800/30 ${!f.ativo ? "opacity-60" : ""}`}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-gray-600 shrink-0" />
                      <div>
                        <p className="font-medium text-gray-200">{f.razao_social}</p>
                        {f.nome_fantasia && <p className="text-xs text-gray-500">{f.nome_fantasia}</p>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm text-gray-300">{f.cnpj}</TableCell>
                  <TableCell className="text-gray-400">{f.cidade ? `${f.cidade}/${f.estado}` : "—"}</TableCell>
                  <TableCell className="text-sm text-gray-400">{f.email ?? "—"}</TableCell>
                  <TableCell>
                    {f.ativo
                      ? <span className="flex items-center gap-1 text-green-400 text-sm"><CheckCircle2 className="h-3.5 w-3.5" />Ativo</span>
                      : <span className="flex items-center gap-1 text-red-400 text-sm"><XCircle className="h-3.5 w-3.5" />Inativo</span>}
                  </TableCell>
                  <TableCell className="text-gray-500 text-sm">{formatDate(f.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-gray-200 hover:bg-gray-800" onClick={() => openEdit(f)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className={`h-8 w-8 hover:bg-gray-800 ${f.ativo ? "text-gray-600 hover:text-red-400" : "text-gray-600 hover:text-green-400"}`}
                        onClick={() => toggleAtivoMutation.mutate({ id: f.id, ativo: !f.ativo })}
                        title={f.ativo ? "Desativar" : "Ativar"}>
                        {f.ativo ? <XCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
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
