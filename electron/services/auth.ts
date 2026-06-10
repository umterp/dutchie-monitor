import bcrypt from 'bcryptjs';
import { getDb } from './database';

const SALT_ROUNDS = 12;

export function hasAccount(): boolean {
  const db = getDb();
  const row = db.prepare('SELECT id FROM users LIMIT 1').get();
  return !!row;
}

export async function createAccount(username: string, password: string): Promise<void> {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM users LIMIT 1').get();
  if (existing) throw new Error('Account already exists');

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(username, hash);
}

export async function verifyCredentials(username: string, password: string): Promise<boolean> {
  const db = getDb();
  const user = db.prepare('SELECT password_hash FROM users WHERE username = ?').get(username) as
    | { password_hash: string }
    | undefined;

  if (!user) return false;
  return bcrypt.compare(password, user.password_hash);
}

export async function updateUsername(currentPassword: string, newUsername: string): Promise<void> {
  const db = getDb();
  const user = db.prepare('SELECT id, password_hash FROM users LIMIT 1').get() as
    | { id: number; password_hash: string }
    | undefined;

  if (!user) throw new Error('No account exists');
  const ok = await bcrypt.compare(currentPassword, user.password_hash);
  if (!ok) throw new Error('Incorrect password');

  db.prepare('UPDATE users SET username = ? WHERE id = ?').run(newUsername, user.id);
}

export async function updatePassword(currentPassword: string, newPassword: string): Promise<void> {
  const db = getDb();
  const user = db.prepare('SELECT id, password_hash FROM users LIMIT 1').get() as
    | { id: number; password_hash: string }
    | undefined;

  if (!user) throw new Error('No account exists');
  const ok = await bcrypt.compare(currentPassword, user.password_hash);
  if (!ok) throw new Error('Incorrect password');

  const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, user.id);
}

export function getUsername(): string | null {
  const db = getDb();
  const user = db.prepare('SELECT username FROM users LIMIT 1').get() as
    | { username: string }
    | undefined;
  return user?.username ?? null;
}
