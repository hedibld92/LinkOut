import Link from "next/link";
import { AdminDashboard } from "@/components/AdminDashboard";

export default function AdminPage() {
  return (
    <main className="page admin-page">
      <div className="atmosphere atmosphere-admin" aria-hidden />
      <nav className="top-nav">
        <Link href="/" className="brand-mini">
          LinkOut
        </Link>
        <span className="nav-label">Administration</span>
      </nav>
      <div className="admin-wrap">
        <AdminDashboard />
      </div>
    </main>
  );
}
