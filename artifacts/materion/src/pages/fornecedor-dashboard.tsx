import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Truck, LogOut } from "lucide-react";

export default function FornecedorDashboard() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-[hsl(222,47%,4%)] flex flex-col items-center justify-center p-4">
      <div className="text-center">
        <div className="w-16 h-16 bg-blue-600 rounded-xl mb-4 flex items-center justify-center mx-auto">
          <Truck className="w-9 h-9 text-white" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Portal do Fornecedor</h1>
        <p className="text-gray-500 mb-6">Use o link tokenizado enviado pela empresa para acessar cotações específicas.</p>
        <Button onClick={() => setLocation("/fornecedor/login")} className="bg-blue-600 hover:bg-blue-500 text-white">
          <LogOut className="h-4 w-4 mr-2" />Inserir Token de Acesso
        </Button>
      </div>
    </div>
  );
}
