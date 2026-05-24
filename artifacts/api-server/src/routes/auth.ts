import { Router } from "express";
import { db, usuariosTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { signToken, comparePassword, requireAuth } from "../lib/auth";
import type { JwtPayload } from "../lib/auth";

const router = Router();

router.post("/login", async (req, res): Promise<void> => {
  const { username, password } = req.body as { username?: string; password?: string };
  if (!username || !password) {
    res.status(400).json({ error: "Username e senha são obrigatórios" });
    return;
  }
  const users = await db.select().from(usuariosTable).where(eq(usuariosTable.username, username)).limit(1);
  const user = users[0];
  if (!user || !user.ativo) {
    res.status(401).json({ error: "Credenciais inválidas" });
    return;
  }
  if (!comparePassword(password, user.senha_hash)) {
    res.status(401).json({ error: "Credenciais inválidas" });
    return;
  }
  await db.update(usuariosTable).set({ ultimo_login: new Date() }).where(eq(usuariosTable.id, user.id));
  const token = signToken({ id: user.id, username: user.username, perfil: user.perfil, nome: user.nome });
  res.json({
    token,
    user: { id: user.id, nome: user.nome, username: user.username, perfil: user.perfil, ativo: user.ativo, created_at: user.created_at },
  });
});

router.get("/me", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: JwtPayload }).user;
  const users = await db.select().from(usuariosTable).where(eq(usuariosTable.id, user.id)).limit(1);
  const u = users[0];
  if (!u) { res.status(404).json({ error: "Usuário não encontrado" }); return; }
  res.json({ id: u.id, nome: u.nome, username: u.username, perfil: u.perfil, ativo: u.ativo, ultimo_login: u.ultimo_login, created_at: u.created_at });
});

router.post("/logout", requireAuth, (_req, res): void => {
  res.json({ ok: true });
});

export default router;
