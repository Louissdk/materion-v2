import { Router } from "express";
import { db, pedidosFabricaTable, pedidoFabricaItensTable, pedidoFabricaHistoricoTable, occsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import type { JwtPayload } from "../lib/auth";
import { gerarNumeroPedido } from "../lib/numero";

const router = Router();

router.get("/", requireAuth, async (req, res): Promise<void> => {
  const { status, prioridade, setor } = req.query as Record<string, string>;
  const rows = await db.select().from(pedidosFabricaTable).orderBy(pedidosFabricaTable.created_at);
  let filtered = rows;
  if (status) filtered = filtered.filter(r => r.status === status);
  if (prioridade) filtered = filtered.filter(r => r.prioridade === prioridade);
  if (setor) filtered = filtered.filter(r => r.setor_solicitante === setor);
  res.json(filtered);
});

router.post("/", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: JwtPayload }).user;
  const { setor_solicitante, prioridade, data_necessaria, observacoes, itens } = req.body as {
    setor_solicitante: string; prioridade: string; data_necessaria?: string; observacoes?: string;
    itens?: Array<{ material_id?: number; codv2?: string; descricao_item: string; quantidade: number; unidade: string; justificativa?: string }>;
  };
  const numero = await gerarNumeroPedido();
  const [pedido] = await db.insert(pedidosFabricaTable).values({ numero, setor_solicitante, solicitante_id: user.id, solicitante_nome: user.nome, prioridade, data_necessaria: data_necessaria ? new Date(data_necessaria) : undefined, observacoes }).returning();
  if (pedido && itens?.length) {
    for (const item of itens) {
      await db.insert(pedidoFabricaItensTable).values({ ...item, pedido_fabrica_id: pedido.id, quantidade: String(item.quantidade) });
    }
  }
  res.status(201).json(pedido);
});

router.get("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select().from(pedidosFabricaTable).where(eq(pedidosFabricaTable.id, id)).limit(1);
  if (!rows[0]) { res.status(404).json({ error: "Pedido não encontrado" }); return; }
  const itens = await db.select().from(pedidoFabricaItensTable).where(eq(pedidoFabricaItensTable.pedido_fabrica_id, id));
  res.json({ ...rows[0], itens, occs_vinculadas: [] });
});

router.patch("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = { ...req.body as object, updated_at: new Date() };
  const [row] = await db.update(pedidosFabricaTable).set(data as typeof pedidosFabricaTable.$inferInsert).where(eq(pedidosFabricaTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Pedido não encontrado" }); return; }
  res.json(row);
});

router.patch("/:id/status", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: JwtPayload }).user;
  const id = parseInt(String(req.params["id"] ?? ""));
  const { status, observacoes } = req.body as { status: string; observacoes?: string };
  const current = await db.select().from(pedidosFabricaTable).where(eq(pedidosFabricaTable.id, id)).limit(1);
  if (!current[0]) { res.status(404).json({ error: "Pedido não encontrado" }); return; }
  const [row] = await db.update(pedidosFabricaTable).set({ status, updated_at: new Date() }).where(eq(pedidosFabricaTable.id, id)).returning();
  await db.insert(pedidoFabricaHistoricoTable).values({ pedido_fabrica_id: id, status_anterior: current[0].status, status_novo: status, observacoes, usuario_nome: user.nome });
  res.json(row);
});

export default router;
