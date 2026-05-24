import { pgTable, serial, text, timestamp, numeric, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { setoresTable } from "./setores";
import { materiaisTable } from "./materiais";

export const estoquePorSetorTable = pgTable("estoque_por_setor", {
  id: serial("id").primaryKey(),
  material_id: integer("material_id").notNull().references(() => materiaisTable.id),
  setor_id: integer("setor_id").notNull().references(() => setoresTable.id),
  quantidade: numeric("quantidade", { precision: 15, scale: 4 }).notNull().default("0"),
  localizacao: text("localizacao"),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const insertEstoquePorSetorSchema = createInsertSchema(estoquePorSetorTable).omit({ id: true, updated_at: true });
export type InsertEstoquePorSetor = z.infer<typeof insertEstoquePorSetorSchema>;
export type EstoquePorSetor = typeof estoquePorSetorTable.$inferSelect;
