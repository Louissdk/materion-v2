import { pgTable, serial, text, boolean, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { occsTable } from "./occs";
import { fornecedoresTable } from "./fornecedores";

export const portaisTable = pgTable("portais", {
  id: serial("id").primaryKey(),
  token: text("token").notNull().unique(),
  occ_id: integer("occ_id").notNull().references(() => occsTable.id),
  fornecedor_id: integer("fornecedor_id").notNull().references(() => fornecedoresTable.id),
  status: text("status").notNull().default("Rascunho"),
  titulo: text("titulo"),
  validade_resposta: timestamp("validade_resposta"),
  condicoes_especiais: text("condicoes_especiais"),
  mensagem_fornecedor: text("mensagem_fornecedor"),
  requer_aprovacao_diretoria: boolean("requer_aprovacao_diretoria").notNull().default(false),
  notificacao_email_enviada: boolean("notificacao_email_enviada").notNull().default(false),
  respondido_em: timestamp("respondido_em"),
  respondido_por_nome: text("respondido_por_nome"),
  respondido_por_email: text("respondido_por_email"),
  observacoes_fornecedor: text("observacoes_fornecedor"),
  acessos: integer("acessos").notNull().default(0),
  aprovado_por: integer("aprovado_por"),
  aprovado_em: timestamp("aprovado_em"),
  created_by: integer("created_by"),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const portalItensRespostaTable = pgTable("portal_itens_resposta", {
  id: serial("id").primaryKey(),
  portal_id: integer("portal_id").notNull().references(() => portaisTable.id),
  occ_item_id: integer("occ_item_id"),
  material_id: integer("material_id"),
  codv2: text("codv2"),
  descricao_item: text("descricao_item"),
  quantidade: text("quantidade"),
  unidade: text("unidade"),
  preco_unitario_proposto: text("preco_unitario_proposto"),
  disponivel: boolean("disponivel").notNull().default(true),
  observacoes: text("observacoes"),
});

export const insertPortalSchema = createInsertSchema(portaisTable).omit({ id: true, token: true, created_at: true, updated_at: true });
export type InsertPortal = z.infer<typeof insertPortalSchema>;
export type Portal = typeof portaisTable.$inferSelect;
