import { Router } from "express";
import { db, usuariosTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requirePerfil, hashPassword } from "../lib/auth";

const router = Router();

router.get("/", requireAuth, async (_req, res): Promise<void> => {
  const users = await db.select({
    id: usuariosTable.id,
    nome: usuariosTable.nome,
    username: usuariosTable.username,
    perfil: usuariosTable.perfil,
    ativo: usuariosTable.ativo,
    ultimo_login: usuariosTable.ultimo_login,
    created_at: usuariosTable.created_at,
  }).from(usuariosTable).orderBy(usuariosTable.nome);
  res.json(users);
});

router.post("/", requireAuth, requirePerfil("Admin"), async (req, res): Promise<void> => {
  const { nome, username, senha, perfil } = req.body as { nome: string; username: string; senha: string; perfil: string };
  if (!nome || !username || !senha || !perfil) {
    res.status(400).json({ error: "Campos obrigatórios: nome, username, senha, perfil" });
    return;
  }
  const existing = await db.select().from(usuariosTable).where(eq(usuariosTable.username, username)).limit(1);
  if (existing.length > 0) {
    res.status(400).json({ error: "Username já em uso" });
    return;
  }
  const senha_hash = hashPassword(senha);
  const [user] = await db.insert(usuariosTable).values({ nome, username, senha_hash, perfil: perfil as "Admin" }).returning();
  res.status(201).json({ id: user!.id, nome: user!.nome, username: user!.username, perfil: user!.perfil, ativo: user!.ativo, created_at: user!.created_at });
});

router.get("/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const users = await db.select().from(usuariosTable).where(eq(usuariosTable.id, id)).limit(1);
  const u = users[0];
  if (!u) { res.status(404).json({ error: "Usuário não encontrado" }); return; }
  res.json({ id: u.id, nome: u.nome, username: u.username, perfil: u.perfil, ativo: u.ativo, ultimo_login: u.ultimo_login, created_at: u.created_at });
});

router.patch("/:id", requireAuth, requirePerfil("Admin"), async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  const { nome, username, senha, perfil, ativo } = req.body as { nome?: string; username?: string; senha?: string; perfil?: string; ativo?: boolean };
  const updates: Record<string, unknown> = { updated_at: new Date() };
  if (nome !== undefined) updates["nome"] = nome;
  if (username !== undefined) updates["username"] = username;
  if (perfil !== undefined) updates["perfil"] = perfil;
  if (ativo !== undefined) updates["ativo"] = ativo;
  if (senha) updates["senha_hash"] = hashPassword(senha);
  const [updated] = await db.update(usuariosTable).set(updates as unknown as typeof usuariosTable.$inferInsert).where(eq(usuariosTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Usuário não encontrado" }); return; }
  res.json({ id: updated.id, nome: updated.nome, username: updated.username, perfil: updated.perfil, ativo: updated.ativo, created_at: updated.created_at });
});

router.delete("/:id", requireAuth, requirePerfil("Admin"), async (req, res): Promise<void> => {
  const id = parseInt(String(req.params["id"] ?? ""));
  await db.delete(usuariosTable).where(eq(usuariosTable.id, id));
  res.json({ ok: true });
});

export default router;
