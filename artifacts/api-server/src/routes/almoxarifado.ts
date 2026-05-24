import { Router } from "express";
import { db, setoresTable, estoquePorSetorTable, materiaisTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/setores", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db.select().from(setoresTable).orderBy(setoresTable.codigo);

  const enriched = await Promise.all(rows.map(async (s) => {
    const itens = await db.select({ count: sql<number>`count(*)`, valor: sql<number>`coalesce(sum(e.quantidade::numeric * coalesce(m.estoque_minimo::numeric, 0)), 0)` })
      .from(estoquePorSetorTable)
      .leftJoin(materiaisTable, eq(estoquePorSetorTable.material_id, materiaisTable.id))
      .where(eq(estoquePorSetorTable.setor_id, s.id));
    return { ...s, total_itens: Number(itens[0]?.count ?? 0), valor_total: 0 };
  }));

  res.json(enriched);
});

router.post("/setores", requireAuth, async (req, res): Promise<void> => {
  const data = req.body as typeof setoresTable.$inferInsert;
  const [row] = await db.insert(setoresTable).values(data).returning();
  res.status(201).json({ ...row, total_itens: 0, valor_total: 0 });
});

router.get("/setores/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select().from(setoresTable).where(eq(setoresTable.id, id)).limit(1);
  if (!rows[0]) { res.status(404).json({ error: "Setor não encontrado" }); return; }

  const estoque = await db.select({
    id: estoquePorSetorTable.id,
    material_id: estoquePorSetorTable.material_id,
    material_nome: materiaisTable.nome,
    codv2: materiaisTable.codv2,
    setor_id: estoquePorSetorTable.setor_id,
    quantidade: estoquePorSetorTable.quantidade,
    unidade: materiaisTable.unidade,
    localizacao: estoquePorSetorTable.localizacao,
  })
    .from(estoquePorSetorTable)
    .leftJoin(materiaisTable, eq(estoquePorSetorTable.material_id, materiaisTable.id))
    .where(eq(estoquePorSetorTable.setor_id, id));

  res.json({ ...rows[0], total_itens: estoque.length, valor_total: 0, estoque });
});

router.patch("/setores/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = { ...req.body as object, updated_at: new Date() };
  const [row] = await db.update(setoresTable).set(data as typeof setoresTable.$inferInsert).where(eq(setoresTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Setor não encontrado" }); return; }
  res.json(row);
});

router.get("/estoque-resumo", requireAuth, async (_req, res): Promise<void> => {
  const materiais = await db.select().from(materiaisTable).where(eq(materiaisTable.ativo, true));
  const criticos = materiais.filter(m => parseFloat(String(m.estoque_atual ?? "0")) <= parseFloat(String(m.estoque_minimo ?? "0")));
  const setores = await db.select().from(setoresTable).where(eq(setoresTable.ativo, true));

  const porSetor = await Promise.all(setores.map(async (s) => {
    const itens = await db.select({ count: sql<number>`count(*)` }).from(estoquePorSetorTable).where(eq(estoquePorSetorTable.setor_id, s.id));
    return { setor_id: s.id, setor_nome: s.nome, codigo: s.codigo, total_itens: Number(itens[0]?.count ?? 0) };
  }));

  res.json({
    total_itens: materiais.length,
    total_setores: setores.length,
    materiais_criticos: criticos.length,
    valor_total: 0,
    por_setor: porSetor,
  });
});

export default router;
