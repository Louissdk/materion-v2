import { Router } from "express";
import { db, consumoProgramadoTable, alertasEstoqueTable, materiaisTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

// Consumo programado
router.get("/consumo-programado", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db.select({
    id: consumoProgramadoTable.id,
    material_id: consumoProgramadoTable.material_id,
    codv2: consumoProgramadoTable.codv2,
    material_nome: materiaisTable.nome,
    descricao: consumoProgramadoTable.descricao,
    quantidade_deduzir: consumoProgramadoTable.quantidade_deduzir,
    unidade: consumoProgramadoTable.unidade,
    setor_id: consumoProgramadoTable.setor_id,
    frequencia: consumoProgramadoTable.frequencia,
    hora_execucao: consumoProgramadoTable.hora_execucao,
    proxima_execucao: consumoProgramadoTable.proxima_execucao,
    ultima_execucao: consumoProgramadoTable.ultima_execucao,
    ativo: consumoProgramadoTable.ativo,
    created_at: consumoProgramadoTable.created_at,
  })
    .from(consumoProgramadoTable)
    .leftJoin(materiaisTable, eq(consumoProgramadoTable.material_id, materiaisTable.id))
    .orderBy(consumoProgramadoTable.created_at);
  res.json(rows);
});

router.post("/consumo-programado", requireAuth, async (req, res): Promise<void> => {
  const data = req.body as typeof consumoProgramadoTable.$inferInsert;
  const material = await db.select().from(materiaisTable).where(eq(materiaisTable.id, data.material_id!)).limit(1);
  if (!material[0]) { res.status(404).json({ error: "Material não encontrado" }); return; }
  const [row] = await db.insert(consumoProgramadoTable).values({ ...data, codv2: material[0].codv2 }).returning();
  res.status(201).json(row);
});

router.patch("/consumo-programado/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = { ...req.body as object, updated_at: new Date() };
  const [row] = await db.update(consumoProgramadoTable).set(data as typeof consumoProgramadoTable.$inferInsert).where(eq(consumoProgramadoTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Consumo não encontrado" }); return; }
  res.json(row);
});

router.delete("/consumo-programado/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  await db.delete(consumoProgramadoTable).where(eq(consumoProgramadoTable.id, id));
  res.json({ ok: true });
});

router.post("/consumo-programado/:id/executar", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const consumo = await db.select().from(consumoProgramadoTable).where(eq(consumoProgramadoTable.id, id)).limit(1);
  if (!consumo[0]) { res.status(404).json({ error: "Consumo não encontrado" }); return; }

  const material = await db.select().from(materiaisTable).where(eq(materiaisTable.id, consumo[0].material_id)).limit(1);
  if (material[0]) {
    const current = parseFloat(String(material[0].estoque_atual ?? "0"));
    const qty = parseFloat(String(consumo[0].quantidade_deduzir ?? "0"));
    await db.update(materiaisTable).set({ estoque_atual: String(Math.max(0, current - qty)), updated_at: new Date() }).where(eq(materiaisTable.id, material[0].id));
  }
  await db.update(consumoProgramadoTable).set({ ultima_execucao: new Date() }).where(eq(consumoProgramadoTable.id, id));
  res.json({ ok: true });
});

// Alertas estoque
router.get("/alertas-estoque", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db.select({
    id: alertasEstoqueTable.id,
    material_id: alertasEstoqueTable.material_id,
    codv2: alertasEstoqueTable.codv2,
    material_nome: materiaisTable.nome,
    quantidade_gatilho: alertasEstoqueTable.quantidade_gatilho,
    mensagem: alertasEstoqueTable.mensagem,
    ativo: alertasEstoqueTable.ativo,
    disparado: alertasEstoqueTable.disparado,
    disparado_em: alertasEstoqueTable.disparado_em,
    dispensado: alertasEstoqueTable.dispensado,
    created_at: alertasEstoqueTable.created_at,
  })
    .from(alertasEstoqueTable)
    .leftJoin(materiaisTable, eq(alertasEstoqueTable.material_id, materiaisTable.id))
    .orderBy(alertasEstoqueTable.created_at);
  res.json(rows);
});

router.post("/alertas-estoque", requireAuth, async (req, res): Promise<void> => {
  const data = req.body as typeof alertasEstoqueTable.$inferInsert;
  const [row] = await db.insert(alertasEstoqueTable).values(data).returning();
  res.status(201).json(row);
});

router.patch("/alertas-estoque/:id/dispensar", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  await db.update(alertasEstoqueTable).set({ dispensado: true, ativo: false }).where(eq(alertasEstoqueTable.id, id));
  res.json({ ok: true });
});

export default router;
