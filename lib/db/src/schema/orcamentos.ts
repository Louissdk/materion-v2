import { pgTable, serial, text, timestamp, numeric, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { fornecedoresTable } from "./fornecedores";

export const orcamentosTable = pgTable("orcamentos", {
  id: serial("id").primaryKey(),
  numero: text("numero").notNull().unique(),
  titulo: text("titulo").notNull(),
  descricao: text("descricao"),
  fornecedor_id: integer("fornecedor_id").notNull().references(() => fornecedoresTable.id),
  status: text("status").notNull().default("Cotado"),
  data_cotacao: timestamp("data_cotacao").notNull(),
  data_validade: timestamp("data_validade"),
  total_valor: numeric("total_valor", { precision: 15, scale: 2 }),
  prazo_entrega_dias: integer("prazo_entrega_dias"),
  condicao_pagamento: text("condicao_pagamento"),
  notas_internas: text("notas_internas"),
  pdf_nome: text("pdf_nome"),
  occ_id: integer("occ_id"),
  created_by: integer("created_by"),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const orcamentoItensTable = pgTable("orcamento_itens", {
  id: serial("id").primaryKey(),
  orcamento_id: integer("orcamento_id").notNull().references(() => orcamentosTable.id),
  material_id: integer("material_id"),
  codv2: text("codv2"),
  descricao_item: text("descricao_item").notNull(),
  quantidade: numeric("quantidade", { precision: 15, scale: 4 }).notNull(),
  unidade: text("unidade").notNull(),
  preco_unitario: numeric("preco_unitario", { precision: 15, scale: 4 }).notNull(),
  subtotal: numeric("subtotal", { precision: 15, scale: 2 }).notNull().default("0"),
});

export const insertOrcamentoSchema = createInsertSchema(orcamentosTable).omit({ id: true, numero: true, created_at: true, updated_at: true });
export type InsertOrcamento = z.infer<typeof insertOrcamentoSchema>;
export type Orcamento = typeof orcamentosTable.$inferSelect;
