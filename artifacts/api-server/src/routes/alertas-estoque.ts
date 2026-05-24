import { Router } from "express";
import { db, alertasEstoqueTable, materiaisTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db.select({
    id: alertasEstoqueTable.id,
    material_id: alertasEstoqueTable.material_id,
    codv2: alertasEstoqueTable.codv2,
    material_nome: materiaisTable.nome,
    estoque_atual: materiaisTable.estoque_atual,
    quantidade_gatilho: alertasEstoqueTable.quantidade_gatilho,
    mensagem: alertasEstoqueTable.mensagem,
    ativo: alertasEstoqueTable.ativo,
    disparado: alertasEstoqueTable.disparado,
    disparado_em: alertasEstoqueTable.disparado_em,
    dispensado: alertasEstoqueTable.dispensado,
    created_at: alertasEstoqueTable.created_at,
  }).from(alertasEstoqueTable)
    .leftJoin(materiaisTable, eq(alertasEstoqueTable.material_id, materiaisTable.id))
    .orderBy(alertasEstoqueTable.created_at);
  res.json(rows);
});

router.post("/", requireAuth, async (req, res): Promise<void> => {
  const data = req.body as typeof alertasEstoqueTable.$inferInsert;
  const [row] = await db.insert(alertasEstoqueTable).values(data).returning();
  res.status(201).json(row);
});

router.patch("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = req.body as Partial<typeof alertasEstoqueTable.$inferInsert>;
  const [row] = await db.update(alertasEstoqueTable).set(data).where(eq(alertasEstoqueTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Alerta não encontrado" }); return; }
  res.json(row);
});

router.patch("/:id/dispensar", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const [row] = await db.update(alertasEstoqueTable).set({ dispensado: true }).where(eq(alertasEstoqueTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Alerta não encontrado" }); return; }
  res.json(row);
});

router.delete("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  await db.delete(alertasEstoqueTable).where(eq(alertasEstoqueTable.id, id));
  res.json({ ok: true });
});

export default router;
