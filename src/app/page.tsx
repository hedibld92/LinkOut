import Link from "next/link";

export default function HomePage() {
  return (
    <main className="page landing">
      <div className="atmosphere" aria-hidden />
      <div className="landing-inner">
        <header className="landing-brand">
          <p className="brand-mark">LinkOut</p>
          <p className="brand-tag">Avant de lancer l&apos;outil</p>
        </header>

        <section className="landing-hero">
          <h1>
            Après les
            <br />
            urgences
          </h1>
          <p className="hero-lead">
            On veut savoir si un suivi après la sortie vous serait vraiment
            utile. Deux questionnaires courts : patients et soignants.
          </p>
        </section>

        <section className="path-choice">
          <Link href="/patient" className="path-card path-patient">
            <span className="path-kicker">Pour les patients</span>
            <strong>Je suis patient</strong>
            <span>11 questions, environ 5 à 7 min</span>
          </Link>
          <Link href="/soignant" className="path-card path-soignant">
            <span className="path-kicker">Pour les soignants</span>
            <strong>Je suis soignant</strong>
            <span>11 questions, environ 5 à 7 min</span>
          </Link>
        </section>

        <footer className="landing-foot">
          <Link href="/admin">Espace admin</Link>
        </footer>
      </div>
    </main>
  );
}
