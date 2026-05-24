import { Router } from "express";
import { db, orcamentosTable, orcamentoItensTable, fornecedoresTable, occsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import type { JwtPayload } from "../lib/auth";
import { gerarNumeroOrcamento, gerarNumeroOcc } from "../lib/numero";

const router = Router();

router.get("/", requireAuth, async (req, res): Promise<void> => {
  const { status, fornecedor_id } = req.query as Record<string, string>;
  const rows = await db.select({
    id: orcamentosTable.id, numero: orcamentosTable.numero, titulo: orcamentosTable.titulo,
    descricao: orcamentosTable.descricao, fornecedor_id: orcamentosTable.fornecedor_id,
    fornecedor_nome: fornecedoresTable.razao_social, status: orcamentosTable.status,
    data_cotacao: orcamentosTable.data_cotacao, data_validade: orcamentosTable.data_validade,
    total_valor: orcamentosTable.total_valor, prazo_entrega_dias: orcamentosTable.prazo_entrega_dias,
    condicao_pagamento: orcamentosTable.condicao_pagamento, notas_internas: orcamentosTable.notas_internas,
    pdf_nome: orcamentosTable.pdf_nome, occ_id: orcamentosTable.occ_id, created_at: orcamentosTable.created_at,
  }).from(orcamentosTable).leftJoin(fornecedoresTable, eq(orcamentosTable.fornecedor_id, fornecedoresTable.id));

  let filtered = rows;
  if (status) filtered = filtered.filter(r => r.status === status);
  if (fornecedor_id) filtered = filtered.filter(r => r.fornecedor_id === parseInt(fornecedor_id));
  res.json(filtered.map(r => ({ ...r, total_valor: r.total_valor ? parseFloat(String(r.total_valor)) : null })));
});

router.post("/", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: JwtPayload }).user;
  const { titulo, descricao, fornecedor_id, data_cotacao, data_validade, prazo_entrega_dias, condicao_pagamento, notas_internas, itens } = req.body as {
    titulo: string; descricao?: string; fornecedor_id: number; data_cotacao: string; data_validade?: string; prazo_entrega_dias?: number; condicao_pagamento?: string; notas_internas?: string;
    itens?: Array<{ material_id?: number; codv2?: string; descricao_item: string; quantidade: number; unidade: string; preco_unitario: number }>;
  };
  const numero = await gerarNumeroOrcamento();
  const [orc] = await db.insert(orcamentosTable).values({ numero, titulo, descricao, fornecedor_id, data_cotacao: new Date(data_cotacao), data_validade: data_validade ? new Date(data_validade) : undefined, prazo_entrega_dias, condicao_pagamento, notas_internas, created_by: user.id }).returning();
  if (orc && itens?.length) {
    let total = 0;
    for (const item of itens) {
      const subtotal = item.preco_unitario * item.quantidade;
      total += subtotal;
      await db.insert(orcamentoItensTable).values({ ...item, orcamento_id: orc.id, quantidade: String(item.quantidade), preco_unitario: String(item.preco_unitario), subtotal: String(subtotal) });
    }
    await db.update(orcamentosTable).set({ total_valor: String(total) }).where(eq(orcamentosTable.id, orc.id));
  }
  const result = await db.select().from(orcamentosTable).where(eq(orcamentosTable.id, orc!.id)).limit(1);
  res.status(201).json(result[0]);
});

router.get("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select({
    id: orcamentosTable.id, numero: orcamentosTable.numero, titulo: orcamentosTable.titulo, descricao: orcamentosTable.descricao,
    fornecedor_id: orcamentosTable.fornecedor_id, fornecedor_nome: fornecedoresTable.razao_social, status: orcamentosTable.status,
    data_cotacao: orcamentosTable.data_cotacao, data_validade: orcamentosTable.data_validade, total_valor: orcamentosTable.total_valor,
    prazo_entrega_dias: orcamentosTable.prazo_entrega_dias, condicao_pagamento: orcamentosTable.condicao_pagamento,
    notas_internas: orcamentosTable.notas_internas, pdf_nome: orcamentosTable.pdf_nome, occ_id: orcamentosTable.occ_id, created_at: orcamentosTable.created_at,
  }).from(orcamentosTable).leftJoin(fornecedoresTable, eq(orcamentosTable.fornecedor_id, fornecedoresTable.id)).where(eq(orcamentosTable.id, id)).limit(1);
  if (!rows[0]) { res.status(404).json({ error: "Orçamento não encontrado" }); return; }
  const itens = await db.select().from(orcamentoItensTable).where(eq(orcamentoItensTable.orcamento_id, id));
  res.json({ ...rows[0], total_valor: rows[0].total_valor ? parseFloat(String(rows[0].total_valor)) : null, itens });
});

router.patch("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = { ...req.body as object, updated_at: new Date() };
  const [row] = await db.update(orcamentosTable).set(data as typeof orcamentosTable.$inferInsert).where(eq(orcamentosTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Orçamento não encontrado" }); return; }
  res.json(row);
});

router.delete("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  await db.delete(orcamentoItensTable).where(eq(orcamentoItensTable.orcamento_id, id));
  await db.delete(orcamentosTable).where(eq(orcamentosTable.id, id));
  res.json({ ok: true });
});

router.post("/:id/gerar-occ", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: JwtPayload }).user;
  const id = parseInt(String(req.params["id"] ?? ""));
  const orc = await db.select().from(orcamentosTable).where(eq(orcamentosTable.id, id)).limit(1);
  if (!orc[0]) { res.status(404).json({ error: "Orçamento não encontrado" }); return; }
  const numero = await gerarNumeroOcc();
  const [newOcc] = await db.insert(occsTable).values({ numero, fornecedor_id: orc[0].fornecedor_id, prioridade: "Normal", total_valor: orc[0].total_valor ?? "0", created_by: user.id }).returning();
  await db.update(orcamentosTable).set({ occ_id: newOcc!.id, status: "Aprovado", updated_at: new Date() }).where(eq(orcamentosTable.id, id));
  res.status(201).json({ occ_id: newOcc!.id, occ_numero: newOcc!.numero });
});

export default router;
