import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const setoresTable = pgTable("setores", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  codigo: text("codigo").notNull().unique(),
  responsavel: text("responsavel"),
  localizacao: text("localizacao"),
  observacoes: text("observacoes"),
  ativo: boolean("ativo").notNull().default(true),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const insertSetorSchema = createInsertSchema(setoresTable).omit({ id: true, created_at: true, updated_at: true });
export type InsertSetor = z.infer<typeof insertSetorSchema>;
export type Setor = typeof setoresTable.$inferSelect;
