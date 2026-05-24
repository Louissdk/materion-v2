import { Router } from "express";
import { db, fornecedoresTable, occsTable } from "@workspace/db";
import { eq, ilike, and, count, sum, max, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/", requireAuth, async (req, res): Promise<void> => {
  const { ativo, search } = req.query as { ativo?: string; search?: string };
  const conditions: Parameters<typeof and>[0][] = [];
  if (ativo !== undefined) conditions.push(eq(fornecedoresTable.ativo, ativo === "true"));
  if (search) conditions.push(ilike(fornecedoresTable.razao_social, `%${search}%`));
  const rows = conditions.length > 0
    ? await db.select().from(fornecedoresTable).where(and(...conditions)).orderBy(fornecedoresTable.razao_social)
    : await db.select().from(fornecedoresTable).orderBy(fornecedoresTable.razao_social);
  res.json(rows);
});

router.post("/", requireAuth, async (req, res): Promise<void> => {
  const data = req.body as typeof fornecedoresTable.$inferInsert;
  const [row] = await db.insert(fornecedoresTable).values(data).returning();
  res.status(201).json(row);
});

router.get("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select().from(fornecedoresTable).where(eq(fornecedoresTable.id, id)).limit(1);
  if (!rows[0]) { res.status(404).json({ error: "Fornecedor não encontrado" }); return; }
  res.json(rows[0]);
});

router.patch("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = { ...req.body as object, updated_at: new Date() };
  const [row] = await db.update(fornecedoresTable).set(data as typeof fornecedoresTable.$inferInsert).where(eq(fornecedoresTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Fornecedor não encontrado" }); return; }
  res.json(row);
});

router.delete("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  await db.update(fornecedoresTable).set({ ativo: false }).where(eq(fornecedoresTable.id, id));
  res.json({ ok: true });
});

router.get("/:id/stats", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const totalOccs = await db.select({ count: count() }).from(occsTable).where(eq(occsTable.fornecedor_id, id));
  const finalizadas = await db.select({ count: count() }).from(occsTable).where(and(eq(occsTable.fornecedor_id, id), eq(occsTable.status, "Finalizada")));
  const valorTotal = await db.select({ sum: sum(occsTable.total_valor) }).from(occsTable).where(and(eq(occsTable.fornecedor_id, id), eq(occsTable.status, "Finalizada")));
  const ultimoPedido = await db.select({ data: max(occsTable.created_at) }).from(occsTable).where(eq(occsTable.fornecedor_id, id));
  res.json({
    total_occs: totalOccs[0]?.count ?? 0,
    occs_finalizadas: finalizadas[0]?.count ?? 0,
    valor_total_comprado: parseFloat(String(valorTotal[0]?.sum ?? "0")),
    ultimo_pedido: ultimoPedido[0]?.data ?? null,
    prazo_medio_entrega: null,
  });
});

export default router;
