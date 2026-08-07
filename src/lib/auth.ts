import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";

const COOKIE_NAME = "linkout_admin";
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `${name} manquante. Définissez cette variable d'environnement pour utiliser l'espace admin.`
    );
  }
  return value;
}

function getAdminPassword(): string {
  return requireEnv("ADMIN_PASSWORD");
}

// Clé de signature HMAC des tokens de session, distincte du mot de passe :
// changer le mot de passe ne doit pas invalider les sessions en cours, et
// inversement une fuite de l'un ne doit pas compromettre l'autre.
function getSessionSecret(): string {
  return requireEnv("ADMIN_SESSION_SECRET");
}

function sign(payload: string): string {
  return createHmac("sha256", getSessionSecret()).update(payload).digest("hex");
}

export function createAdminToken(): string {
  const exp = Date.now() + TOKEN_TTL_MS;
  const payload = `admin:${exp}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyAdminToken(token: string | undefined): boolean {
  if (!token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = sign(payload);
  try {
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  } catch {
    return false;
  }
  const [, expStr] = payload.split(":");
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  return true;
}

export function checkPassword(password: string): boolean {
  const expected = getAdminPassword();
  try {
    const a = Buffer.from(password);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const jar = await cookies();
  return verifyAdminToken(jar.get(COOKIE_NAME)?.value);
}

export { COOKIE_NAME };
