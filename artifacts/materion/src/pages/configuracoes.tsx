import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Building2, Settings, Save, Database } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Usuarios from "./usuarios";

export default function Configuracoes() {
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: empresa } = useQuery({
    queryKey: ["empresa"],
    queryFn: async () => {
      try {
        return (await api.get("/empresa")).data as any;
      } catch {
        return null;
      }
    },
  });

  const salvarEmpresaMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post("/empresa", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["empresa"] });
      toast({ title: "Configurações da empresa salvas" });
    },
    onError: () => toast({ title: "Erro ao salvar configurações", variant: "destructive" }),
  });

  function handleEmpresaSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload: Record<string, string> = {};
    fd.forEach((v, k) => { if (v) payload[k] = v as string; });
    salvarEmpresaMutation.mutate(payload);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-100">Configurações</h1>
        <p className="text-sm text-gray-500 mt-1">Empresa, usuários e preferências do sistema</p>
      </div>

      <Tabs defaultValue="empresa">
        <TabsList className="bg-gray-900 border border-gray-800">
          <TabsTrigger value="empresa" className="data-[state=active]:bg-gray-800">
            <Building2 className="h-4 w-4 mr-2" />Empresa
          </TabsTrigger>
          <TabsTrigger value="usuarios" className="data-[state=active]:bg-gray-800">
            Usuários
          </TabsTrigger>
          <TabsTrigger value="sistema" className="data-[state=active]:bg-gray-800">
            <Settings className="h-4 w-4 mr-2" />Sistema
          </TabsTrigger>
        </TabsList>

        <TabsContent value="empresa" className="mt-4">
          <Card className="border-gray-800 bg-gray-900 max-w-2xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-gray-300">Dados da Empresa</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleEmpresaSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label className="text-gray-300">Razão Social</Label><Input name="razao_social" defaultValue={empresa?.razao_social} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                  <div><Label className="text-gray-300">Nome Fantasia</Label><Input name="nome_fantasia" defaultValue={empresa?.nome_fantasia} placeholder="MATERION" className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label className="text-gray-300">CNPJ</Label><Input name="cnpj" defaultValue={empresa?.cnpj} className="bg-gray-800 border-gray-700 text-gray-100 font-mono" /></div>
                  <div><Label className="text-gray-300">Telefone</Label><Input name="telefone" defaultValue={empresa?.telefone} className="bg-gray-800 border-gray-700 text-gray-100 font-mono" /></div>
                </div>
                <div><Label className="text-gray-300">E-mail</Label><Input name="email" type="email" defaultValue={empresa?.email} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                <div><Label className="text-gray-300">Endereço</Label><Input name="endereco" defaultValue={empresa?.endereco} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2"><Label className="text-gray-300">Cidade</Label><Input name="cidade" defaultValue={empresa?.cidade} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                  <div><Label className="text-gray-300">UF</Label><Input name="estado" defaultValue={empresa?.estado} maxLength={2} className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                </div>
                <div><Label className="text-gray-300">Observações / Rodapé de Documentos</Label><Textarea name="rodape" rows={2} defaultValue={empresa?.rodape} placeholder="Texto para rodapé de PDFs e documentos..." className="bg-gray-800 border-gray-700 text-gray-100" /></div>
                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={salvarEmpresaMutation.isPending} className="bg-orange-500 hover:bg-orange-400 text-white">
                    <Save className="h-4 w-4 mr-2" />Salvar Configurações
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="usuarios" className="mt-4">
          <Usuarios />
        </TabsContent>

        <TabsContent value="sistema" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
            <Card className="border-gray-800 bg-gray-900">
              <CardContent className="pt-4">
                <div className="flex items-center gap-3 mb-3">
                  <Database className="h-5 w-5 text-orange-400" />
                  <p className="font-medium text-gray-200">Banco de Dados</p>
                </div>
                <p className="text-sm text-gray-500">PostgreSQL · Drizzle ORM</p>
                <p className="text-xs text-gray-600 mt-1">Schema atualizado automaticamente</p>
              </CardContent>
            </Card>
            <Card className="border-gray-800 bg-gray-900">
              <CardContent className="pt-4">
                <div className="flex items-center gap-3 mb-3">
                  <Settings className="h-5 w-5 text-orange-400" />
                  <p className="font-medium text-gray-200">Versão do Sistema</p>
                </div>
                <p className="text-sm text-gray-300 font-mono">MATERION ERP v1.0</p>
                <p className="text-xs text-gray-600 mt-1">React 18 + Express 5 + PostgreSQL</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
