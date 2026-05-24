import { pgTable, serial, text, boolean, timestamp, numeric, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { setoresTable } from "./setores";

export const materiaisTable = pgTable("materiais", {
  id: serial("id").primaryKey(),
  codv2: text("codv2").notNull().unique(),
  nome: text("nome").notNull(),
  descricao: text("descricao"),
  categoria: text("categoria"),
  unidade: text("unidade").notNull().default("UN"),
  estoque_atual: numeric("estoque_atual", { precision: 15, scale: 4 }).notNull().default("0"),
  estoque_minimo: numeric("estoque_minimo", { precision: 15, scale: 4 }).notNull().default("0"),
  estoque_projetado: numeric("estoque_projetado", { precision: 15, scale: 4 }),
  setor_id: integer("setor_id").references(() => setoresTable.id),
  localizacao_setor: text("localizacao_setor"),
  ativo: boolean("ativo").notNull().default(true),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const materialFornecedoresTable = pgTable("material_fornecedores", {
  id: serial("id").primaryKey(),
  material_id: integer("material_id").notNull().references(() => materiaisTable.id),
  fornecedor_id: integer("fornecedor_id").notNull(),
  preco_unitario: numeric("preco_unitario", { precision: 15, scale: 4 }),
  prazo_medio_dias: integer("prazo_medio_dias"),
  unidade: text("unidade"),
  quantidade_minima: numeric("quantidade_minima", { precision: 15, scale: 4 }),
  observacoes: text("observacoes"),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const precoHistoricoTable = pgTable("preco_historico", {
  id: serial("id").primaryKey(),
  material_id: integer("material_id").notNull().references(() => materiaisTable.id),
  codv2: text("codv2").notNull(),
  fornecedor_id: integer("fornecedor_id").notNull(),
  occ_id: integer("occ_id"),
  preco: numeric("preco", { precision: 15, scale: 4 }).notNull(),
  quantidade: numeric("quantidade", { precision: 15, scale: 4 }),
  variacao: numeric("variacao", { precision: 10, scale: 4 }),
  created_at: timestamp("created_at").notNull().defaultNow(),
});

export const insertMaterialSchema = createInsertSchema(materiaisTable).omit({ id: true, created_at: true, updated_at: true });
export type InsertMaterial = z.infer<typeof insertMaterialSchema>;
export type Material = typeof materiaisTable.$inferSelect;
