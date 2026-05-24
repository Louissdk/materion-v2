import { Router } from "express";
import { db, occsTable, occItensTable, occTimelineTable, occPagamentosTable, fornecedoresTable, materiaisTable } from "@workspace/db";
import { eq, and, sql, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import type { JwtPayload } from "../lib/auth";
import { gerarNumeroOcc } from "../lib/numero";

const router = Router();

function mapOcc(row: typeof occsTable.$inferSelect, fornecedor_nome?: string | null) {
  return {
    ...row,
    total_valor: parseFloat(String(row.total_valor ?? "0")),
    fornecedor_nome: fornecedor_nome ?? null,
  };
}

router.get("/", requireAuth, async (req, res): Promise<void> => {
  const { status, fornecedor_id, prioridade, atrasada, page = "1", limit = "50" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  const rows = await db.select({
    id: occsTable.id,
    numero: occsTable.numero,
    fornecedor_id: occsTable.fornecedor_id,
    fornecedor_nome: fornecedoresTable.razao_social,
    status: occsTable.status,
    prioridade: occsTable.prioridade,
    data_entrega: occsTable.data_entrega,
    data_envio: occsTable.data_envio,
    data_recebimento: occsTable.data_recebimento,
    atrasada: occsTable.atrasada,
    observacoes: occsTable.observacoes,
    total_valor: occsTable.total_valor,
    template_id: occsTable.template_id,
    created_at: occsTable.created_at,
    updated_at: occsTable.updated_at,
  })
    .from(occsTable)
    .leftJoin(fornecedoresTable, eq(occsTable.fornecedor_id, fornecedoresTable.id))
    .orderBy(desc(occsTable.created_at));

  let filtered = rows;
  if (status) filtered = filtered.filter(r => r.status === status);
  if (fornecedor_id) filtered = filtered.filter(r => r.fornecedor_id === parseInt(fornecedor_id));
  if (prioridade) filtered = filtered.filter(r => r.prioridade === prioridade);
  if (atrasada !== undefined) filtered = filtered.filter(r => r.atrasada === (atrasada === "true"));

  const total = filtered.length;
  const paginated = filtered.slice(offset, offset + limitNum);

  res.json({
    data: paginated.map(r => mapOcc(r as unknown as typeof occsTable.$inferSelect, r.fornecedor_nome)),
    total,
    page: pageNum,
    limit: limitNum,
  });
});

router.post("/", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: JwtPayload }).user;
  const { fornecedor_id, prioridade, data_entrega, observacoes, template_id, itens } = req.body as {
    fornecedor_id: number; prioridade: string; data_entrega?: string; observacoes?: string; template_id?: number; itens?: Array<{ material_id: number; quantidade: number; preco_unitario?: number; unidade: string }>;
  };
  const numero = await gerarNumeroOcc();
  const [occ] = await db.insert(occsTable).values({
    numero, fornecedor_id, prioridade: prioridade as "Normal", data_entrega: data_entrega ? new Date(data_entrega) : undefined,
    observacoes, template_id, created_by: user.id,
  }).returning();

  if (occ && itens?.length) {
    for (const item of itens) {
      const mat = await db.select().from(materiaisTable).where(eq(materiaisTable.id, item.material_id)).limit(1);
      if (mat[0]) {
        const subtotal = (item.preco_unitario ?? 0) * item.quantidade;
        await db.insert(occItensTable).values({ occ_id: occ.id, material_id: item.material_id, codv2: mat[0].codv2, nome_material: mat[0].nome, quantidade: String(item.quantidade), preco_unitario: String(item.preco_unitario ?? 0), unidade: item.unidade, subtotal: String(subtotal) });
      }
    }
    // recalc total
    const itensDb = await db.select().from(occItensTable).where(eq(occItensTable.occ_id, occ.id));
    const total = itensDb.reduce((acc, i) => acc + parseFloat(String(i.subtotal ?? "0")), 0);
    await db.update(occsTable).set({ total_valor: String(total) }).where(eq(occsTable.id, occ.id));
  }

  await db.insert(occTimelineTable).values({ occ_id: occ!.id, status_novo: "Rascunho", usuario_id: user.id, usuario_nome: user.nome });
  const result = await db.select().from(occsTable).where(eq(occsTable.id, occ!.id)).limit(1);
  res.status(201).json(mapOcc(result[0]!));
});

router.get("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select({
    id: occsTable.id, numero: occsTable.numero, fornecedor_id: occsTable.fornecedor_id, fornecedor_nome: fornecedoresTable.razao_social,
    status: occsTable.status, prioridade: occsTable.prioridade, data_entrega: occsTable.data_entrega, data_envio: occsTable.data_envio,
    data_recebimento: occsTable.data_recebimento, atrasada: occsTable.atrasada, observacoes: occsTable.observacoes,
    total_valor: occsTable.total_valor, template_id: occsTable.template_id, created_at: occsTable.created_at, updated_at: occsTable.updated_at,
  }).from(occsTable).leftJoin(fornecedoresTable, eq(occsTable.fornecedor_id, fornecedoresTable.id)).where(eq(occsTable.id, id)).limit(1);
  if (!rows[0]) { res.status(404).json({ error: "OCC não encontrada" }); return; }

  const itens = await db.select().from(occItensTable).where(eq(occItensTable.occ_id, id));
  const timeline = await db.select().from(occTimelineTable).where(eq(occTimelineTable.occ_id, id)).orderBy(occTimelineTable.created_at);
  const pagamentos = await db.select().from(occPagamentosTable).where(eq(occPagamentosTable.occ_id, id));

  const fornecedor = await db.select().from(fornecedoresTable).where(eq(fornecedoresTable.id, rows[0].fornecedor_id)).limit(1);

  res.json({
    ...mapOcc(rows[0] as unknown as typeof occsTable.$inferSelect, rows[0].fornecedor_nome),
    itens: itens.map(i => ({ ...i, quantidade: parseFloat(String(i.quantidade)), preco_unitario: parseFloat(String(i.preco_unitario)), subtotal: parseFloat(String(i.subtotal)) })),
    timeline,
    pagamentos: pagamentos.map(p => ({ ...p, valor: parseFloat(String(p.valor)) })),
    fornecedor: fornecedor[0] ?? null,
  });
});

router.patch("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = { ...req.body as object, updated_at: new Date() };
  const [row] = await db.update(occsTable).set(data as typeof occsTable.$inferInsert).where(eq(occsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "OCC não encontrada" }); return; }
  res.json(mapOcc(row));
});

router.delete("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  await db.delete(occItensTable).where(eq(occItensTable.occ_id, id));
  await db.delete(occTimelineTable).where(eq(occTimelineTable.occ_id, id));
  await db.delete(occPagamentosTable).where(eq(occPagamentosTable.occ_id, id));
  await db.delete(occsTable).where(eq(occsTable.id, id));
  res.json({ ok: true });
});

router.patch("/:id/status", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: JwtPayload }).user;
  const id = parseInt(String(req.params["id"] ?? ""));
  const { status, comentario } = req.body as { status: string; comentario?: string };
  const current = await db.select().from(occsTable).where(eq(occsTable.id, id)).limit(1);
  if (!current[0]) { res.status(404).json({ error: "OCC não encontrada" }); return; }
  const [row] = await db.update(occsTable).set({ status: status as "Rascunho", updated_at: new Date() }).where(eq(occsTable.id, id)).returning();
  await db.insert(occTimelineTable).values({ occ_id: id, status_anterior: current[0].status, status_novo: status, comentario, usuario_id: user.id, usuario_nome: user.nome });
  res.json(mapOcc(row!));
});

router.get("/:id/itens", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select().from(occItensTable).where(eq(occItensTable.occ_id, id));
  res.json(rows.map(i => ({ ...i, quantidade: parseFloat(String(i.quantidade)), preco_unitario: parseFloat(String(i.preco_unitario)), subtotal: parseFloat(String(i.subtotal)) })));
});

router.post("/:id/itens", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const { material_id, quantidade, preco_unitario, unidade } = req.body as { material_id: number; quantidade: number; preco_unitario?: number; unidade: string };
  const mat = await db.select().from(materiaisTable).where(eq(materiaisTable.id, material_id)).limit(1);
  if (!mat[0]) { res.status(404).json({ error: "Material não encontrado" }); return; }
  const subtotal = (preco_unitario ?? 0) * quantidade;
  const [item] = await db.insert(occItensTable).values({ occ_id: id, material_id, codv2: mat[0].codv2, nome_material: mat[0].nome, quantidade: String(quantidade), preco_unitario: String(preco_unitario ?? 0), unidade, subtotal: String(subtotal) }).returning();
  // recalc total
  const itens = await db.select().from(occItensTable).where(eq(occItensTable.occ_id, id));
  const total = itens.reduce((acc, i) => acc + parseFloat(String(i.subtotal ?? "0")), 0);
  await db.update(occsTable).set({ total_valor: String(total), updated_at: new Date() }).where(eq(occsTable.id, id));
  res.status(201).json({ ...item!, quantidade: parseFloat(String(item!.quantidade)), preco_unitario: parseFloat(String(item!.preco_unitario)), subtotal: parseFloat(String(item!.subtotal)) });
});

router.get("/:id/timeline", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select().from(occTimelineTable).where(eq(occTimelineTable.occ_id, id)).orderBy(occTimelineTable.created_at);
  res.json(rows);
});

router.get("/:id/pagamentos", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select().from(occPagamentosTable).where(eq(occPagamentosTable.occ_id, id));
  res.json(rows.map(p => ({ ...p, valor: parseFloat(String(p.valor)) })));
});

router.post("/:id/pagamentos", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = { ...req.body as object, occ_id: id, data_vencimento: new Date((req.body as { data_vencimento: string }).data_vencimento) };
  const [row] = await db.insert(occPagamentosTable).values(data as typeof occPagamentosTable.$inferInsert).returning();
  res.status(201).json({ ...row!, valor: parseFloat(String(row!.valor)) });
});

router.post("/:id/duplicate", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const user = (req as typeof req & { user: JwtPayload }).user;
  const original = await db.select().from(occsTable).where(eq(occsTable.id, id)).limit(1);
  if (!original[0]) { res.status(404).json({ error: "OCC não encontrada" }); return; }
  const numero = await gerarNumeroOcc();
  const [newOcc] = await db.insert(occsTable).values({ numero, fornecedor_id: original[0].fornecedor_id, prioridade: original[0].prioridade, observacoes: original[0].observacoes, created_by: user.id }).returning();
  const originalItens = await db.select().from(occItensTable).where(eq(occItensTable.occ_id, id));
  for (const item of originalItens) {
    await db.insert(occItensTable).values({ ...item, id: undefined, occ_id: newOcc!.id });
  }
  res.status(201).json(mapOcc(newOcc!));
});

export default router;
