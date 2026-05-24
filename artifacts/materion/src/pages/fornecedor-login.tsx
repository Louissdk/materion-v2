import { useState } from "react";
import { useLocation } from "wouter";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Truck, AlertCircle, Globe } from "lucide-react";

export default function FornecedorLogin() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [tokenInput, setTokenInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const t = tokenInput.trim();
    if (!t) { setError("Informe o token de acesso"); return; }

    setLoading(true);
    try {
      const r = await api.get(`/portal/publico/${t}`);
      if (r.data) {
        const base = import.meta.env.BASE_URL.replace(/\/$/, "");
        window.location.href = `${base}/portal/${t}`;
      }
    } catch {
      setError("Token inválido ou expirado. Verifique com a empresa que enviou o link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[hsl(222,47%,4%)]">
      <div className="w-full max-w-sm mx-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 shadow-2xl">
          <div className="flex flex-col items-center mb-8">
            <div className="w-14 h-14 bg-blue-600 rounded-xl mb-4 flex items-center justify-center shadow-lg shadow-blue-600/20">
              <Truck className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-xl font-bold text-white">Portal do Fornecedor</h1>
            <p className="text-sm text-gray-500 mt-1 text-center">Acesse com o token enviado pela empresa</p>
          </div>

          {error && (
            <div className="flex items-center gap-2 mb-4 p-3 bg-red-900/30 border border-red-800 rounded text-sm text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="token" className="text-gray-300 text-sm">Token de Acesso</Label>
              <Input
                id="token"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                required
                autoFocus
                className="mt-1 bg-gray-800 border-gray-700 text-gray-100 placeholder:text-gray-600 focus:border-blue-500 focus:ring-blue-500/20 font-mono"
                placeholder="Cole aqui o token de acesso..."
              />
              <p className="text-xs text-gray-600 mt-1">O token foi enviado por e-mail ou WhatsApp pela empresa compradora.</p>
            </div>
            <Button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold h-10"
              disabled={loading}
            >
              <Globe className="h-4 w-4 mr-2" />
              {loading ? "Verificando..." : "Acessar Portal"}
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-gray-800 text-center">
            <p className="text-xs text-gray-600">
              Usuário interno?{" "}
              <a href="/login" className="text-orange-400 hover:text-orange-300">Acesse o ERP aqui</a>
            </p>
          </div>
        </div>

        <p className="text-xs text-center text-gray-700 mt-4">MATERION ERP © {new Date().getFullYear()}</p>
      </div>
    </div>
  );
}
