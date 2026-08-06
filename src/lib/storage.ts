import { randomUUID } from "crypto";
import { neon } from "@neondatabase/serverless";
import type { SurveyAudience } from "./surveys";

export interface SurveyResponse {
  id: string;
  audience: SurveyAudience;
  answers: Record<string, string>;
  createdAt: string;
  userAgent?: string;
}

function getDatabaseUrl(): string | undefined {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    undefined
  );
}

function hasPostgresUrl(): boolean {
  return Boolean(getDatabaseUrl());
}

function sql() {
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error("DATABASE_URL manquante.");
  }
  return neon(url);
}

let tableReady: Promise<void> | null = null;

async function ensureTable(): Promise<void> {
  if (!tableReady) {
    tableReady = (async () => {
      const db = sql();
      await db`
        CREATE TABLE IF NOT EXISTS survey_responses (
          id TEXT PRIMARY KEY,
          audience TEXT NOT NULL,
          answers JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          user_agent TEXT
        )
      `;
    })().catch((error) => {
      tableReady = null;
      throw error;
    });
  }
  await tableReady;
}

async function getAllFromPostgres(): Promise<SurveyResponse[]> {
  await ensureTable();
  const db = sql();
  const rows = await db`
    SELECT id, audience, answers, created_at, user_agent
    FROM survey_responses
    ORDER BY created_at DESC
  `;

  return rows.map((row) => ({
    id: String(row.id),
    audience: row.audience as SurveyAudience,
    answers:
      typeof row.answers === "string"
        ? (JSON.parse(row.answers) as Record<string, string>)
        : (row.answers as Record<string, string>),
    createdAt: new Date(String(row.created_at)).toISOString(),
    userAgent: row.user_agent ? String(row.user_agent) : undefined,
  }));
}

async function saveToPostgres(
  audience: SurveyAudience,
  answers: Record<string, string>,
  userAgent?: string
): Promise<SurveyResponse> {
  await ensureTable();
  const db = sql();
  const entry: SurveyResponse = {
    id: randomUUID(),
    audience,
    answers,
    createdAt: new Date().toISOString(),
    userAgent,
  };

  await db`
    INSERT INTO survey_responses (id, audience, answers, created_at, user_agent)
    VALUES (
      ${entry.id},
      ${entry.audience},
      ${entry.answers},
      ${entry.createdAt},
      ${entry.userAgent ?? null}
    )
  `;

  return entry;
}

async function deleteFromPostgres(id: string): Promise<boolean> {
  await ensureTable();
  const db = sql();
  const rows = await db`
    DELETE FROM survey_responses WHERE id = ${id} RETURNING id
  `;
  return rows.length > 0;
}

async function getFileStore() {
  const { promises: fs } = await import("fs");
  const path = await import("path");
  const dataDir = path.join(/* turbopackIgnore: true */ process.cwd(), "data");
  const dataFile = path.join(dataDir, "responses.json");

  async function ensureStore() {
    await fs.mkdir(dataDir, { recursive: true });
    try {
      await fs.access(dataFile);
    } catch {
      await fs.writeFile(dataFile, "[]", "utf8");
    }
  }

  return { fs, dataFile, ensureStore };
}

async function getAllFromFile(): Promise<SurveyResponse[]> {
  const { fs, dataFile, ensureStore } = await getFileStore();
  await ensureStore();
  const raw = await fs.readFile(dataFile, "utf8");
  try {
    const parsed = JSON.parse(raw) as SurveyResponse[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveToFile(
  audience: SurveyAudience,
  answers: Record<string, string>,
  userAgent?: string
): Promise<SurveyResponse> {
  const { fs, dataFile, ensureStore } = await getFileStore();
  await ensureStore();
  const responses = await getAllFromFile();
  const entry: SurveyResponse = {
    id: randomUUID(),
    audience,
    answers,
    createdAt: new Date().toISOString(),
    userAgent,
  };
  responses.push(entry);
  await fs.writeFile(dataFile, JSON.stringify(responses, null, 2), "utf8");
  return entry;
}

async function deleteFromFile(id: string): Promise<boolean> {
  const { fs, dataFile, ensureStore } = await getFileStore();
  await ensureStore();
  const responses = await getAllFromFile();
  const next = responses.filter((r) => r.id !== id);
  if (next.length === responses.length) return false;
  await fs.writeFile(dataFile, JSON.stringify(next, null, 2), "utf8");
  return true;
}

export async function getAllResponses(): Promise<SurveyResponse[]> {
  if (hasPostgresUrl()) return getAllFromPostgres();
  return getAllFromFile();
}

export async function saveResponse(
  audience: SurveyAudience,
  answers: Record<string, string>,
  userAgent?: string
): Promise<SurveyResponse> {
  if (hasPostgresUrl()) return saveToPostgres(audience, answers, userAgent);
  return saveToFile(audience, answers, userAgent);
}

export async function deleteResponse(id: string): Promise<boolean> {
  if (hasPostgresUrl()) return deleteFromPostgres(id);
  return deleteFromFile(id);
}
