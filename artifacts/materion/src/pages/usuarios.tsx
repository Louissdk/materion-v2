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
import { Switch } from "@/components/ui/switch";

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
          <h1 className="text-2xl font-bold text-gray-900">Usuários do Sistema</h1>
          <p className="text-sm text-gray-500 mt-1">{usuarios.length} usuários cadastrados</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditItem(null); }}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" />Novo Usuário</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editItem ? "Editar Usuário" : "Novo Usuário"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><Label>Nome *</Label><Input name="nome" required defaultValue={editItem?.nome} /></div>
              <div><Label>Username *</Label><Input name="username" required defaultValue={editItem?.username} /></div>
              <div><Label>{editItem ? "Nova Senha (deixe vazio para manter)" : "Senha *"}</Label><Input name="senha" type="password" required={!editItem} /></div>
              <div>
                <Label>Perfil *</Label>
                <Select name="perfil" defaultValue={editItem?.perfil ?? "Visualizador"} required>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PERFIS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2 border-t pt-3">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={salvarMutation.isPending}>Salvar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input className="pl-9" placeholder="Buscar por nome ou username..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuário</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Perfil</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Último Acesso</TableHead>
                <TableHead>Criado em</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-gray-500">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-gray-500">Nenhum usuário encontrado</TableCell></TableRow>
              ) : filtered.map((u: any) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                        {u.perfil === "Admin" ? <Shield className="h-4 w-4 text-blue-600" /> : <User className="h-4 w-4 text-blue-400" />}
                      </div>
                      <span className="font-medium">{u.nome}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm">{u.username}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${u.perfil === "Admin" ? "bg-purple-100 text-purple-700" : "bg-gray-100 text-gray-700"}`}>
                      {u.perfil}
                    </span>
                  </TableCell>
                  <TableCell>
                    {u.ativo
                      ? <span className="flex items-center gap-1 text-green-600 text-sm"><CheckCircle2 className="h-3.5 w-3.5" />Ativo</span>
                      : <span className="flex items-center gap-1 text-red-500 text-sm"><XCircle className="h-3.5 w-3.5" />Inativo</span>}
                  </TableCell>
                  <TableCell>{u.ultimo_login ? formatDate(u.ultimo_login) : "Nunca"}</TableCell>
                  <TableCell>{formatDate(u.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => { setEditItem(u); setOpen(true); }}><Edit className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => { if (confirm("Remover este usuário?")) deletarMutation.mutate(u.id); }}>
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
