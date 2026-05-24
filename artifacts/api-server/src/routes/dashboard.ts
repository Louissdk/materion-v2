import { Router } from "express";
import { db, occsTable, fornecedoresTable, materiaisTable, occPagamentosTable, alertasEstoqueTable, pedidosFabricaTable } from "@workspace/db";
import { eq, and, lte, count, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/", requireAuth, async (_req, res): Promise<void> => {
  const now = new Date();
  const proximos7Dias = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const totalOccs = await db.select({ count: count() }).from(occsTable);
  const occsAbertas = await db.select({ count: count() }).from(occsTable).where(
    sql`${occsTable.status} NOT IN ('Finalizada', 'Recebida')`
  );
  const occsAtrasadas = await db.select({ count: count() }).from(occsTable).where(eq(occsTable.atrasada, true));
  const totalFornecedores = await db.select({ count: count() }).from(fornecedoresTable).where(eq(fornecedoresTable.ativo, true));
  const materiais = await db.select().from(materiaisTable).where(eq(materiaisTable.ativo, true));
  const materiaisEmAlerta = materiais.filter(m => parseFloat(String(m.estoque_atual ?? "0")) <= parseFloat(String(m.estoque_minimo ?? "0"))).length;

  const pagamentosVencendo = await db.select({ count: count() }).from(occPagamentosTable).where(
    and(eq(occPagamentosTable.status, "Pendente"), lte(occPagamentosTable.data_vencimento, proximos7Dias))
  );

  const valorAberto = await db.select({ sum: sql<string>`coalesce(sum(total_valor::numeric), 0)` }).from(occsTable).where(
    sql`${occsTable.status} NOT IN ('Finalizada', 'Cancelada')`
  );

  const pedidosPendentes = await db.select({ count: count() }).from(pedidosFabricaTable).where(eq(pedidosFabricaTable.status, "Pendente"));

  // Alertas
  const alertas = [];
  const materiaisCriticos = materiais.filter(m => parseFloat(String(m.estoque_atual ?? "0")) <= parseFloat(String(m.estoque_minimo ?? "0")));
  for (const m of materiaisCriticos.slice(0, 5)) {
    alertas.push({ id: `mat-${m.id}`, tipo: "estoque_critico", mensagem: `${m.codv2} - ${m.nome}: estoque crítico (${m.estoque_atual}/${m.estoque_minimo} ${m.unidade})`, nivel: "critical", material_id: m.id, occ_id: null });
  }

  const atrasadas = await db.select({ id: occsTable.id, numero: occsTable.numero }).from(occsTable).where(eq(occsTable.atrasada, true)).limit(5);
  for (const o of atrasadas) {
    alertas.push({ id: `occ-${o.id}`, tipo: "occ_atrasada", mensagem: `OCC ${o.numero} está atrasada`, nivel: "warning", material_id: null, occ_id: o.id });
  }

  // OCC por status
  const allOccs = await db.select({ status: occsTable.status }).from(occsTable);
  const statusCount: Record<string, number> = {};
  for (const o of allOccs) statusCount[o.status] = (statusCount[o.status] ?? 0) + 1;
  const occsPorStatus = Object.entries(statusCount).map(([status, count]) => ({ status, count }));

  // Gastos recentes (últimos 6 meses)
  const gastos = [];
  const meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const startMes = new Date(d.getFullYear(), d.getMonth(), 1);
    const endMes = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
    const pagsMes = await db.select().from(occPagamentosTable)
      .where(and(sql`${occPagamentosTable.data_vencimento} >= ${startMes}`, sql`${occPagamentosTable.data_vencimento} <= ${endMes}`));
    gastos.push({
      mes: d.getMonth() + 1, ano: d.getFullYear(), label: meses[d.getMonth()]!,
      total: pagsMes.reduce((acc, p) => acc + parseFloat(String(p.valor ?? "0")), 0),
      pago: pagsMes.filter(p => p.status === "Pago").reduce((acc, p) => acc + parseFloat(String(p.valor ?? "0")), 0),
      pendente: pagsMes.filter(p => p.status === "Pendente").reduce((acc, p) => acc + parseFloat(String(p.valor ?? "0")), 0),
    });
  }

  // Próximos pagamentos
  const proxPagamentos = await db.select({
    id: occPagamentosTable.id, occ_id: occPagamentosTable.occ_id, descricao: occPagamentosTable.descricao,
    valor: occPagamentosTable.valor, data_vencimento: occPagamentosTable.data_vencimento,
    status: occPagamentosTable.status, occ_numero: occsTable.numero, fornecedor_nome: fornecedoresTable.razao_social,
  }).from(occPagamentosTable)
    .leftJoin(occsTable, eq(occPagamentosTable.occ_id, occsTable.id))
    .leftJoin(fornecedoresTable, eq(occsTable.fornecedor_id, fornecedoresTable.id))
    .where(and(eq(occPagamentosTable.status, "Pendente"), lte(occPagamentosTable.data_vencimento, proximos7Dias)))
    .limit(10);

  res.json({
    kpis: {
      total_occs: totalOccs[0]?.count ?? 0,
      occs_abertas: occsAbertas[0]?.count ?? 0,
      occs_atrasadas: occsAtrasadas[0]?.count ?? 0,
      total_fornecedores: totalFornecedores[0]?.count ?? 0,
      materiais_em_alerta: materiaisEmAlerta,
      pagamentos_vencendo: pagamentosVencendo[0]?.count ?? 0,
      valor_total_em_aberto: parseFloat(String(valorAberto[0]?.sum ?? "0")),
      pedidos_pendentes: pedidosPendentes[0]?.count ?? 0,
    },
    alertas,
    occs_por_status: occsPorStatus,
    gastos_recentes: gastos,
    materiais_criticos: materiaisCriticos.slice(0, 5).map(m => ({ ...m, estoque_atual: parseFloat(String(m.estoque_atual ?? "0")), estoque_minimo: parseFloat(String(m.estoque_minimo ?? "0")), estoque_critico: true })),
    pagamentos_proximos: proxPagamentos.map(p => ({ ...p, valor: parseFloat(String(p.valor ?? "0")) })),
  });
});

export default router;
