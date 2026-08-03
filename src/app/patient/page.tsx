import Link from "next/link";
import { SurveyForm } from "@/components/SurveyForm";
import { patientSurvey } from "@/lib/surveys";

export default function PatientPage() {
  return (
    <main className="page survey-page">
      <div className="atmosphere atmosphere-soft" aria-hidden />
      <nav className="top-nav">
        <Link href="/" className="brand-mini">
          LinkOut
        </Link>
        <span className="nav-label">Questionnaire patient</span>
      </nav>
      <div className="survey-wrap">
        <SurveyForm survey={patientSurvey} />
      </div>
    </main>
  );
}
