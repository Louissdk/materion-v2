import { pgTable, serial, text, timestamp, numeric, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const movimentacaoTipoEnum = pgEnum("movimentacao_tipo", [
  "Entrada", "Saída", "Transferência", "Ajuste", "Consumo"
]);

export const movimentacoesTable = pgTable("movimentacoes", {
  id: serial("id").primaryKey(),
  tipo: movimentacaoTipoEnum("tipo").notNull(),
  material_id: integer("material_id").notNull(),
  codv2: text("codv2").notNull(),
  quantidade: numeric("quantidade", { precision: 15, scale: 4 }).notNull(),
  unidade: text("unidade").notNull(),
  setor_origem_id: integer("setor_origem_id"),
  setor_destino_id: integer("setor_destino_id"),
  occ_id: integer("occ_id"),
  justificativa: text("justificativa"),
  usuario_id: integer("usuario_id"),
  usuario_nome: text("usuario_nome"),
  created_at: timestamp("created_at").notNull().defaultNow(),
});

export const insertMovimentacaoSchema = createInsertSchema(movimentacoesTable).omit({ id: true, created_at: true });
export type InsertMovimentacao = z.infer<typeof insertMovimentacaoSchema>;
export type Movimentacao = typeof movimentacoesTable.$inferSelect;
