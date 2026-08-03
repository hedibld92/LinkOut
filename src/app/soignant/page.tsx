import Link from "next/link";
import { SurveyForm } from "@/components/SurveyForm";
import { soignantSurvey } from "@/lib/surveys";

export default function SoignantPage() {
  return (
    <main className="page survey-page">
      <div className="atmosphere atmosphere-soft" aria-hidden />
      <nav className="top-nav">
        <Link href="/" className="brand-mini">
          LinkOut
        </Link>
        <span className="nav-label">Questionnaire soignant</span>
      </nav>
      <div className="survey-wrap">
        <SurveyForm survey={soignantSurvey} />
      </div>
    </main>
  );
}
