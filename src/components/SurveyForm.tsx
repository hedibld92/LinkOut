"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { SurveyDefinition } from "@/lib/surveys";

interface SurveyFormProps {
  survey: SurveyDefinition;
}

export function SurveyForm({ survey }: SurveyFormProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const questions = survey.questions;
  const question = questions[step];
  const progress = ((step + 1) / questions.length) * 100;

  const canContinue = useMemo(() => {
    if (!question) return false;
    if (question.type === "text" && !question.required) return true;
    if (question.type === "text") return Boolean(answers[question.id]?.trim());
    if (!answers[question.id]) return false;
    if (question.conditionalText) {
      const { whenValue, fieldId, required } = question.conditionalText;
      if (answers[question.id] === whenValue && required) {
        return Boolean(answers[fieldId]?.trim());
      }
    }
    return true;
  }, [answers, question]);

  function setAnswer(id: string, value: string) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    setError(null);
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audience: survey.audience,
          answers,
        }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || "Envoi impossible.");
      }
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue.");
    } finally {
      setSubmitting(false);
    }
  }

  function next() {
    if (!canContinue) {
      setError("Merci de répondre avant de continuer.");
      return;
    }
    if (step >= questions.length - 1) {
      void handleSubmit();
      return;
    }
    setStep((s) => s + 1);
    setError(null);
  }

  if (done) {
    return (
      <div className="success-card">
        <p className="eyebrow">C&apos;est noté</p>
        <h2>Merci pour votre temps</h2>
        <p>
          Vos réponses nous aident à décider si cet outil a vraiment sa place
          après une sortie des urgences.
        </p>
        <Link href="/" className="btn btn-secondary">
          Retour à l&apos;accueil
        </Link>
      </div>
    );
  }

  return (
    <div className="survey-shell">
      <div className="survey-meta">
        <span className="pill">
          {survey.audience === "patient" ? "Patient" : "Soignant"} /{" "}
          {survey.duration}
        </span>
        <span className="step-count">
          {step + 1} / {questions.length}
        </span>
      </div>

      <div className="progress-track" aria-hidden>
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <h1 className="survey-title">{survey.title}</h1>
      <p className="survey-subtitle">{survey.subtitle}</p>

      <fieldset className="question-block" key={question.id}>
        <legend>
          <span className="q-number">Q{step + 1}</span>
          {question.label}
        </legend>

        {question.type === "single" && question.options && (
          <div className="options" role="radiogroup">
            {question.options.map((option) => {
              const selected = answers[question.id] === option.value;
              return (
                <label
                  key={option.value}
                  className={`option ${selected ? "selected" : ""}`}
                >
                  <input
                    type="radio"
                    name={question.id}
                    value={option.value}
                    checked={selected}
                    onChange={() => setAnswer(question.id, option.value)}
                  />
                  <span className="option-mark" aria-hidden />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
        )}

        {question.type === "text" && (
          <textarea
            className="text-input"
            rows={5}
            value={answers[question.id] || ""}
            onChange={(e) => setAnswer(question.id, e.target.value)}
            placeholder="Votre réponse (facultatif)…"
          />
        )}

        {question.conditionalText &&
          answers[question.id] === question.conditionalText.whenValue && (
            <div className="conditional">
              <label htmlFor={question.conditionalText.fieldId}>
                {question.conditionalText.label}
              </label>
              <input
                id={question.conditionalText.fieldId}
                className="text-input"
                type="text"
                value={answers[question.conditionalText.fieldId] || ""}
                onChange={(e) =>
                  setAnswer(question.conditionalText!.fieldId, e.target.value)
                }
                placeholder={question.conditionalText.placeholder}
                autoFocus
              />
            </div>
          )}
      </fieldset>

      {error && <p className="form-error">{error}</p>}

      <div className="survey-actions">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0 || submitting}
        >
          Précédent
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={next}
          disabled={submitting}
        >
          {submitting
            ? "Envoi…"
            : step === questions.length - 1
              ? "Envoyer"
              : "Suivant"}
        </button>
      </div>
    </div>
  );
}
