import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, formatDate } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Edit, Trash2, User, Shield, CheckCircle2, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PERFIS = ["Admin", "Gestor", "Comprador", "Almoxarife", "Solicitante", "Financeiro", "Visualizador"];

export default function Usuarios() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editItem, setEditItem] = useState<any | null>(null);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: usuarios = [], isLoading } = useQuery<any[]>({
    queryKey: ["usuarios"],
    queryFn: async () => (await api.get("/usuarios")).data,
  });

  const salvarMutation = useMutation({
    mutationFn: async (payload: any) => editItem
      ? (await api.patch(`/usuarios/${editItem.id}`, payload)).data
      : (await api.post("/usuarios", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["usuarios"] });
      setOpen(false); setEditItem(null);
      toast({ title: editItem ? "Usuário atualizado" : "Usuário criado" });
    },
    onError: (e: any) => toast({ title: e?.response?.data?.error ?? "Erro ao salvar", variant: "destructive" }),
  });

  const deletarMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/usuarios/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["usuarios"] }); toast({ title: "Usuário removido" }); },
  });

  const filtered = usuarios.filter((u: any) =>
    u.nome.toLowerCase().includes(search.toLowerCase()) ||
    u.username.toLowerCase().includes(search.toLowerCase())
  );

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload: any = { nome: fd.get("nome"), username: fd.get("username"), perfil: fd.get("perfil") };
    const senha = fd.get("senha") as string;
    if (senha) payload["senha"] = senha;
    salvarMutation.mutate(payload);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Usuários do Sistema</h1>
          <p className="text-sm text-gray-500 mt-1">{usuarios.length} usuários cadastrados</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditItem(null); }}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-400 text-white"><Plus className="h-4 w-4 mr-2" />Novo Usuário</Button>
          </DialogTrigger>
          <DialogContent className="bg-gray-900 border-gray-700">
            <DialogHeader><DialogTitle className="text-gray-100">{editItem ? "Editar Usuário" : "Novo Usuário"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><Label className="text-gray-300">Nome *</Label><Input name="nome" required defaultValue={editItem?.nome} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div><Label className="text-gray-300">Username *</Label><Input name="username" required defaultValue={editItem?.username} className="bg-gray-800 border-gray-700 text-gray-100 font-mono" /></div>
              <div><Label className="text-gray-300">{editItem ? "Nova Senha (deixe vazio para manter)" : "Senha *"}</Label><Input name="senha" type="password" required={!editItem} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
              <div>
                <Label className="text-gray-300">Perfil *</Label>
                <Select name="perfil" defaultValue={editItem?.perfil ?? "Visualizador"} required>
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-100"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">{PERFIS.map(p => <SelectItem key={p} value={p} className="text-gray-200">{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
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
        <Input className="pl-9 bg-gray-900 border-gray-700 text-gray-100 placeholder:text-gray-600" placeholder="Buscar por nome ou username..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <Card className="border-gray-800 bg-gray-900">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-800">
                <TableHead className="text-gray-400">Usuário</TableHead>
                <TableHead className="text-gray-400">Username</TableHead>
                <TableHead className="text-gray-400">Perfil</TableHead>
                <TableHead className="text-gray-400">Status</TableHead>
                <TableHead className="text-gray-400">Último Acesso</TableHead>
                <TableHead className="text-gray-400">Criado em</TableHead>
                <TableHead className="text-right text-gray-400">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12 text-gray-600">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12 text-gray-600">Nenhum usuário encontrado</TableCell></TableRow>
              ) : filtered.map((u: any) => (
                <TableRow key={u.id} className="border-gray-800 hover:bg-gray-800/30">
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center">
                        {u.perfil === "Admin" ? <Shield className="h-4 w-4 text-orange-400" /> : <User className="h-4 w-4 text-gray-400" />}
                      </div>
                      <span className="font-medium text-gray-200">{u.nome}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm text-gray-400">{u.username}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${u.perfil === "Admin" ? "bg-orange-950 text-orange-300 border-orange-800" : "bg-gray-800 text-gray-400 border-gray-700"}`}>
                      {u.perfil}
                    </span>
                  </TableCell>
                  <TableCell>
                    {u.ativo
                      ? <span className="flex items-center gap-1 text-green-400 text-sm"><CheckCircle2 className="h-3.5 w-3.5" />Ativo</span>
                      : <span className="flex items-center gap-1 text-red-400 text-sm"><XCircle className="h-3.5 w-3.5" />Inativo</span>}
                  </TableCell>
                  <TableCell className="text-gray-500 text-sm">{u.ultimo_login ? formatDate(u.ultimo_login) : "Nunca"}</TableCell>
                  <TableCell className="text-gray-500 text-sm">{formatDate(u.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-gray-200 hover:bg-gray-800" onClick={() => { setEditItem(u); setOpen(true); }}><Edit className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-600 hover:text-red-400 hover:bg-gray-800" onClick={() => { if (confirm("Remover este usuário?")) deletarMutation.mutate(u.id); }}>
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
