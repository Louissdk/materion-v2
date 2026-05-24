import { Router } from "express";
import { db, materiaisTable, materialFornecedoresTable, precoHistoricoTable, fornecedoresTable, setoresTable, movimentacoesTable } from "@workspace/db";
import { eq, ilike, and, lte, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/", requireAuth, async (req, res): Promise<void> => {
  const { ativo, categoria, search, estoque_critico } = req.query as Record<string, string>;
  const rows = await db.select({
    id: materiaisTable.id,
    codv2: materiaisTable.codv2,
    nome: materiaisTable.nome,
    descricao: materiaisTable.descricao,
    categoria: materiaisTable.categoria,
    unidade: materiaisTable.unidade,
    estoque_atual: materiaisTable.estoque_atual,
    estoque_minimo: materiaisTable.estoque_minimo,
    estoque_projetado: materiaisTable.estoque_projetado,
    setor_id: materiaisTable.setor_id,
    setor_nome: setoresTable.nome,
    localizacao_setor: materiaisTable.localizacao_setor,
    ativo: materiaisTable.ativo,
    created_at: materiaisTable.created_at,
  })
    .from(materiaisTable)
    .leftJoin(setoresTable, eq(materiaisTable.setor_id, setoresTable.id))
    .orderBy(materiaisTable.codv2);

  let filtered = rows;
  if (ativo !== undefined) filtered = filtered.filter(r => r.ativo === (ativo === "true"));
  if (categoria) filtered = filtered.filter(r => r.categoria === categoria);
  if (search) filtered = filtered.filter(r => r.nome.toLowerCase().includes(search.toLowerCase()) || r.codv2.toLowerCase().includes(search.toLowerCase()));
  if (estoque_critico === "true") filtered = filtered.filter(r => parseFloat(String(r.estoque_atual ?? "0")) <= parseFloat(String(r.estoque_minimo ?? "0")));

  res.json(filtered.map(r => ({
    ...r,
    estoque_atual: parseFloat(String(r.estoque_atual ?? "0")),
    estoque_minimo: parseFloat(String(r.estoque_minimo ?? "0")),
    estoque_projetado: r.estoque_projetado ? parseFloat(String(r.estoque_projetado)) : null,
    estoque_critico: parseFloat(String(r.estoque_atual ?? "0")) <= parseFloat(String(r.estoque_minimo ?? "0")),
  })));
});

router.post("/", requireAuth, async (req, res): Promise<void> => {
  const data = req.body as typeof materiaisTable.$inferInsert;
  const [row] = await db.insert(materiaisTable).values(data).returning();
  res.status(201).json(row);
});

router.get("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select({
    id: materiaisTable.id,
    codv2: materiaisTable.codv2,
    nome: materiaisTable.nome,
    descricao: materiaisTable.descricao,
    categoria: materiaisTable.categoria,
    unidade: materiaisTable.unidade,
    estoque_atual: materiaisTable.estoque_atual,
    estoque_minimo: materiaisTable.estoque_minimo,
    setor_id: materiaisTable.setor_id,
    setor_nome: setoresTable.nome,
    localizacao_setor: materiaisTable.localizacao_setor,
    ativo: materiaisTable.ativo,
    created_at: materiaisTable.created_at,
  })
    .from(materiaisTable)
    .leftJoin(setoresTable, eq(materiaisTable.setor_id, setoresTable.id))
    .where(eq(materiaisTable.id, id)).limit(1);
  if (!rows[0]) { res.status(404).json({ error: "Material não encontrado" }); return; }

  const fornecedores = await db.select({
    id: materialFornecedoresTable.id,
    material_id: materialFornecedoresTable.material_id,
    fornecedor_id: materialFornecedoresTable.fornecedor_id,
    fornecedor_nome: fornecedoresTable.razao_social,
    preco_unitario: materialFornecedoresTable.preco_unitario,
    prazo_medio_dias: materialFornecedoresTable.prazo_medio_dias,
    unidade: materialFornecedoresTable.unidade,
    quantidade_minima: materialFornecedoresTable.quantidade_minima,
    observacoes: materialFornecedoresTable.observacoes,
    updated_at: materialFornecedoresTable.updated_at,
  })
    .from(materialFornecedoresTable)
    .leftJoin(fornecedoresTable, eq(materialFornecedoresTable.fornecedor_id, fornecedoresTable.id))
    .where(eq(materialFornecedoresTable.material_id, id));

  const preco_historico = await db.select().from(precoHistoricoTable).where(eq(precoHistoricoTable.material_id, id)).orderBy(precoHistoricoTable.created_at).limit(10);
  const movs = await db.select().from(movimentacoesTable).where(eq(movimentacoesTable.material_id, id)).orderBy(movimentacoesTable.created_at).limit(10);

  const r = rows[0]!;
  res.json({
    ...r,
    estoque_atual: parseFloat(String(r.estoque_atual ?? "0")),
    estoque_minimo: parseFloat(String(r.estoque_minimo ?? "0")),
    estoque_critico: parseFloat(String(r.estoque_atual ?? "0")) <= parseFloat(String(r.estoque_minimo ?? "0")),
    fornecedores,
    preco_historico,
    movimentacoes_recentes: movs,
  });
});

router.patch("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = { ...req.body as object, updated_at: new Date() };
  const [row] = await db.update(materiaisTable).set(data as typeof materiaisTable.$inferInsert).where(eq(materiaisTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Material não encontrado" }); return; }
  res.json(row);
});

router.delete("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  await db.update(materiaisTable).set({ ativo: false }).where(eq(materiaisTable.id, id));
  res.json({ ok: true });
});

router.get("/:id/fornecedores", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select({
    id: materialFornecedoresTable.id,
    material_id: materialFornecedoresTable.material_id,
    fornecedor_id: materialFornecedoresTable.fornecedor_id,
    fornecedor_nome: fornecedoresTable.razao_social,
    preco_unitario: materialFornecedoresTable.preco_unitario,
    prazo_medio_dias: materialFornecedoresTable.prazo_medio_dias,
    unidade: materialFornecedoresTable.unidade,
    quantidade_minima: materialFornecedoresTable.quantidade_minima,
    observacoes: materialFornecedoresTable.observacoes,
    updated_at: materialFornecedoresTable.updated_at,
  })
    .from(materialFornecedoresTable)
    .leftJoin(fornecedoresTable, eq(materialFornecedoresTable.fornecedor_id, fornecedoresTable.id))
    .where(eq(materialFornecedoresTable.material_id, id));
  res.json(rows);
});

router.post("/:id/fornecedores", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = { ...req.body as object, material_id: id };
  const [row] = await db.insert(materialFornecedoresTable).values(data as typeof materialFornecedoresTable.$inferInsert).returning();
  res.status(201).json(row);
});

router.get("/:id/preco-historico", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select({
    id: precoHistoricoTable.id,
    material_id: precoHistoricoTable.material_id,
    codv2: precoHistoricoTable.codv2,
    fornecedor_id: precoHistoricoTable.fornecedor_id,
    fornecedor_nome: fornecedoresTable.razao_social,
    occ_id: precoHistoricoTable.occ_id,
    preco: precoHistoricoTable.preco,
    quantidade: precoHistoricoTable.quantidade,
    variacao: precoHistoricoTable.variacao,
    created_at: precoHistoricoTable.created_at,
  })
    .from(precoHistoricoTable)
    .leftJoin(fornecedoresTable, eq(precoHistoricoTable.fornecedor_id, fornecedoresTable.id))
    .where(eq(precoHistoricoTable.material_id, id))
    .orderBy(precoHistoricoTable.created_at);
  res.json(rows);
});

export default router;
