"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  getOptionLabel,
  getSurvey,
  type SurveyAudience,
} from "@/lib/surveys";

interface ResponseItem {
  id: string;
  audience: SurveyAudience;
  answers: Record<string, string>;
  createdAt: string;
}

type Filter = "all" | SurveyAudience;

export function AdminDashboard() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [responses, setResponses] = useState<ResponseItem[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadResponses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/responses");
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = (await res.json()) as { responses: ResponseItem[] };
      setResponses(data.responses);
      setAuthenticated(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // window is unavailable during SSR, so origin can only be set post-mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrigin(window.location.origin);
    void (async () => {
      const res = await fetch("/api/auth");
      const data = (await res.json()) as { authenticated: boolean };
      if (data.authenticated) {
        setAuthenticated(true);
        await loadResponses();
      } else {
        setAuthenticated(false);
      }
    })();
  }, [loadResponses]);

  const filtered = useMemo(() => {
    if (filter === "all") return responses;
    return responses.filter((r) => r.audience === filter);
  }, [responses, filter]);

  const selected = filtered.find((r) => r.id === selectedId) ?? filtered[0];

  const stats = useMemo(() => {
    const patients = responses.filter((r) => r.audience === "patient").length;
    const soignants = responses.filter((r) => r.audience === "soignant").length;
    const contacts = responses.filter(
      (r) => r.answers.q10 === "oui" && r.answers.q10_contact
    ).length;
    return { total: responses.length, patients, soignants, contacts };
  }, [responses]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        setLoginError("Mot de passe incorrect");
        return;
      }
      setAuthenticated(true);
      await loadResponses();
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth", { method: "DELETE" });
    setAuthenticated(false);
    setResponses([]);
  }

  async function handleDelete(id: string) {
    if (!confirm("Supprimer cette réponse ?")) return;
    const res = await fetch(`/api/responses?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setResponses((prev) => prev.filter((r) => r.id !== id));
      if (selectedId === id) setSelectedId(null);
    }
  }

  function exportCsv() {
    setImportMessage(null);
    const rows: string[][] = [
      ["id", "audience", "date", "question", "reponse", "label"],
    ];
    for (const r of filtered) {
      const survey = getSurvey(r.audience);
      for (const [key, value] of Object.entries(r.answers)) {
        const label = key.includes("_")
          ? key
          : getOptionLabel(survey, key, value);
        rows.push([
          r.id,
          r.audience,
          r.createdAt,
          key,
          value,
          key.includes("_") ? value : label,
        ]);
      }
    }
    const csv = rows
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `linkout-reponses-${filter}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImport(file: File) {
    setImporting(true);
    setImportMessage(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/responses/import", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as {
        error?: string;
        imported?: number;
        updated?: number;
        skipped?: number;
        total?: number;
        errors?: string[];
      };

      if (!res.ok) {
        setImportMessage(data.error ?? "Import impossible.");
        return;
      }

      const parts = [
        `${data.imported ?? 0} importée(s)`,
        `${data.updated ?? 0} mise(s) à jour`,
      ];
      if (data.skipped) parts.push(`${data.skipped} ignorée(s)`);

      setImportMessage(`Import terminé : ${parts.join(", ")}.`);
      await loadResponses();
    } catch {
      setImportMessage("Erreur réseau pendant l'import.");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function triggerImport() {
    fileInputRef.current?.click();
  }

  if (authenticated === null) {
    return <div className="admin-loading">Chargement…</div>;
  }

  if (!authenticated) {
    return (
      <div className="admin-login">
        <p className="eyebrow">Espace admin</p>
        <h1>Les réponses</h1>
        <p className="admin-login-sub">
          Consultez les retours patients et soignants, exportez-les, importez un
          CSV de sauvegarde ou récupérez le QR code.
        </p>
        <form onSubmit={handleLogin} className="login-form">
          <label htmlFor="password">Mot de passe</label>
          <input
            id="password"
            type="password"
            className="text-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            required
          />
          {loginError && <p className="form-error">{loginError}</p>}
          <button type="submit" className="btn btn-primary" disabled={loggingIn}>
            {loggingIn ? "Connexion…" : "Se connecter"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      <header className="admin-header">
        <div>
          <p className="eyebrow">LinkOut</p>
          <h1>Réponses du sondage</h1>
        </div>
        <div className="admin-header-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImport(file);
            }}
          />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={triggerImport}
            disabled={importing}
          >
            {importing ? "Import…" : "Importer un CSV"}
          </button>
          <button type="button" className="btn btn-secondary" onClick={exportCsv}>
            Exporter en CSV
          </button>
          <button type="button" className="btn btn-ghost" onClick={handleLogout}>
            Se déconnecter
          </button>
        </div>
      </header>

      {importMessage && (
        <p className={`import-message ${importMessage.includes("Impossible") || importMessage.includes("Erreur") ? "form-error" : "import-success"}`}>
          {importMessage}
        </p>
      )}

      <section className="stats-grid">
        <article className="stat">
          <span>Total</span>
          <strong>{stats.total}</strong>
        </article>
        <article className="stat">
          <span>Patients</span>
          <strong>{stats.patients}</strong>
        </article>
        <article className="stat">
          <span>Soignants</span>
          <strong>{stats.soignants}</strong>
        </article>
        <article className="stat">
          <span>OK pour recontact</span>
          <strong>{stats.contacts}</strong>
        </article>
      </section>

      <section className="share-panel">
        <div>
          <h2>Pour diffuser</h2>
          <p>
            Lien soignants :{" "}
            <a href="/soignant" className="mono-link">
              {origin}/soignant
            </a>
          </p>
          <p>
            Lien patients :{" "}
            <a href="/patient" className="mono-link">
              {origin}/patient
            </a>
          </p>
        </div>
        <div className="qr-box">
          <QRCodeSVG value={origin || "/"} size={140} level="M" />
          <span>QR code accueil</span>
        </div>
      </section>

      <div className="filter-row">
        {(
          [
            ["all", "Toutes"],
            ["patient", "Patients"],
            ["soignant", "Soignants"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={`chip ${filter === value ? "active" : ""}`}
            onClick={() => {
              setFilter(value);
              setSelectedId(null);
            }}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => void loadResponses()}
          disabled={loading}
        >
          Actualiser
        </button>
      </div>

      <div className="admin-split">
        <aside className="response-list">
          {filtered.length === 0 && (
            <p className="empty">Pas encore de réponses.</p>
          )}
          {filtered.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`response-item ${selected?.id === r.id ? "active" : ""}`}
              onClick={() => setSelectedId(r.id)}
            >
              <span className={`tag tag-${r.audience}`}>
                {r.audience === "patient" ? "Patient" : "Soignant"}
              </span>
              <span className="response-date">
                {new Date(r.createdAt).toLocaleString("fr-FR")}
              </span>
              {r.answers.q10_contact && (
                <span className="response-contact">{r.answers.q10_contact}</span>
              )}
            </button>
          ))}
        </aside>

        <section className="response-detail">
          {!selected ? (
            <p className="empty">Choisissez une réponse à gauche.</p>
          ) : (
            <>
              <div className="detail-head">
                <div>
                  <span className={`tag tag-${selected.audience}`}>
                    {selected.audience === "patient" ? "Patient" : "Soignant"}
                  </span>
                  <h2>
                    {new Date(selected.createdAt).toLocaleString("fr-FR")}
                  </h2>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost danger"
                  onClick={() => void handleDelete(selected.id)}
                >
                  Supprimer
                </button>
              </div>
              <dl className="answer-list">
                {getSurvey(selected.audience).questions.map((q) => (
                  <div key={q.id} className="answer-row">
                    <dt>{q.label}</dt>
                    <dd>
                      {selected.answers[q.id]
                        ? q.type === "single"
                          ? getOptionLabel(
                              getSurvey(selected.audience),
                              q.id,
                              selected.answers[q.id]
                            )
                          : selected.answers[q.id]
                        : "-"}
                    </dd>
                    {q.conditionalText &&
                      selected.answers[q.conditionalText.fieldId] && (
                        <dd className="answer-extra">
                          <em>{q.conditionalText.label}</em>
                          <br />
                          {selected.answers[q.conditionalText.fieldId]}
                        </dd>
                      )}
                  </div>
                ))}
              </dl>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
