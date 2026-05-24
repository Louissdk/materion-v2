import { Router } from "express";
import { db, occPagamentosTable, occsTable, fornecedoresTable } from "@workspace/db";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/calendario", requireAuth, async (req, res): Promise<void> => {
  const { mes, ano } = req.query as Record<string, string>;
  const now = new Date();
  const targetMes = mes ? parseInt(mes) : now.getMonth() + 1;
  const targetAno = ano ? parseInt(ano) : now.getFullYear();

  const start = new Date(targetAno, targetMes - 1, 1);
  const end = new Date(targetAno, targetMes, 0, 23, 59, 59);

  const rows = await db.select({
    id: occPagamentosTable.id,
    occ_id: occPagamentosTable.occ_id,
    occ_numero: occsTable.numero,
    fornecedor_nome: fornecedoresTable.razao_social,
    descricao: occPagamentosTable.descricao,
    valor: occPagamentosTable.valor,
    data_vencimento: occPagamentosTable.data_vencimento,
    data_pagamento: occPagamentosTable.data_pagamento,
    status: occPagamentosTable.status,
    forma_pagamento: occPagamentosTable.forma_pagamento,
    observacoes: occPagamentosTable.observacoes,
  }).from(occPagamentosTable)
    .leftJoin(occsTable, eq(occPagamentosTable.occ_id, occsTable.id))
    .leftJoin(fornecedoresTable, eq(occsTable.fornecedor_id, fornecedoresTable.id))
    .where(and(gte(occPagamentosTable.data_vencimento, start), lte(occPagamentosTable.data_vencimento, end)));

  res.json(rows.map(r => ({ ...r, valor: parseFloat(String(r.valor ?? "0")) })));
});

router.get("/projecoes", requireAuth, async (req, res): Promise<void> => {
  const { ano } = req.query as Record<string, string>;
  const targetAno = ano ? parseInt(ano) : new Date().getFullYear();

  const start = new Date(targetAno, 0, 1);
  const end = new Date(targetAno, 11, 31, 23, 59, 59);

  const pagamentos = await db.select().from(occPagamentosTable)
    .where(and(gte(occPagamentosTable.data_vencimento, start), lte(occPagamentosTable.data_vencimento, end)));

  const total_previsto = pagamentos.reduce((acc, p) => acc + parseFloat(String(p.valor ?? "0")), 0);
  const total_pago = pagamentos.filter(p => p.status === "Pago").reduce((acc, p) => acc + parseFloat(String(p.valor ?? "0")), 0);
  const total_pendente = pagamentos.filter(p => p.status === "Pendente").reduce((acc, p) => acc + parseFloat(String(p.valor ?? "0")), 0);
  const total_atrasado = pagamentos.filter(p => p.status === "Atrasado").reduce((acc, p) => acc + parseFloat(String(p.valor ?? "0")), 0);

  const porMes: Array<{ mes: number; ano: number; label: string; total: number; pago: number; pendente: number }> = [];
  const meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  for (let m = 1; m <= 12; m++) {
    const mesPagamentos = pagamentos.filter(p => {
      const d = new Date(p.data_vencimento);
      return d.getMonth() + 1 === m;
    });
    porMes.push({
      mes: m, ano: targetAno, label: meses[m - 1]!,
      total: mesPagamentos.reduce((acc, p) => acc + parseFloat(String(p.valor ?? "0")), 0),
      pago: mesPagamentos.filter(p => p.status === "Pago").reduce((acc, p) => acc + parseFloat(String(p.valor ?? "0")), 0),
      pendente: mesPagamentos.filter(p => p.status === "Pendente").reduce((acc, p) => acc + parseFloat(String(p.valor ?? "0")), 0),
    });
  }

  res.json({ ano: targetAno, total_previsto, total_pago, total_pendente, total_atrasado, por_mes: porMes });
});

router.get("/gastos-mes", requireAuth, async (req, res): Promise<void> => {
  const { ano } = req.query as Record<string, string>;
  const targetAno = ano ? parseInt(ano) : new Date().getFullYear();
  const start = new Date(targetAno, 0, 1);
  const end = new Date(targetAno, 11, 31, 23, 59, 59);

  const pagamentos = await db.select().from(occPagamentosTable)
    .where(and(gte(occPagamentosTable.data_vencimento, start), lte(occPagamentosTable.data_vencimento, end)));

  const meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const result = Array.from({ length: 12 }, (_, i) => {
    const mesPagamentos = pagamentos.filter(p => new Date(p.data_vencimento).getMonth() === i);
    return {
      mes: i + 1, ano: targetAno, label: meses[i]!,
      total: mesPagamentos.reduce((acc, p) => acc + parseFloat(String(p.valor ?? "0")), 0),
      pago: mesPagamentos.filter(p => p.status === "Pago").reduce((acc, p) => acc + parseFloat(String(p.valor ?? "0")), 0),
      pendente: mesPagamentos.filter(p => p.status === "Pendente").reduce((acc, p) => acc + parseFloat(String(p.valor ?? "0")), 0),
    };
  });
  res.json(result);
});

router.patch("/pagamentos/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = req.body as { status?: string; data_pagamento?: string; observacoes?: string; forma_pagamento?: string };
  const updates: Record<string, unknown> = {};
  if (data.status) updates["status"] = data.status;
  if (data.data_pagamento) updates["data_pagamento"] = new Date(data.data_pagamento);
  if (data.observacoes) updates["observacoes"] = data.observacoes;
  if (data.forma_pagamento) updates["forma_pagamento"] = data.forma_pagamento;
  const [row] = await db.update(occPagamentosTable).set(updates as typeof occPagamentosTable.$inferInsert).where(eq(occPagamentosTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Pagamento não encontrado" }); return; }
  res.json({ ...row, valor: parseFloat(String(row.valor ?? "0")) });
});

export default router;
