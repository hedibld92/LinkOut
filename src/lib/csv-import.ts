import type { SurveyAudience } from "./surveys";
import type { SurveyResponse } from "./storage";

export interface ImportResult {
  imported: number;
  updated: number;
  skipped: number;
  errors: string[];
}

function parseCsv(text: string): string[][] {
  const normalized = text.replace(/^\uFEFF/, "").trim();
  if (!normalized) return [];

  const rows: string[][] = [];
  let row: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i += 1) {
    const char = normalized[i];
    const next = normalized[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      row.push(current);
      current = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") i += 1;
      row.push(current);
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
      current = "";
      continue;
    }

    current += char;
  }

  row.push(current);
  if (row.some((cell) => cell.trim())) rows.push(row);

  return rows;
}

function isAudience(value: string): value is SurveyAudience {
  return value === "patient" || value === "soignant";
}

function headerIndex(headers: string[], names: string[]): number {
  const normalized = headers.map((h) => h.trim().toLowerCase());
  for (const name of names) {
    const index = normalized.indexOf(name.toLowerCase());
    if (index >= 0) return index;
  }
  return -1;
}

export function parseResponsesFromCsv(csvText: string): {
  responses: SurveyResponse[];
  errors: string[];
} {
  const rows = parseCsv(csvText);
  if (rows.length < 2) {
    return { responses: [], errors: ["Fichier CSV vide ou invalide."] };
  }

  const headers = rows[0];
  const idIndex = headerIndex(headers, ["id"]);
  const audienceIndex = headerIndex(headers, ["audience"]);
  const dateIndex = headerIndex(headers, ["date", "createdat", "created_at"]);
  const questionIndex = headerIndex(headers, ["question"]);
  const answerIndex = headerIndex(headers, ["reponse", "response", "answer"]);

  if (
    idIndex < 0 ||
    audienceIndex < 0 ||
    dateIndex < 0 ||
    questionIndex < 0 ||
    answerIndex < 0
  ) {
    return {
      responses: [],
      errors: [
        "Colonnes attendues : id, audience, date, question, reponse (export LinkOut).",
      ],
    };
  }

  const grouped = new Map<
    string,
    { audience: SurveyAudience; createdAt: string; answers: Record<string, string> }
  >();
  const errors: string[] = [];

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    const id = row[idIndex]?.trim();
    const audience = row[audienceIndex]?.trim();
    const date = row[dateIndex]?.trim();
    const question = row[questionIndex]?.trim();
    const answer = row[answerIndex]?.trim();

    if (!id || !audience || !question) continue;

    if (!isAudience(audience)) {
      errors.push(`Ligne ${i + 1} : audience invalide (${audience}).`);
      continue;
    }

    const parsedDate = new Date(date);
    const createdAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const existing = grouped.get(id) ?? {
      audience,
      createdAt,
      answers: {},
    };

    if (existing.audience !== audience) {
      errors.push(`Ligne ${i + 1} : audience incohérente pour ${id}.`);
      continue;
    }

    if (answer) {
      existing.answers[question] = answer.slice(0, 2000);
    }

    grouped.set(id, existing);
  }

  const responses: SurveyResponse[] = Array.from(grouped.entries()).map(
    ([id, data]) => ({
      id,
      audience: data.audience,
      answers: data.answers,
      createdAt: data.createdAt,
    })
  );

  return { responses, errors };
}
