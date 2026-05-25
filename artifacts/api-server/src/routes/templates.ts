import { Router } from "express";
import { db, templatesTable, occsTable, occItensTable, occTimelineTable, fornecedoresTable, materiaisTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import type { JwtPayload } from "../lib/auth";
import { gerarNumeroOcc } from "../lib/numero";

const router = Router();

router.get("/", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db.select({
    id: templatesTable.id,
    nome: templatesTable.nome,
    descricao: templatesTable.descricao,
    tipo: templatesTable.tipo,
    favorito: templatesTable.favorito,
    contagem_uso: templatesTable.contagem_uso,
    fornecedor_id: templatesTable.fornecedor_id,
    fornecedor_nome: fornecedoresTable.razao_social,
    itens: templatesTable.itens,
    created_at: templatesTable.created_at,
    updated_at: templatesTable.updated_at,
  })
    .from(templatesTable)
    .leftJoin(fornecedoresTable, eq(templatesTable.fornecedor_id, fornecedoresTable.id))
    .orderBy(desc(templatesTable.favorito), templatesTable.nome);
  res.json(rows);
});

router.post("/", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: JwtPayload }).user;
  const { nome, descricao, tipo, fornecedor_id, itens } = req.body as {
    nome: string; descricao?: string; tipo?: string; fornecedor_id?: number;
    itens?: Array<{ material_id: number; codv2: string; nome_material: string; quantidade: number; unidade: string; preco_unitario?: number }>;
  };
  if (!nome) { res.status(400).json({ error: "Nome é obrigatório", code: "VALIDATION_ERROR" }); return; }

  const [row] = await db.insert(templatesTable).values({
    nome, descricao, tipo: tipo ?? "Padrão", fornecedor_id, itens: itens ?? [], created_by: user.id,
  }).returning();
  res.status(201).json(row);
});

router.get("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const rows = await db.select({
    id: templatesTable.id, nome: templatesTable.nome, descricao: templatesTable.descricao,
    tipo: templatesTable.tipo, favorito: templatesTable.favorito, contagem_uso: templatesTable.contagem_uso,
    fornecedor_id: templatesTable.fornecedor_id, fornecedor_nome: fornecedoresTable.razao_social,
    itens: templatesTable.itens, created_at: templatesTable.created_at,
  }).from(templatesTable)
    .leftJoin(fornecedoresTable, eq(templatesTable.fornecedor_id, fornecedoresTable.id))
    .where(eq(templatesTable.id, id)).limit(1);
  if (!rows[0]) { res.status(404).json({ error: "Template não encontrado", code: "NOT_FOUND" }); return; }
  res.json(rows[0]);
});

router.patch("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const data = { ...req.body as object, updated_at: new Date() };
  const [row] = await db.update(templatesTable).set(data as typeof templatesTable.$inferInsert).where(eq(templatesTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Template não encontrado", code: "NOT_FOUND" }); return; }
  res.json(row);
});

router.delete("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  await db.delete(templatesTable).where(eq(templatesTable.id, id));
  res.status(204).end();
});

router.patch("/:id/favorite", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const current = await db.select().from(templatesTable).where(eq(templatesTable.id, id)).limit(1);
  if (!current[0]) { res.status(404).json({ error: "Template não encontrado", code: "NOT_FOUND" }); return; }
  const [row] = await db.update(templatesTable).set({ favorito: !current[0].favorito, updated_at: new Date() }).where(eq(templatesTable.id, id)).returning();
  res.json(row);
});

router.post("/:id/duplicate", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const current = await db.select().from(templatesTable).where(eq(templatesTable.id, id)).limit(1);
  if (!current[0]) { res.status(404).json({ error: "Template não encontrado", code: "NOT_FOUND" }); return; }
  const { id: _id, created_at, updated_at, contagem_uso, ...rest } = current[0];
  const [row] = await db.insert(templatesTable).values({ ...rest, nome: `${current[0].nome} (Cópia)`, favorito: false }).returning();
  res.status(201).json(row);
});

// Create OCC from template
router.post("/:id/usar", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: JwtPayload }).user;
  const id = parseInt(String(req.params["id"] ?? ""));
  const current = await db.select({
    id: templatesTable.id, nome: templatesTable.nome, fornecedor_id: templatesTable.fornecedor_id,
    itens: templatesTable.itens, contagem_uso: templatesTable.contagem_uso,
  }).from(templatesTable).where(eq(templatesTable.id, id)).limit(1);

  if (!current[0]) { res.status(404).json({ error: "Template não encontrado", code: "NOT_FOUND" }); return; }

  const { prioridade, data_entrega, observacoes, fornecedor_id } = req.body as {
    prioridade?: string; data_entrega?: string; observacoes?: string; fornecedor_id?: number;
  };

  const fid = fornecedor_id ?? current[0].fornecedor_id;
  if (!fid) { res.status(400).json({ error: "Fornecedor é obrigatório para criar OCC a partir do template", code: "VALIDATION_ERROR" }); return; }

  const forn = await db.select().from(fornecedoresTable).where(eq(fornecedoresTable.id, fid)).limit(1);
  if (!forn[0] || !forn[0].ativo) {
    res.status(422).json({ error: "Fornecedor não encontrado ou inativo", code: "FORBIDDEN" }); return;
  }

  const numero = await gerarNumeroOcc();
  const [occ] = await db.insert(occsTable).values({
    numero, fornecedor_id: fid, prioridade: (prioridade ?? "Normal") as "Normal",
    data_entrega: data_entrega ? new Date(data_entrega) : undefined,
    observacoes: observacoes ?? `Gerado a partir do template: ${current[0].nome}`,
    template_id: id, created_by: user.id,
  }).returning();

  const templateItens = (current[0].itens as Array<{ material_id: number; codv2: string; nome_material: string; quantidade: number; unidade: string; preco_unitario?: number }>) ?? [];
  for (const item of templateItens) {
    // Get current material data
    const mat = await db.select().from(materiaisTable).where(eq(materiaisTable.id, item.material_id)).limit(1);
    if (mat[0]) {
      const subtotal = (item.preco_unitario ?? 0) * item.quantidade;
      await db.insert(occItensTable).values({
        occ_id: occ!.id, material_id: item.material_id, codv2: mat[0].codv2,
        nome_material: mat[0].nome, quantidade: String(item.quantidade),
        preco_unitario: String(item.preco_unitario ?? 0), unidade: item.unidade, subtotal: String(subtotal),
      });
    }
  }

  if (templateItens.length > 0) {
    const itensDb = await db.select().from(occItensTable).where(eq(occItensTable.occ_id, occ!.id));
    const total = itensDb.reduce((acc, i) => acc + parseFloat(String(i.subtotal ?? "0")), 0);
    await db.update(occsTable).set({ total_valor: String(total) }).where(eq(occsTable.id, occ!.id));
  }

  await db.insert(occTimelineTable).values({ occ_id: occ!.id, status_novo: "Rascunho", usuario_id: user.id, usuario_nome: user.nome });

  // Increment usage count
  await db.update(templatesTable).set({ contagem_uso: (current[0].contagem_uso ?? 0) + 1, updated_at: new Date() }).where(eq(templatesTable.id, id));

  res.status(201).json({ occ_id: occ!.id, occ_numero: occ!.numero });
});

export default router;
