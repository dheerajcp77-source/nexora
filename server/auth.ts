import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { evaluateRateLimit, type RateLimitEntry } from '../src/lib/validation.ts';
import { db } from './db.ts';

export const SESSION_COOKIE_NAME = 'nexora_session';
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours idle/max session lifetime
const LOGIN_RATE_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_RATE_MAX_ATTEMPTS = 5;

const loginAttempts = new Map<string, RateLimitEntry>();

function getAuthorizedUsername(): string {
  return (process.env.ADMIN_USERNAME || 'nexora').trim() || 'nexora';
}

function getEnvPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordHash(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function isSetupRequired(): boolean {
  if (getEnvPassword().length > 0) return false;
  const row = db.prepare('SELECT id FROM admin_config WHERE id = 1').get() as { id: number } | undefined;
  return !row;
}

export function claimInitialAdminPassword(username: string, password: string): { ok: boolean; error?: string } {
  if (username.trim() !== getAuthorizedUsername()) {
    return { ok: false, error: 'Invalid administrator username.' };
  }
  if (getEnvPassword().length > 0) {
    return { ok: false, error: 'Administrator password is already configured via environment variables.' };
  }
  const existing = db.prepare('SELECT id FROM admin_config WHERE id = 1').get();
  if (existing) {
    return { ok: false, error: 'Owner password has already been claimed.' };
  }
  const hashed = hashPassword(password);
  db.prepare(
    `INSERT INTO admin_config (id, username, password_hash, updated_at) VALUES (1, ?, ?, datetime('now'))`
  ).run(getAuthorizedUsername(), hashed);
  return { ok: true };
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  if (username.trim() !== getAuthorizedUsername()) {
    return false;
  }
  const envPw = getEnvPassword();
  if (envPw.length > 0) {
    return timingSafeStringEqual(password, envPw);
  }
  const row = db
    .prepare('SELECT username, password_hash FROM admin_config WHERE id = 1')
    .get() as { username: string; password_hash: string } | undefined;
  if (!row || row.username !== getAuthorizedUsername()) {
    return false;
  }
  return verifyPasswordHash(password, row.password_hash);
}

function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createAdminSession(username: string): string {
  const now = Date.now();
  db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(now);
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  db.prepare(
    `INSERT INTO admin_sessions (token_hash, username, expires_at, created_at) VALUES (?, ?, ?, ?)`
  ).run(tokenHash, username, now + SESSION_TTL_MS, now);
  return rawToken;
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const value = decodeURIComponent(part.slice(eqIndex + 1).trim());
    result[key] = value;
  }
  return result;
}

export function getAuthenticatedAdmin(req: Request): string | null {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;
  const tokenHash = hashSessionToken(token);
  const now = Date.now();
  const session = db
    .prepare('SELECT username, expires_at FROM admin_sessions WHERE token_hash = ?')
    .get(tokenHash) as { username: string; expires_at: number } | undefined;
  if (!session) return null;
  if (session.expires_at < now) {
    db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  // Sliding expiration within browser session
  db.prepare('UPDATE admin_sessions SET expires_at = ? WHERE token_hash = ?').run(
    now + SESSION_TTL_MS,
    tokenHash
  );
  return session.username;
}

export function revokeAdminSession(req: Request): void {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return;
  db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(hashSessionToken(token));
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  // Browser session cookie (no Max-Age or Expires) so login is required on new browser sessions.
  // Supports both HTTPS iframe previews (SameSite=None; Secure; Partitioned) and localhost HTTP/HTTPS.
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    (req.headers.origin || '').startsWith('https://');
  if (isHttps) {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned`
    );
  } else {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax`
    );
  }
}

export function clearSessionCookie(req: Request, res: Response): void {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    (req.headers.origin || '').startsWith('https://');
  if (isHttps) {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`
    );
  } else {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
    );
  }
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const result = evaluateRateLimit(
    loginAttempts.get(ip),
    now,
    LOGIN_RATE_MAX_ATTEMPTS,
    LOGIN_RATE_WINDOW_MS
  );
  if (result.allowed) {
    loginAttempts.set(ip, result.nextEntry);
  }
  return { allowed: result.allowed, retryAfterSec: result.retryAfterSec };
}

export function resetLoginRateLimit(ip: string): void {
  loginAttempts.delete(ip);
}

export function verifyCsrfRequest(req: Request): boolean {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return true;
  }
  const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (host && originHost === host) return true;
    } catch {
      return false;
    }
    return false;
  }
  return hasCustomHeader;
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!verifyCsrfRequest(req)) {
    res.status(403).json({ error: 'Cross-origin mutation blocked.' });
    return;
  }
  const username = getAuthenticatedAdmin(req);
  if (!username) {
    res.status(401).json({ error: 'Unauthorized. Please log in.' });
    return;
  }
  next();
}
