import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken, COOKIE_NAME } from "@/lib/auth";
import { parseResponsesFromCsv } from "@/lib/csv-import";
import { importResponses } from "@/lib/storage";

export async function POST(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!verifyAdminToken(token)) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Fichier CSV manquant." },
      { status: 400 }
    );
  }

  const csvText = await file.text();
  const { responses, errors } = parseResponsesFromCsv(csvText);

  if (responses.length === 0) {
    return NextResponse.json(
      {
        error: errors[0] ?? "Aucune réponse trouvée dans le CSV.",
        errors,
      },
      { status: 400 }
    );
  }

  const result = await importResponses(responses);

  return NextResponse.json({
    ok: true,
    total: responses.length,
    ...result,
    errors,
  });
}
