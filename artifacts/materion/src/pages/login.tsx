import { useState } from "react";
import { useLocation } from "wouter";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Factory, AlertCircle, Eye, EyeOff } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { username, password });
      localStorage.setItem("materion_token", data.token);
      setLocation("/app/dashboard");
    } catch (err: any) {
      const msg = err?.response?.data?.error ?? "Usuário ou senha incorretos";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[hsl(222,47%,4%)]">
      <div className="w-full max-w-sm mx-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 shadow-2xl">
          <div className="flex flex-col items-center mb-8">
            <div className="w-14 h-14 bg-orange-500 rounded-xl mb-4 flex items-center justify-center shadow-lg shadow-orange-500/20">
              <Factory className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-widest text-white">MATERION</h1>
            <p className="text-sm text-gray-500 mt-1">Sistema ERP Industrial</p>
          </div>

          {error && (
            <div className="flex items-center gap-2 mb-4 p-3 bg-red-900/30 border border-red-800 rounded text-sm text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="username" className="text-gray-300 text-sm">Usuário</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
                autoComplete="username"
                className="mt-1 bg-gray-800 border-gray-700 text-gray-100 placeholder:text-gray-600 focus:border-orange-500 focus:ring-orange-500/20"
                placeholder="Seu usuário"
              />
            </div>
            <div>
              <Label htmlFor="password" className="text-gray-300 text-sm">Senha</Label>
              <div className="relative mt-1">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="bg-gray-800 border-gray-700 text-gray-100 placeholder:text-gray-600 focus:border-orange-500 focus:ring-orange-500/20 pr-10"
                  placeholder="Sua senha"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                  tabIndex={-1}
                  aria-label={showPassword ? "Ocultar senha" : "Ver senha"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Button
              type="submit"
              className="w-full mt-2 bg-orange-500 hover:bg-orange-400 text-white font-semibold h-10"
              disabled={loading}
            >
              {loading ? "Verificando..." : "Acessar Sistema"}
            </Button>
          </form>

          <p className="text-xs text-center text-gray-600 mt-6">MATERION ERP © {new Date().getFullYear()}</p>
        </div>

        <div className="mt-4 text-center">
          <p className="text-xs text-gray-600">
            Portal do Fornecedor?{" "}
            <a href="/fornecedor/login" className="text-orange-400 hover:text-orange-300">Acesse aqui</a>
          </p>
        </div>
      </div>
    </div>
  );
}
