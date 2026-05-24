import { Router } from "express";

const router = Router();

router.get("/:cnpj", async (req, res): Promise<void> => {
  const cnpj = req.params.cnpj!.replace(/\D/g, "");
  try {
    const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`);
    if (!response.ok) {
      res.status(response.status).json({ error: "CNPJ não encontrado" });
      return;
    }
    const data = await response.json() as {
      razao_social?: string; nome_fantasia?: string; cnpj?: string; email?: string; ddd_telefone_1?: string;
      logradouro?: string; numero?: string; bairro?: string; municipio?: string; uf?: string; cep?: string; descricao_situacao_cadastral?: string;
    };
    res.json({
      razao_social: data.razao_social,
      nome_fantasia: data.nome_fantasia,
      cnpj: data.cnpj,
      email: data.email,
      telefone: data.ddd_telefone_1,
      logradouro: data.logradouro,
      numero: data.numero,
      bairro: data.bairro,
      municipio: data.municipio,
      uf: data.uf,
      cep: data.cep,
      situacao: data.descricao_situacao_cadastral,
    });
  } catch {
    res.status(500).json({ error: "Erro ao consultar CNPJ" });
  }
});

export default router;
