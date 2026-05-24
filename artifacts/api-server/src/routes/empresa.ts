import { Router } from "express";
import { requireAuth } from "../lib/auth";

const router = Router();

// In-memory config store (persisted to DB in future versions)
let empresaConfig: Record<string, string> = {
  razao_social: "MATERION Industrial",
  nome_fantasia: "MATERION",
  cnpj: "",
  telefone: "",
  email: "",
  endereco: "",
  cidade: "",
  estado: "",
  rodape: "MATERION ERP — Documento gerado automaticamente.",
};

router.get("/", requireAuth, async (_req, res): Promise<void> => {
  res.json(empresaConfig);
});

router.post("/", requireAuth, async (req, res): Promise<void> => {
  const data = req.body as Record<string, string>;
  empresaConfig = { ...empresaConfig, ...data };
  res.json(empresaConfig);
});

export default router;
