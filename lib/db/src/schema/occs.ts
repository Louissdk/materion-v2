import { pgTable, serial, text, boolean, timestamp, numeric, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { fornecedoresTable } from "./fornecedores";

export const occStatusEnum = pgEnum("occ_status", [
  "Rascunho", "Enviada", "Em Negociação", "Respondida", "Aprovada",
  "Comprada", "Em Produção", "Em Rota", "Recebida", "Finalizada"
]);

export const prioridadeEnum = pgEnum("prioridade_enum", ["Baixa", "Normal", "Alta", "Urgente"]);

export const occsTable = pgTable("occs", {
  id: serial("id").primaryKey(),
  numero: text("numero").notNull().unique(),
  fornecedor_id: integer("fornecedor_id").notNull().references(() => fornecedoresTable.id),
  status: occStatusEnum("status").notNull().default("Rascunho"),
  prioridade: prioridadeEnum("prioridade").notNull().default("Normal"),
  data_entrega: timestamp("data_entrega"),
  data_envio: timestamp("data_envio"),
  data_recebimento: timestamp("data_recebimento"),
  atrasada: boolean("atrasada").notNull().default(false),
  observacoes: text("observacoes"),
  total_valor: numeric("total_valor", { precision: 15, scale: 2 }).notNull().default("0"),
  template_id: integer("template_id"),
  created_by: integer("created_by"),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const occItensTable = pgTable("occ_itens", {
  id: serial("id").primaryKey(),
  occ_id: integer("occ_id").notNull().references(() => occsTable.id),
  material_id: integer("material_id").notNull(),
  codv2: text("codv2").notNull(),
  nome_material: text("nome_material").notNull(),
  quantidade: numeric("quantidade", { precision: 15, scale: 4 }).notNull(),
  quantidade_recebida: numeric("quantidade_recebida", { precision: 15, scale: 4 }),
  preco_unitario: numeric("preco_unitario", { precision: 15, scale: 4 }).notNull().default("0"),
  unidade: text("unidade").notNull(),
  subtotal: numeric("subtotal", { precision: 15, scale: 2 }).notNull().default("0"),
});

export const occTimelineTable = pgTable("occ_timeline", {
  id: serial("id").primaryKey(),
  occ_id: integer("occ_id").notNull().references(() => occsTable.id),
  status_anterior: text("status_anterior"),
  status_novo: text("status_novo").notNull(),
  comentario: text("comentario"),
  usuario_id: integer("usuario_id"),
  usuario_nome: text("usuario_nome").notNull().default("Sistema"),
  created_at: timestamp("created_at").notNull().defaultNow(),
});

export const occPagamentosTable = pgTable("occ_pagamentos", {
  id: serial("id").primaryKey(),
  occ_id: integer("occ_id").notNull().references(() => occsTable.id),
  descricao: text("descricao").notNull(),
  valor: numeric("valor", { precision: 15, scale: 2 }).notNull(),
  data_vencimento: timestamp("data_vencimento").notNull(),
  data_pagamento: timestamp("data_pagamento"),
  status: text("status").notNull().default("Pendente"),
  forma_pagamento: text("forma_pagamento"),
  observacoes: text("observacoes"),
  created_at: timestamp("created_at").notNull().defaultNow(),
});

export const insertOccSchema = createInsertSchema(occsTable).omit({ id: true, numero: true, created_at: true, updated_at: true });
export type InsertOcc = z.infer<typeof insertOccSchema>;
export type Occ = typeof occsTable.$inferSelect;
