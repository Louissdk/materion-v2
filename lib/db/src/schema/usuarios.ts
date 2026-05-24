import { pgTable, serial, text, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const perfilUsuarioEnum = pgEnum("perfil_usuario", [
  "Admin", "Comprador", "Gerente", "Almoxarife", "Producao", "Visualizador"
]);

export const usuariosTable = pgTable("usuarios", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  username: text("username").notNull().unique(),
  senha_hash: text("senha_hash").notNull(),
  perfil: perfilUsuarioEnum("perfil").notNull().default("Visualizador"),
  ativo: boolean("ativo").notNull().default(true),
  ultimo_login: timestamp("ultimo_login"),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUsuarioSchema = createInsertSchema(usuariosTable).omit({ id: true, senha_hash: true, created_at: true, updated_at: true });
export type InsertUsuario = z.infer<typeof insertUsuarioSchema>;
export type Usuario = typeof usuariosTable.$inferSelect;
