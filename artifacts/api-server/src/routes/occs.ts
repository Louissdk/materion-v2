import { Router } from "express";
import { db, occsTable, occItensTable, occTimelineTable, occPagamentosTable, fornecedoresTable, materiaisTable, precoHistoricoTable } from "@workspace/db";
import { eq, and, sql, desc, lt } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import type { JwtPayload } from "../lib/auth";
import { gerarNumeroOcc } from "../lib/numero";
import PDFDocument from "pdfkit";

const router = Router();

const STATUS_ORDER = [
  "Rascunho", "Enviada", "Em Negociação", "Respondida", "Aprovada",
  "Comprada", "Em Produção", "Em Rota", "Recebida", "Finalizada",
];

const VALID_TRANSITIONS: Record<string, string[]> = {
  Rascunho: ["Enviada"],
  Enviada: ["Em Negociação", "Aprovada"],
  "Em Negociação": ["Respondida", "Enviada"],
  Respondida: ["Aprovada", "Em Negociação"],
  Aprovada: ["Comprada"],
  Comprada: ["Em Produção", "Em Rota"],
  "Em Produção": ["Em Rota"],
  "Em Rota": ["Recebida"],
  Recebida: ["Finalizada"],
  Finalizada: [],
};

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
  const limitNum = Math.min(parseInt(limit), 100);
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
    fornecedor_id: number; prioridade: string; data_entrega?: string; observacoes?: string; template_id?: number;
    itens?: Array<{ material_id: number; quantidade: number; preco_unitario?: number; unidade: string }>;
  };

  // Validate supplier is active
  const forn = await db.select().from(fornecedoresTable).where(eq(fornecedoresTable.id, fornecedor_id)).limit(1);
  if (!forn[0]) { res.status(404).json({ error: "Fornecedor não encontrado", code: "NOT_FOUND" }); return; }
  if (!forn[0].ativo) { res.status(422).json({ error: "Fornecedor inativo não pode ser vinculado a OCCs", code: "FORBIDDEN" }); return; }

  const numero = await gerarNumeroOcc();
  const [occ] = await db.insert(occsTable).values({
    numero, fornecedor_id, prioridade: prioridade as "Normal",
    data_entrega: data_entrega ? new Date(data_entrega) : undefined,
    observacoes, template_id, created_by: user.id,
  }).returning();

  if (occ && itens?.length) {
    if (itens.length > 100) { res.status(400).json({ error: "Máximo 100 itens por OCC", code: "VALIDATION_ERROR" }); return; }
    for (const item of itens) {
      if (item.quantidade <= 0) continue;
      const mat = await db.select().from(materiaisTable).where(eq(materiaisTable.id, item.material_id)).limit(1);
      if (mat[0]) {
        const subtotal = (item.preco_unitario ?? 0) * item.quantidade;
        await db.insert(occItensTable).values({
          occ_id: occ.id, material_id: item.material_id, codv2: mat[0].codv2,
          nome_material: mat[0].nome, quantidade: String(item.quantidade),
          preco_unitario: String(item.preco_unitario ?? 0), unidade: item.unidade, subtotal: String(subtotal),
        });
      }
    }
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
    id: occsTable.id, numero: occsTable.numero, fornecedor_id: occsTable.fornecedor_id,
    fornecedor_nome: fornecedoresTable.razao_social,
    status: occsTable.status, prioridade: occsTable.prioridade,
    data_entrega: occsTable.data_entrega, data_envio: occsTable.data_envio,
    data_recebimento: occsTable.data_recebimento, atrasada: occsTable.atrasada,
    observacoes: occsTable.observacoes, total_valor: occsTable.total_valor,
    template_id: occsTable.template_id, created_at: occsTable.created_at, updated_at: occsTable.updated_at,
  }).from(occsTable)
    .leftJoin(fornecedoresTable, eq(occsTable.fornecedor_id, fornecedoresTable.id))
    .where(eq(occsTable.id, id)).limit(1);
  if (!rows[0]) { res.status(404).json({ error: "OCC não encontrada", code: "NOT_FOUND" }); return; }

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
  const current = await db.select().from(occsTable).where(eq(occsTable.id, id)).limit(1);
  if (!current[0]) { res.status(404).json({ error: "OCC não encontrada", code: "NOT_FOUND" }); return; }

  // Only allow editing general data in Rascunho or Em Negociação
  if (!["Rascunho", "Em Negociação"].includes(current[0].status)) {
    res.status(422).json({ error: `Não é possível editar OCC com status "${current[0].status}"`, code: "FORBIDDEN" });
    return;
  }

  const { status: _s, numero: _n, ...allowedFields } = req.body as Record<string, unknown>;
  const data = { ...allowedFields, updated_at: new Date() };
  const [row] = await db.update(occsTable).set(data as typeof occsTable.$inferInsert).where(eq(occsTable.id, id)).returning();
  res.json(mapOcc(row!));
});

router.delete("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const current = await db.select().from(occsTable).where(eq(occsTable.id, id)).limit(1);
  if (!current[0]) { res.status(404).json({ error: "OCC não encontrada", code: "NOT_FOUND" }); return; }
  if (current[0].status !== "Rascunho") {
    res.status(422).json({ error: "Somente OCCs em Rascunho podem ser excluídas", code: "FORBIDDEN" });
    return;
  }
  await db.delete(occItensTable).where(eq(occItensTable.occ_id, id));
  await db.delete(occTimelineTable).where(eq(occTimelineTable.occ_id, id));
  await db.delete(occPagamentosTable).where(eq(occPagamentosTable.occ_id, id));
  await db.delete(occsTable).where(eq(occsTable.id, id));
  res.status(204).end();
});

router.patch("/:id/status", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: JwtPayload }).user;
  const id = parseInt(String(req.params["id"] ?? ""));
  const { status, comentario, quantidade_recebida } = req.body as { status: string; comentario?: string; quantidade_recebida?: Record<number, number> };

  const current = await db.select().from(occsTable).where(eq(occsTable.id, id)).limit(1);
  if (!current[0]) { res.status(404).json({ error: "OCC não encontrada", code: "NOT_FOUND" }); return; }

  const validNext = VALID_TRANSITIONS[current[0].status] ?? [];
  if (!validNext.includes(status)) {
    res.status(422).json({
      error: `Transição inválida: ${current[0].status} → ${status}. Próximos válidos: ${validNext.join(", ") || "nenhum"}`,
      code: "INVALID_TRANSITION",
    });
    return;
  }

  const itens = await db.select().from(occItensTable).where(eq(occItensTable.occ_id, id));

  // Rascunho → Enviada: requires at least 1 item
  if (current[0].status === "Rascunho" && status === "Enviada") {
    if (itens.length === 0) {
      res.status(422).json({ error: "A OCC deve ter pelo menos 1 item para ser enviada", code: "VALIDATION_ERROR" });
      return;
    }
  }

  // Respondida → Aprovada: requires all items to have price > 0
  if (current[0].status === "Respondida" && status === "Aprovada") {
    const semPreco = itens.filter(i => parseFloat(String(i.preco_unitario ?? "0")) <= 0);
    if (semPreco.length > 0) {
      res.status(422).json({ error: `${semPreco.length} item(ns) sem preço unitário definido. Preencha os preços antes de aprovar.`, code: "VALIDATION_ERROR" });
      return;
    }
  }

  // Enviada → Aprovada: requires all items to have price > 0
  if (current[0].status === "Enviada" && status === "Aprovada") {
    const semPreco = itens.filter(i => parseFloat(String(i.preco_unitario ?? "0")) <= 0);
    if (semPreco.length > 0) {
      res.status(422).json({ error: `${semPreco.length} item(ns) sem preço unitário definido`, code: "VALIDATION_ERROR" });
      return;
    }
  }

  const updates: Partial<typeof occsTable.$inferInsert> = { status: status as "Rascunho", updated_at: new Date() };

  // Aprovada → Comprada: update estoque_projetado
  if (status === "Comprada") {
    for (const item of itens) {
      const mat = await db.select().from(materiaisTable).where(eq(materiaisTable.id, item.material_id)).limit(1);
      if (mat[0]) {
        const atual = parseFloat(String(mat[0].estoque_projetado ?? mat[0].estoque_atual ?? "0"));
        const qty = parseFloat(String(item.quantidade ?? "0"));
        await db.update(materiaisTable).set({ estoque_projetado: String(atual + qty), updated_at: new Date() }).where(eq(materiaisTable.id, item.material_id));
      }
    }
  }

  // Em Rota → Recebida: update estoque_atual with confirmed quantities
  if (status === "Recebida") {
    updates.data_recebimento = new Date();
    for (const item of itens) {
      const qtdRecebida = quantidade_recebida?.[item.id] ?? parseFloat(String(item.quantidade ?? "0"));
      // Update item with received qty
      await db.update(occItensTable).set({ quantidade_recebida: String(qtdRecebida) }).where(eq(occItensTable.id, item.id));
      // Update actual stock
      const mat = await db.select().from(materiaisTable).where(eq(materiaisTable.id, item.material_id)).limit(1);
      if (mat[0]) {
        const estoqueAtual = parseFloat(String(mat[0].estoque_atual ?? "0"));
        const estoqueProjetado = parseFloat(String(mat[0].estoque_projetado ?? "0"));
        const qty = parseFloat(String(item.quantidade ?? "0"));
        await db.update(materiaisTable).set({
          estoque_atual: String(estoqueAtual + qtdRecebida),
          estoque_projetado: String(Math.max(0, estoqueProjetado - qty)),
          updated_at: new Date(),
        }).where(eq(materiaisTable.id, item.material_id));
      }
    }
  }

  // Recebida → Finalizada: auto-record price history
  if (status === "Finalizada") {
    for (const item of itens) {
      const preco = parseFloat(String(item.preco_unitario ?? "0"));
      if (preco > 0) {
        // Find previous price for variation calculation
        const prevPrices = await db.select().from(precoHistoricoTable)
          .where(and(eq(precoHistoricoTable.material_id, item.material_id), eq(precoHistoricoTable.fornecedor_id, current[0].fornecedor_id)))
          .orderBy(desc(precoHistoricoTable.created_at)).limit(1);
        const prevPreco = prevPrices[0] ? parseFloat(String(prevPrices[0].preco)) : 0;
        const variacao = prevPreco > 0 ? ((preco - prevPreco) / prevPreco) * 100 : null;

        await db.insert(precoHistoricoTable).values({
          material_id: item.material_id,
          codv2: item.codv2,
          fornecedor_id: current[0].fornecedor_id,
          occ_id: id,
          preco: String(preco),
          quantidade: item.quantidade,
          variacao: variacao !== null ? String(variacao.toFixed(4)) : null,
        });
      }
    }
  }

  // Enviada: record send date
  if (status === "Enviada") {
    updates.data_envio = new Date();
  }

  // Check delayed status
  if (current[0].data_entrega && new Date() > new Date(current[0].data_entrega)) {
    updates.atrasada = true;
  }

  const [row] = await db.update(occsTable).set(updates).where(eq(occsTable.id, id)).returning();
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
  const current = await db.select().from(occsTable).where(eq(occsTable.id, id)).limit(1);
  if (!current[0]) { res.status(404).json({ error: "OCC não encontrada", code: "NOT_FOUND" }); return; }
  if (!["Rascunho", "Em Negociação"].includes(current[0].status)) {
    res.status(422).json({ error: `Itens só podem ser adicionados em Rascunho ou Em Negociação`, code: "FORBIDDEN" }); return;
  }

  const currentItens = await db.select().from(occItensTable).where(eq(occItensTable.occ_id, id));
  if (currentItens.length >= 100) {
    res.status(422).json({ error: "Máximo de 100 itens por OCC atingido", code: "VALIDATION_ERROR" }); return;
  }

  const { material_id, quantidade, preco_unitario, unidade } = req.body as { material_id: number; quantidade: number; preco_unitario?: number; unidade: string };
  if (!quantidade || quantidade <= 0) { res.status(400).json({ error: "Quantidade deve ser maior que zero", code: "VALIDATION_ERROR" }); return; }

  const mat = await db.select().from(materiaisTable).where(eq(materiaisTable.id, material_id)).limit(1);
  if (!mat[0]) { res.status(404).json({ error: "Material não encontrado", code: "NOT_FOUND" }); return; }

  const subtotal = (preco_unitario ?? 0) * quantidade;
  const [item] = await db.insert(occItensTable).values({
    occ_id: id, material_id, codv2: mat[0].codv2, nome_material: mat[0].nome,
    quantidade: String(quantidade), preco_unitario: String(preco_unitario ?? 0), unidade, subtotal: String(subtotal),
  }).returning();

  const itens = await db.select().from(occItensTable).where(eq(occItensTable.occ_id, id));
  const total = itens.reduce((acc, i) => acc + parseFloat(String(i.subtotal ?? "0")), 0);
  await db.update(occsTable).set({ total_valor: String(total), updated_at: new Date() }).where(eq(occsTable.id, id));

  res.status(201).json({ ...item!, quantidade: parseFloat(String(item!.quantidade)), preco_unitario: parseFloat(String(item!.preco_unitario)), subtotal: parseFloat(String(item!.subtotal)) });
});

router.patch("/:id/itens/:itemId", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const itemId = parseInt(String(req.params["itemId"] ?? ""));
  const current = await db.select().from(occsTable).where(eq(occsTable.id, id)).limit(1);
  if (!current[0]) { res.status(404).json({ error: "OCC não encontrada", code: "NOT_FOUND" }); return; }

  const { quantidade, preco_unitario, unidade } = req.body as { quantidade?: number; preco_unitario?: number; unidade?: string };
  const item = await db.select().from(occItensTable).where(eq(occItensTable.id, itemId)).limit(1);
  if (!item[0]) { res.status(404).json({ error: "Item não encontrado", code: "NOT_FOUND" }); return; }

  const newQty = quantidade ?? parseFloat(String(item[0].quantidade));
  const newPreco = preco_unitario !== undefined ? preco_unitario : parseFloat(String(item[0].preco_unitario));
  const newUnidade = unidade ?? item[0].unidade;
  const newSubtotal = newQty * newPreco;

  const [updated] = await db.update(occItensTable).set({
    quantidade: String(newQty), preco_unitario: String(newPreco), unidade: newUnidade, subtotal: String(newSubtotal),
  }).where(eq(occItensTable.id, itemId)).returning();

  const itens = await db.select().from(occItensTable).where(eq(occItensTable.occ_id, id));
  const total = itens.reduce((acc, i) => acc + parseFloat(String(i.subtotal ?? "0")), 0);
  await db.update(occsTable).set({ total_valor: String(total), updated_at: new Date() }).where(eq(occsTable.id, id));

  res.json({ ...updated!, quantidade: parseFloat(String(updated!.quantidade)), preco_unitario: parseFloat(String(updated!.preco_unitario)), subtotal: parseFloat(String(updated!.subtotal)) });
});

router.delete("/:id/itens/:itemId", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const itemId = parseInt(String(req.params["itemId"] ?? ""));
  const current = await db.select().from(occsTable).where(eq(occsTable.id, id)).limit(1);
  if (!current[0]) { res.status(404).json({ error: "OCC não encontrada", code: "NOT_FOUND" }); return; }
  if (!["Rascunho", "Em Negociação"].includes(current[0].status)) {
    res.status(422).json({ error: "Itens só podem ser removidos em Rascunho ou Em Negociação", code: "FORBIDDEN" }); return;
  }
  await db.delete(occItensTable).where(eq(occItensTable.id, itemId));
  const itens = await db.select().from(occItensTable).where(eq(occItensTable.occ_id, id));
  const total = itens.reduce((acc, i) => acc + parseFloat(String(i.subtotal ?? "0")), 0);
  await db.update(occsTable).set({ total_valor: String(total), updated_at: new Date() }).where(eq(occsTable.id, id));
  res.status(204).end();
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

router.patch("/:id/pagamentos/:pagId", requireAuth, async (req, res): Promise<void> => {
  const pagId = parseInt(String(req.params["pagId"] ?? ""));
  const data = { ...req.body as object };
  if ((data as { data_pagamento?: string }).data_pagamento) {
    (data as Record<string, unknown>)["data_pagamento"] = new Date((data as { data_pagamento: string }).data_pagamento);
  }
  const [row] = await db.update(occPagamentosTable).set(data as typeof occPagamentosTable.$inferInsert).where(eq(occPagamentosTable.id, pagId)).returning();
  if (!row) { res.status(404).json({ error: "Pagamento não encontrado", code: "NOT_FOUND" }); return; }
  res.json({ ...row, valor: parseFloat(String(row.valor)) });
});

router.post("/:id/duplicate", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const user = (req as typeof req & { user: JwtPayload }).user;
  const original = await db.select().from(occsTable).where(eq(occsTable.id, id)).limit(1);
  if (!original[0]) { res.status(404).json({ error: "OCC não encontrada", code: "NOT_FOUND" }); return; }
  const numero = await gerarNumeroOcc();
  const [newOcc] = await db.insert(occsTable).values({
    numero, fornecedor_id: original[0].fornecedor_id, prioridade: original[0].prioridade,
    observacoes: original[0].observacoes, created_by: user.id,
  }).returning();
  const originalItens = await db.select().from(occItensTable).where(eq(occItensTable.occ_id, id));
  for (const item of originalItens) {
    await db.insert(occItensTable).values({ ...item, id: undefined, occ_id: newOcc!.id, quantidade_recebida: null });
  }
  await db.insert(occTimelineTable).values({ occ_id: newOcc!.id, status_novo: "Rascunho", usuario_id: user.id, usuario_nome: user.nome });
  res.status(201).json(mapOcc(newOcc!));
});

router.get("/:id/pdf", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select({
    id: occsTable.id, numero: occsTable.numero, status: occsTable.status, prioridade: occsTable.prioridade,
    data_entrega: occsTable.data_entrega, data_envio: occsTable.data_envio, observacoes: occsTable.observacoes,
    total_valor: occsTable.total_valor, created_at: occsTable.created_at,
    fornecedor_id: occsTable.fornecedor_id, fornecedor_nome: fornecedoresTable.razao_social,
    fornecedor_cnpj: fornecedoresTable.cnpj, fornecedor_email: fornecedoresTable.email,
    fornecedor_telefone: fornecedoresTable.telefone, fornecedor_endereco: fornecedoresTable.endereco,
    fornecedor_cidade: fornecedoresTable.cidade, fornecedor_estado: fornecedoresTable.estado,
  }).from(occsTable)
    .leftJoin(fornecedoresTable, eq(occsTable.fornecedor_id, fornecedoresTable.id))
    .where(eq(occsTable.id, id)).limit(1);

  if (!rows[0]) { res.status(404).json({ error: "OCC não encontrada", code: "NOT_FOUND" }); return; }
  if (rows[0].status === "Rascunho") {
    res.status(422).json({ error: "PDF não disponível em Rascunho. Envie a OCC primeiro.", code: "FORBIDDEN" }); return;
  }

  const itens = await db.select().from(occItensTable).where(eq(occItensTable.occ_id, id));
  const occ = rows[0];

  const doc = new PDFDocument({ margin: 50, size: "A4" });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${occ.numero}.pdf"`);
  doc.pipe(res);

  const fmtBRL = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const fmtDate = (d: Date | null | undefined) => d ? new Date(d).toLocaleDateString("pt-BR") : "—";
  const ORANGE = "#E05C00";
  const DARK = "#0F172A";
  const GRAY = "#64748B";
  const LIGHT_BG = "#F8FAFC";

  // Header
  doc.rect(0, 0, doc.page.width, 80).fill(DARK);
  doc.fontSize(22).font("Helvetica-Bold").fillColor("#FFFFFF").text("MATERION", 50, 25);
  doc.fontSize(10).font("Helvetica").fillColor("#94A3B8").text("ERP Industrial", 50, 50);
  doc.fontSize(14).font("Helvetica-Bold").fillColor(ORANGE).text("ORDEM DE COMPRA", 350, 28, { align: "right", width: 200 });
  doc.fontSize(18).font("Helvetica-Bold").fillColor("#FFFFFF").text(occ.numero, 350, 46, { align: "right", width: 200 });

  // Info box
  doc.moveDown(2);
  const infoY = 100;
  doc.rect(50, infoY, 240, 90).fill(LIGHT_BG).stroke("#E2E8F0");
  doc.fontSize(8).font("Helvetica-Bold").fillColor(GRAY).text("STATUS", 60, infoY + 10);
  doc.fontSize(11).font("Helvetica-Bold").fillColor(DARK).text(occ.status, 60, infoY + 22);
  doc.fontSize(8).fillColor(GRAY).text("PRIORIDADE", 60, infoY + 40);
  doc.fontSize(11).fillColor(DARK).text(occ.prioridade, 60, infoY + 52);
  doc.fontSize(8).fillColor(GRAY).text("DATA CRIAÇÃO", 160, infoY + 10);
  doc.fontSize(11).fillColor(DARK).text(fmtDate(occ.created_at), 160, infoY + 22);
  doc.fontSize(8).fillColor(GRAY).text("ENTREGA PREVISTA", 160, infoY + 40);
  doc.fontSize(11).fillColor(DARK).text(fmtDate(occ.data_entrega), 160, infoY + 52);
  doc.fontSize(8).fillColor(GRAY).text("GERADO EM", 160, infoY + 68);
  doc.fontSize(9).fillColor(DARK).text(new Date().toLocaleDateString("pt-BR"), 160, infoY + 78);

  // Supplier box
  doc.rect(310, infoY, 240, 90).fill(LIGHT_BG).stroke("#E2E8F0");
  doc.fontSize(8).font("Helvetica-Bold").fillColor(ORANGE).text("FORNECEDOR", 320, infoY + 10);
  doc.fontSize(11).font("Helvetica-Bold").fillColor(DARK).text(occ.fornecedor_nome ?? "—", 320, infoY + 22, { width: 220 });
  doc.fontSize(9).font("Helvetica").fillColor(GRAY).text(`CNPJ: ${occ.fornecedor_cnpj ?? "—"}`, 320, infoY + 46);
  doc.text(`Tel: ${occ.fornecedor_telefone ?? "—"}`, 320, infoY + 58);
  doc.text(`Email: ${occ.fornecedor_email ?? "—"}`, 320, infoY + 70);
  if (occ.fornecedor_cidade) doc.text(`${occ.fornecedor_cidade}/${occ.fornecedor_estado}`, 320, infoY + 82);

  // Items table
  const tableY = infoY + 110;
  doc.rect(50, tableY, 500, 20).fill(DARK);
  doc.fontSize(8).font("Helvetica-Bold").fillColor("#FFFFFF");
  doc.text("CÓD.", 60, tableY + 6);
  doc.text("DESCRIÇÃO", 110, tableY + 6);
  doc.text("QTD", 330, tableY + 6);
  doc.text("UN.", 365, tableY + 6);
  doc.text("PREÇO UNIT.", 400, tableY + 6);
  doc.text("SUBTOTAL", 470, tableY + 6);

  let rowY = tableY + 20;
  let totalCalc = 0;
  for (let i = 0; i < itens.length; i++) {
    const item = itens[i]!;
    const bg = i % 2 === 0 ? "#FFFFFF" : LIGHT_BG;
    const preco = parseFloat(String(item.preco_unitario ?? 0));
    const qty = parseFloat(String(item.quantidade ?? 0));
    const sub = parseFloat(String(item.subtotal ?? 0));
    totalCalc += sub;
    doc.rect(50, rowY, 500, 18).fill(bg);
    doc.fontSize(8).font("Helvetica-Bold").fillColor(ORANGE).text(item.codv2, 60, rowY + 5);
    doc.font("Helvetica").fillColor(DARK).text(item.nome_material.substring(0, 35), 110, rowY + 5);
    doc.text(qty.toFixed(2), 330, rowY + 5);
    doc.text(item.unidade, 365, rowY + 5);
    doc.text(fmtBRL(preco), 395, rowY + 5);
    doc.font("Helvetica-Bold").text(fmtBRL(sub), 465, rowY + 5);
    rowY += 18;
    if (rowY > doc.page.height - 150) { doc.addPage(); rowY = 50; }
  }

  // Total
  doc.rect(50, rowY, 500, 1).fill("#E2E8F0");
  rowY += 10;
  doc.rect(380, rowY, 170, 30).fill(DARK);
  doc.fontSize(10).font("Helvetica-Bold").fillColor(GRAY).text("TOTAL GERAL", 390, rowY + 8);
  doc.fontSize(12).font("Helvetica-Bold").fillColor(ORANGE).text(fmtBRL(totalCalc), 460, rowY + 7, { width: 80, align: "right" });
  rowY += 45;

  // Observations
  if (occ.observacoes) {
    doc.rect(50, rowY, 500, 1).fill("#E2E8F0");
    rowY += 10;
    doc.fontSize(9).font("Helvetica-Bold").fillColor(DARK).text("OBSERVAÇÕES:", 50, rowY);
    rowY += 14;
    doc.fontSize(9).font("Helvetica").fillColor(GRAY).text(occ.observacoes, 50, rowY, { width: 500 });
    rowY += doc.heightOfString(occ.observacoes, { width: 500 }) + 20;
  }

  // Signature
  if (rowY > doc.page.height - 120) { doc.addPage(); rowY = 50; }
  doc.rect(50, rowY, 500, 1).fill("#E2E8F0");
  rowY += 20;
  doc.fontSize(9).font("Helvetica").fillColor(GRAY);
  doc.text("Comprador: _______________________________", 50, rowY);
  doc.text("Aprovador: _______________________________", 310, rowY);
  rowY += 25;
  doc.text("Data: _______________", 50, rowY);
  doc.text("Data: _______________", 310, rowY);

  // Footer
  const footerY = doc.page.height - 40;
  doc.rect(0, footerY, doc.page.width, 40).fill(DARK);
  doc.fontSize(8).font("Helvetica").fillColor("#64748B")
    .text(`${occ.numero} · ${occ.status} · MATERION ERP © ${new Date().getFullYear()}`, 50, footerY + 14, { align: "center", width: doc.page.width - 100 });

  doc.end();
});

// Update delayed OCCs (called internally)
router.post("/update-atrasadas", requireAuth, async (_req, res): Promise<void> => {
  const now = new Date();
  await db.update(occsTable).set({ atrasada: true }).where(
    and(
      sql`${occsTable.data_entrega} < ${now}`,
      sql`${occsTable.status} NOT IN ('Recebida', 'Finalizada')`,
      eq(occsTable.atrasada, false),
    )
  );
  res.json({ ok: true });
});

export default router;
