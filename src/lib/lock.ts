// Teil-geschützte Posts: Der Anfang ist frei lesbar, der Rest wird beim Build
// mit AES-GCM verschlüsselt (Schlüssel per PBKDF2 aus dem Passwort) und erst im
// Browser nach Eingabe des Passworts entschlüsselt. Im HTML steht nur Kauderwelsch.
//
// Passwort: Umgebungsvariable POSTS_PASSWORD (lokal in .env, bei Cloudflare Pages
// unter Settings -> Environment variables). Fehlt sie, wird der geschützte Teil
// gar nicht erst mit ausgeliefert.
import { webcrypto } from 'node:crypto';

export const LOCK_MARKER = '<!-- locked -->';
const ITERATIONS = 250_000;

export type LockedPayload = { s: string; i: string; c: string; n: number };

const b64 = (u: ArrayBuffer | Uint8Array) => Buffer.from(u instanceof Uint8Array ? u : new Uint8Array(u)).toString('base64');

/** Teilt das fertige HTML: an `<!-- locked -->`, sonst ab der zweiten h2-Überschrift. */
export function splitLocked(html: string): { preview: string; rest: string } {
  let at = html.indexOf(LOCK_MARKER);
  if (at === -1) {
    const h2 = [...html.matchAll(/<h2[\s>]/g)].map((m) => m.index ?? -1).filter((i) => i >= 0);
    at = h2.length >= 2 ? h2[1] : -1;
  }
  if (at === -1) return { preview: html, rest: '' };
  return { preview: html.slice(0, at), rest: html.slice(at).replace(LOCK_MARKER, '') };
}

export async function encrypt(text: string, password: string): Promise<LockedPayload> {
  const { subtle } = webcrypto;
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const base = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt'],
  );
  const c = await subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text));
  return { s: b64(salt), i: b64(iv), c: b64(c), n: ITERATIONS };
}

export function lockPassword(): string | undefined {
  const p = import.meta.env.POSTS_PASSWORD ?? process.env.POSTS_PASSWORD;
  return p && String(p).length > 0 ? String(p) : undefined;
}
