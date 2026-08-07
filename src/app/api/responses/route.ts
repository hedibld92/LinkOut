import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken, COOKIE_NAME } from "@/lib/auth";
import { getAllResponses, saveResponse, deleteResponse } from "@/lib/storage";
import { getAnswerKeys, getSurvey, type SurveyAudience } from "@/lib/surveys";
import { getClientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

function isAudience(value: unknown): value is SurveyAudience {
  return value === "patient" || value === "soignant";
}

// Consultation/suppression admin : déjà derrière l'auth, la limite n'est là
// que pour éviter l'abus si un token venait à fuiter.
const ADMIN_LIMIT = { windowMs: 60 * 1000, max: 60 };
// Soumission publique du sondage : plusieurs patients peuvent être derrière
// la même IP (wifi partagé d'une salle d'attente), donc la limite reste large
// pour ne jamais bloquer une réponse légitime — l'objectif est de freiner un
// flux automatisé, pas l'usage normal.
const SUBMIT_LIMIT = { windowMs: 10 * 60 * 1000, max: 30 };

export async function GET(request: NextRequest) {
  const limit = rateLimit(
    `responses:read:${getClientIp(request)}`,
    ADMIN_LIMIT
  );
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds);

  const token = request.cookies.get(COOKIE_NAME)?.value;
  let authenticated: boolean;
  try {
    authenticated = verifyAdminToken(token);
  } catch (error) {
    console.error("Auth admin indisponible :", error);
    return NextResponse.json(
      { error: "Espace admin indisponible (configuration manquante)." },
      { status: 500 }
    );
  }
  if (!authenticated) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const audience = request.nextUrl.searchParams.get("audience");
  const responses = await getAllResponses();
  const filtered =
    audience && isAudience(audience)
      ? responses.filter((r) => r.audience === audience)
      : responses;

  return NextResponse.json({
    responses: filtered.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
  });
}

export async function POST(request: NextRequest) {
  const limit = rateLimit(
    `responses:submit:${getClientIp(request)}`,
    SUBMIT_LIMIT
  );
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds);

  const body = (await request.json()) as {
    audience?: unknown;
    answers?: unknown;
  };

  if (!isAudience(body.audience)) {
    return NextResponse.json(
      { error: "Audience invalide." },
      { status: 400 }
    );
  }

  if (!body.answers || typeof body.answers !== "object") {
    return NextResponse.json(
      { error: "Réponses manquantes." },
      { status: 400 }
    );
  }

  const answers = body.answers as Record<string, string>;
  const survey = getSurvey(body.audience);

  for (const question of survey.questions) {
    if (question.required && question.type === "single") {
      if (!answers[question.id]) {
        return NextResponse.json(
          { error: `Question manquante : ${question.id}` },
          { status: 400 }
        );
      }
      const valid = question.options?.some(
        (o) => o.value === answers[question.id]
      );
      if (!valid) {
        return NextResponse.json(
          { error: `Réponse invalide pour ${question.id}` },
          { status: 400 }
        );
      }
    }

    if (question.conditionalText) {
      const { whenValue, fieldId, required } = question.conditionalText;
      if (answers[question.id] === whenValue) {
        if (required && !answers[fieldId]?.trim()) {
          return NextResponse.json(
            { error: `Champ requis : ${fieldId}` },
            { status: 400 }
          );
        }
      }
    }
  }

  const allowedKeys = getAnswerKeys(survey);
  const sanitized: Record<string, string> = {};
  for (const [key, value] of Object.entries(answers)) {
    if (!allowedKeys.has(key)) continue;
    if (typeof value === "string" && value.trim()) {
      sanitized[key] = value.trim().slice(0, 2000);
    }
  }

  const entry = await saveResponse(
    body.audience,
    sanitized,
    request.headers.get("user-agent") ?? undefined
  );

  return NextResponse.json({ ok: true, id: entry.id }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const limit = rateLimit(
    `responses:delete:${getClientIp(request)}`,
    ADMIN_LIMIT
  );
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds);

  const token = request.cookies.get(COOKIE_NAME)?.value;
  let authenticated: boolean;
  try {
    authenticated = verifyAdminToken(token);
  } catch (error) {
    console.error("Auth admin indisponible :", error);
    return NextResponse.json(
      { error: "Espace admin indisponible (configuration manquante)." },
      { status: 500 }
    );
  }
  if (!authenticated) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID manquant." }, { status: 400 });
  }

  const deleted = await deleteResponse(id);
  if (!deleted) {
    return NextResponse.json({ error: "Introuvable." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
