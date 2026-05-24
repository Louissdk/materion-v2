import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

export async function gerarNumeroOcc(): Promise<string> {
  const result = await db.execute(sql`SELECT COUNT(*) as total FROM occs`);
  const rows = result.rows as Array<{ total: string }>;
  const count = parseInt(rows[0]?.total ?? "0") + 1;
  const ano = new Date().getFullYear();
  return `OCC-${ano}-${String(count).padStart(4, "0")}`;
}

export async function gerarNumeroOrcamento(): Promise<string> {
  const result = await db.execute(sql`SELECT COUNT(*) as total FROM orcamentos`);
  const rows = result.rows as Array<{ total: string }>;
  const count = parseInt(rows[0]?.total ?? "0") + 1;
  const ano = new Date().getFullYear();
  return `ORC-${ano}-${String(count).padStart(4, "0")}`;
}

export async function gerarNumeroPedido(): Promise<string> {
  const result = await db.execute(sql`SELECT COUNT(*) as total FROM pedidos_fabrica`);
  const rows = result.rows as Array<{ total: string }>;
  const count = parseInt(rows[0]?.total ?? "0") + 1;
  const ano = new Date().getFullYear();
  return `PF-${ano}-${String(count).padStart(4, "0")}`;
}

export function gerarTokenPortal(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}
