import { NextRequest, NextResponse } from "next/server";
import {
  checkPassword,
  createAdminToken,
  COOKIE_NAME,
  verifyAdminToken,
} from "@/lib/auth";
import { getClientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

// Tentatives de connexion : fenêtre serrée, c'est la cible du brute-force.
const LOGIN_LIMIT = { windowMs: 15 * 60 * 1000, max: 10 };
// Vérification de session / déconnexion : pas de mot de passe en jeu, juste
// une garde contre l'abus.
const SESSION_LIMIT = { windowMs: 60 * 1000, max: 60 };

export async function POST(request: NextRequest) {
  const limit = rateLimit(`auth:login:${getClientIp(request)}`, LOGIN_LIMIT);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds);

  const body = (await request.json()) as { password?: string };

  let passwordOk: boolean;
  let token: string;
  try {
    passwordOk = Boolean(body.password) && checkPassword(body.password!);
    // Générée même sur mot de passe correct : les deux appellent requireEnv,
    // autant échouer proprement avant de statuer sur le mot de passe.
    token = passwordOk ? createAdminToken() : "";
  } catch (error) {
    console.error("Auth admin indisponible :", error);
    return NextResponse.json(
      { error: "Espace admin indisponible (configuration manquante)." },
      { status: 500 }
    );
  }

  if (!passwordOk) {
    return NextResponse.json(
      { error: "Mot de passe incorrect." },
      { status: 401 }
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}

export async function DELETE(request: NextRequest) {
  const limit = rateLimit(`auth:logout:${getClientIp(request)}`, SESSION_LIMIT);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds);

  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function GET(request: NextRequest) {
  const limit = rateLimit(`auth:check:${getClientIp(request)}`, SESSION_LIMIT);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds);

  const token = request.cookies.get(COOKIE_NAME)?.value;
  try {
    return NextResponse.json({ authenticated: verifyAdminToken(token) });
  } catch (error) {
    console.error("Auth admin indisponible :", error);
    return NextResponse.json(
      { error: "Espace admin indisponible (configuration manquante)." },
      { status: 500 }
    );
  }
}
