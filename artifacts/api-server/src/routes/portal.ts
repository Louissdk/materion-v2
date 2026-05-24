import { Router } from "express";
import { db, portaisTable, occsTable, fornecedoresTable, occItensTable, portalItensRespostaTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import type { JwtPayload } from "../lib/auth";
import { gerarTokenPortal } from "../lib/numero";

const router = Router();

// Public portal endpoints (no auth)
router.get("/publico/:token", async (req, res): Promise<void> => {
  const token = req.params.token!;
  const rows = await db.select({
    id: portaisTable.id, token: portaisTable.token, status: portaisTable.status,
    titulo: portaisTable.titulo, mensagem_fornecedor: portaisTable.mensagem_fornecedor,
    validade_resposta: portaisTable.validade_resposta, fornecedor_id: portaisTable.fornecedor_id,
    fornecedor_nome: fornecedoresTable.razao_social, occ_id: portaisTable.occ_id,
    condicoes_especiais: portaisTable.condicoes_especiais,
  }).from(portaisTable)
    .leftJoin(fornecedoresTable, eq(portaisTable.fornecedor_id, fornecedoresTable.id))
    .where(eq(portaisTable.token, token)).limit(1);

  if (!rows[0]) { res.status(404).json({ error: "Portal não encontrado" }); return; }

  // Track access
  await db.update(portaisTable).set({ acessos: db.select().from(portaisTable).where(eq(portaisTable.token, token)).then as unknown as number }).catch(() => {});

  const itens = await db.select().from(occItensTable).where(eq(occItensTable.occ_id, rows[0].occ_id));
  res.json({ ...rows[0], empresa_nome: "MATERION", itens });
});

router.post("/publico/:token/responder", async (req, res): Promise<void> => {
  const token = req.params.token!;
  const portal = await db.select().from(portaisTable).where(eq(portaisTable.token, token)).limit(1);
  if (!portal[0]) { res.status(404).json({ error: "Portal não encontrado" }); return; }

  const { respondido_por_nome, respondido_por_email, observacoes_fornecedor, itens } = req.body as { respondido_por_nome?: string; respondido_por_email?: string; observacoes_fornecedor?: string; itens: object[] };

  await db.update(portaisTable).set({ status: "Respondido", respondido_em: new Date(), respondido_por_nome, respondido_por_email, observacoes_fornecedor }).where(eq(portaisTable.token, token));
  res.json({ ok: true });
});

// Protected portal endpoints
router.get("/", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db.select({
    id: portaisTable.id, token: portaisTable.token, occ_id: portaisTable.occ_id,
    occ_numero: occsTable.numero, fornecedor_id: portaisTable.fornecedor_id,
    fornecedor_nome: fornecedoresTable.razao_social, status: portaisTable.status,
    titulo: portaisTable.titulo, validade_resposta: portaisTable.validade_resposta,
    mensagem_fornecedor: portaisTable.mensagem_fornecedor,
    notificacao_email_enviada: portaisTable.notificacao_email_enviada,
    respondido_em: portaisTable.respondido_em, acessos: portaisTable.acessos, created_at: portaisTable.created_at,
  }).from(portaisTable)
    .leftJoin(occsTable, eq(portaisTable.occ_id, occsTable.id))
    .leftJoin(fornecedoresTable, eq(portaisTable.fornecedor_id, fornecedoresTable.id))
    .orderBy(portaisTable.created_at);
  res.json(rows);
});

router.post("/", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: JwtPayload }).user;
  const data = req.body as typeof portaisTable.$inferInsert;
  const token = gerarTokenPortal();
  const [row] = await db.insert(portaisTable).values({ ...data, token, created_by: user.id }).returning();
  res.status(201).json(row);
});

router.get("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select({
    id: portaisTable.id, token: portaisTable.token, occ_id: portaisTable.occ_id,
    occ_numero: occsTable.numero, fornecedor_id: portaisTable.fornecedor_id,
    fornecedor_nome: fornecedoresTable.razao_social, status: portaisTable.status,
    titulo: portaisTable.titulo, validade_resposta: portaisTable.validade_resposta,
    mensagem_fornecedor: portaisTable.mensagem_fornecedor, acessos: portaisTable.acessos,
    created_at: portaisTable.created_at,
  }).from(portaisTable)
    .leftJoin(occsTable, eq(portaisTable.occ_id, occsTable.id))
    .leftJoin(fornecedoresTable, eq(portaisTable.fornecedor_id, fornecedoresTable.id))
    .where(eq(portaisTable.id, id)).limit(1);
  if (!rows[0]) { res.status(404).json({ error: "Portal não encontrado" }); return; }
  res.json({ ...rows[0], itens: [], historico: [] });
});

router.patch("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = { ...req.body as object, updated_at: new Date() };
  const [row] = await db.update(portaisTable).set(data as typeof portaisTable.$inferInsert).where(eq(portaisTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Portal não encontrado" }); return; }
  res.json(row);
});

router.patch("/:id/aprovar", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: JwtPayload }).user;
  const id = parseInt(String(req.params["id"] ?? ""));
  const { aprovado, observacoes } = req.body as { aprovado: boolean; observacoes?: string };
  const newStatus = aprovado ? "Aprovado Internamente" : "Reprovado Internamente";
  const [row] = await db.update(portaisTable).set({ status: newStatus, aprovado_por: user.id, aprovado_em: new Date(), updated_at: new Date() }).where(eq(portaisTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Portal não encontrado" }); return; }
  res.json(row);
});

router.patch("/:id/enviar", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const [row] = await db.update(portaisTable).set({ status: "Enviado ao Fornecedor", notificacao_email_enviada: true, updated_at: new Date() }).where(eq(portaisTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Portal não encontrado" }); return; }
  res.json(row);
});

export default router;
