import { pgTable, serial, text, boolean, timestamp, numeric, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const pedidosFabricaTable = pgTable("pedidos_fabrica", {
  id: serial("id").primaryKey(),
  numero: text("numero").notNull().unique(),
  setor_solicitante: text("setor_solicitante").notNull(),
  solicitante_id: integer("solicitante_id"),
  solicitante_nome: text("solicitante_nome").notNull(),
  status: text("status").notNull().default("Pendente"),
  prioridade: text("prioridade").notNull().default("Normal"),
  data_necessaria: timestamp("data_necessaria"),
  observacoes: text("observacoes"),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const pedidoFabricaItensTable = pgTable("pedido_fabrica_itens", {
  id: serial("id").primaryKey(),
  pedido_fabrica_id: integer("pedido_fabrica_id").notNull().references(() => pedidosFabricaTable.id),
  material_id: integer("material_id"),
  codv2: text("codv2"),
  descricao_item: text("descricao_item").notNull(),
  quantidade: numeric("quantidade", { precision: 15, scale: 4 }).notNull(),
  unidade: text("unidade").notNull(),
  justificativa: text("justificativa"),
});

export const pedidoFabricaHistoricoTable = pgTable("pedido_fabrica_historico", {
  id: serial("id").primaryKey(),
  pedido_fabrica_id: integer("pedido_fabrica_id").notNull().references(() => pedidosFabricaTable.id),
  status_anterior: text("status_anterior"),
  status_novo: text("status_novo").notNull(),
  observacoes: text("observacoes"),
  usuario_nome: text("usuario_nome"),
  created_at: timestamp("created_at").notNull().defaultNow(),
});

export const insertPedidoFabricaSchema = createInsertSchema(pedidosFabricaTable).omit({ id: true, numero: true, created_at: true, updated_at: true });
export type InsertPedidoFabrica = z.infer<typeof insertPedidoFabricaSchema>;
export type PedidoFabrica = typeof pedidosFabricaTable.$inferSelect;
