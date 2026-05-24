import { Router } from "express";
import { db, templatesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db.select().from(templatesTable).orderBy(templatesTable.nome);
  res.json(rows);
});

router.post("/", requireAuth, async (req, res): Promise<void> => {
  const data = req.body as typeof templatesTable.$inferInsert;
  const [row] = await db.insert(templatesTable).values(data).returning();
  res.status(201).json(row);
});

router.get("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select().from(templatesTable).where(eq(templatesTable.id, id)).limit(1);
  if (!rows[0]) { res.status(404).json({ error: "Template não encontrado" }); return; }
  res.json(rows[0]);
});

router.patch("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = { ...req.body as object, updated_at: new Date() };
  const [row] = await db.update(templatesTable).set(data as typeof templatesTable.$inferInsert).where(eq(templatesTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Template não encontrado" }); return; }
  res.json(row);
});

router.delete("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  await db.delete(templatesTable).where(eq(templatesTable.id, id));
  res.json({ ok: true });
});

router.patch("/:id/favorite", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const current = await db.select().from(templatesTable).where(eq(templatesTable.id, id)).limit(1);
  if (!current[0]) { res.status(404).json({ error: "Template não encontrado" }); return; }
  const [row] = await db.update(templatesTable).set({ favorito: !current[0].favorito, updated_at: new Date() }).where(eq(templatesTable.id, id)).returning();
  res.json(row);
});

router.post("/:id/duplicate", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const current = await db.select().from(templatesTable).where(eq(templatesTable.id, id)).limit(1);
  if (!current[0]) { res.status(404).json({ error: "Template não encontrado" }); return; }
  const { id: _id, created_at, updated_at, contagem_uso, ...rest } = current[0];
  const [row] = await db.insert(templatesTable).values({ ...rest, nome: `${current[0].nome} (Cópia)`, favorito: false }).returning();
  res.status(201).json(row);
});

export default router;
