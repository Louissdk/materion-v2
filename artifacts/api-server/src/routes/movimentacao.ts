import { Router } from "express";
import { db, movimentacoesTable, materiaisTable, setoresTable, estoquePorSetorTable } from "@workspace/db";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import type { JwtPayload } from "../lib/auth";

const router = Router();

router.get("/", requireAuth, async (req, res): Promise<void> => {
  const { material_id, setor_id, tipo, de, ate } = req.query as Record<string, string>;
  const rows = await db.select({
    id: movimentacoesTable.id,
    tipo: movimentacoesTable.tipo,
    material_id: movimentacoesTable.material_id,
    codv2: movimentacoesTable.codv2,
    material_nome: materiaisTable.nome,
    quantidade: movimentacoesTable.quantidade,
    unidade: movimentacoesTable.unidade,
    setor_origem_id: movimentacoesTable.setor_origem_id,
    setor_destino_id: movimentacoesTable.setor_destino_id,
    occ_id: movimentacoesTable.occ_id,
    justificativa: movimentacoesTable.justificativa,
    usuario_nome: movimentacoesTable.usuario_nome,
    created_at: movimentacoesTable.created_at,
  })
    .from(movimentacoesTable)
    .leftJoin(materiaisTable, eq(movimentacoesTable.material_id, materiaisTable.id))
    .orderBy(sql`${movimentacoesTable.created_at} DESC`);

  let filtered = rows;
  if (material_id) filtered = filtered.filter(r => r.material_id === parseInt(material_id));
  if (tipo) filtered = filtered.filter(r => r.tipo === tipo);

  res.json(filtered);
});

router.post("/", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: JwtPayload }).user;
  const data = req.body as { tipo: string; material_id: number; quantidade: number; unidade: string; setor_origem_id?: number; setor_destino_id?: number; justificativa?: string };

  const material = await db.select().from(materiaisTable).where(eq(materiaisTable.id, data.material_id)).limit(1);
  if (!material[0]) { res.status(404).json({ error: "Material não encontrado" }); return; }

  const [row] = await db.insert(movimentacoesTable).values({
    tipo: data.tipo as "Entrada",
    material_id: data.material_id,
    codv2: material[0].codv2,
    quantidade: String(data.quantidade),
    unidade: data.unidade,
    setor_origem_id: data.setor_origem_id,
    setor_destino_id: data.setor_destino_id,
    justificativa: data.justificativa,
    usuario_id: user.id,
    usuario_nome: user.nome,
  }).returning();

  // Update stock levels
  const qty = parseFloat(String(data.quantidade));
  const currentStock = parseFloat(String(material[0].estoque_atual ?? "0"));
  let newStock = currentStock;
  if (data.tipo === "Entrada") newStock += qty;
  else if (data.tipo === "Saída" || data.tipo === "Consumo") newStock -= qty;

  await db.update(materiaisTable).set({ estoque_atual: String(newStock), updated_at: new Date() }).where(eq(materiaisTable.id, data.material_id));

  res.status(201).json(row);
});

export default router;
