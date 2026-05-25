import { Router } from "express";
import { db, precoHistoricoTable, materiaisTable, fornecedoresTable, occsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/", requireAuth, async (req, res): Promise<void> => {
  const { material_id, fornecedor_id, codv2 } = req.query as Record<string, string | undefined>;
  let q = db.select({
    id: precoHistoricoTable.id,
    material_id: precoHistoricoTable.material_id,
    codv2: precoHistoricoTable.codv2,
    fornecedor_id: precoHistoricoTable.fornecedor_id,
    fornecedor_nome: fornecedoresTable.razao_social,
    occ_id: precoHistoricoTable.occ_id,
    occ_numero: occsTable.numero,
    preco: precoHistoricoTable.preco,
    quantidade: precoHistoricoTable.quantidade,
    variacao: precoHistoricoTable.variacao,
    created_at: precoHistoricoTable.created_at,
    material_nome: materiaisTable.nome,
  }).from(precoHistoricoTable)
    .leftJoin(materiaisTable, eq(precoHistoricoTable.material_id, materiaisTable.id))
    .leftJoin(fornecedoresTable, eq(precoHistoricoTable.fornecedor_id, fornecedoresTable.id))
    .leftJoin(occsTable, eq(precoHistoricoTable.occ_id, occsTable.id))
    .$dynamic();

  const rows = await q.orderBy(desc(precoHistoricoTable.created_at)).limit(500);
  const filtered = rows.filter(r => {
    if (material_id && String(r.material_id) !== material_id) return false;
    if (fornecedor_id && String(r.fornecedor_id) !== fornecedor_id) return false;
    if (codv2 && r.codv2 !== codv2) return false;
    return true;
  });
  res.json(filtered);
});

router.post("/", requireAuth, async (req, res): Promise<void> => {
  const data = req.body as typeof precoHistoricoTable.$inferInsert;
  const [row] = await db.insert(precoHistoricoTable).values(data).returning();
  res.status(201).json(row);
});

router.get("/material/:material_id", requireAuth, async (req, res): Promise<void> => {
  const material_id = parseInt(String(req.params["material_id"] ?? ""));
  const rows = await db.select({
    id: precoHistoricoTable.id,
    codv2: precoHistoricoTable.codv2,
    fornecedor_id: precoHistoricoTable.fornecedor_id,
    fornecedor_nome: fornecedoresTable.razao_social,
    occ_id: precoHistoricoTable.occ_id,
    preco: precoHistoricoTable.preco,
    quantidade: precoHistoricoTable.quantidade,
    variacao: precoHistoricoTable.variacao,
    created_at: precoHistoricoTable.created_at,
  }).from(precoHistoricoTable)
    .leftJoin(fornecedoresTable, eq(precoHistoricoTable.fornecedor_id, fornecedoresTable.id))
    .where(eq(precoHistoricoTable.material_id, material_id))
    .orderBy(desc(precoHistoricoTable.created_at))
    .limit(200);
  res.json(rows);
});

export default router;
