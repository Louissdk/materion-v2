import { Router } from "express";
import { db, consumoProgramadoTable, materiaisTable, setoresTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db.select({
    id: consumoProgramadoTable.id,
    material_id: consumoProgramadoTable.material_id,
    codv2: consumoProgramadoTable.codv2,
    descricao: consumoProgramadoTable.descricao,
    quantidade_deduzir: consumoProgramadoTable.quantidade_deduzir,
    unidade: consumoProgramadoTable.unidade,
    setor_id: consumoProgramadoTable.setor_id,
    setor_nome: setoresTable.nome,
    frequencia: consumoProgramadoTable.frequencia,
    hora_execucao: consumoProgramadoTable.hora_execucao,
    dia_semana: consumoProgramadoTable.dia_semana,
    dia_mes: consumoProgramadoTable.dia_mes,
    proxima_execucao: consumoProgramadoTable.proxima_execucao,
    ultima_execucao: consumoProgramadoTable.ultima_execucao,
    observacoes: consumoProgramadoTable.observacoes,
    ativo: consumoProgramadoTable.ativo,
    created_at: consumoProgramadoTable.created_at,
    material_nome: materiaisTable.nome,
    estoque_atual: materiaisTable.estoque_atual,
  }).from(consumoProgramadoTable)
    .leftJoin(materiaisTable, eq(consumoProgramadoTable.material_id, materiaisTable.id))
    .leftJoin(setoresTable, eq(consumoProgramadoTable.setor_id, setoresTable.id))
    .orderBy(consumoProgramadoTable.created_at);
  res.json(rows);
});

router.post("/", requireAuth, async (req, res): Promise<void> => {
  const data = req.body as typeof consumoProgramadoTable.$inferInsert;
  const [row] = await db.insert(consumoProgramadoTable).values(data).returning();
  res.status(201).json(row);
});

router.patch("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = { ...req.body as object, updated_at: new Date() } as Partial<typeof consumoProgramadoTable.$inferInsert>;
  const [row] = await db.update(consumoProgramadoTable).set(data).where(eq(consumoProgramadoTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Regra não encontrada" }); return; }
  res.json(row);
});

router.patch("/:id/toggle", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const current = await db.select({ ativo: consumoProgramadoTable.ativo }).from(consumoProgramadoTable).where(eq(consumoProgramadoTable.id, id)).limit(1);
  if (!current[0]) { res.status(404).json({ error: "Regra não encontrada" }); return; }
  const [row] = await db.update(consumoProgramadoTable).set({ ativo: !current[0].ativo, updated_at: new Date() }).where(eq(consumoProgramadoTable.id, id)).returning();
  res.json(row);
});

router.delete("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  await db.delete(consumoProgramadoTable).where(eq(consumoProgramadoTable.id, id));
  res.json({ ok: true });
});

export default router;
