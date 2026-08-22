import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken, COOKIE_NAME } from "@/lib/auth";
import { getAllResponses, saveResponse, deleteResponse } from "@/lib/storage";
import { getSurvey, type SurveyAudience } from "@/lib/surveys";

function isAudience(value: unknown): value is SurveyAudience {
  return value === "patient" || value === "soignant";
}

export async function GET(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!verifyAdminToken(token)) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  try {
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
  } catch (error) {
    console.error("GET /api/responses", error);
    return NextResponse.json(
      {
        error:
          "Impossible de lire les réponses. Vérifiez la connexion Neon sur Vercel.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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

  const sanitized: Record<string, string> = {};
  for (const [key, value] of Object.entries(answers)) {
    if (typeof value === "string" && value.trim()) {
      sanitized[key] = value.trim().slice(0, 2000);
    }
  }

  try {
    const entry = await saveResponse(
      body.audience,
      sanitized,
      request.headers.get("user-agent") ?? undefined
    );

    return NextResponse.json({ ok: true, id: entry.id }, { status: 201 });
  } catch (error) {
    console.error("POST /api/responses", error);
    return NextResponse.json(
      {
        error:
          "Enregistrement impossible. Vérifiez la connexion Neon sur Vercel.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!verifyAdminToken(token)) {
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
