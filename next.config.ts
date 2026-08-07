import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// CSP statique (sans nonce) : cette version de Next.js déplace le rôle de
// middleware.ts vers proxy.ts, et le CSP par nonce documenté pour ce fichier
// force le rendu dynamique de toutes les pages. Ce projet n'a pas besoin de
// ce niveau de rigueur, et le passage en rendu dynamique aurait des effets de
// bord (perte du prerendering statique de /, /patient, /soignant, /admin)
// disproportionnés par rapport au gain. 'unsafe-inline' reste nécessaire car
// l'App Router injecte des scripts inline pour le streaming RSC, et le
// composant SurveyForm utilise un style inline pour la barre de progression.
const cspHeader = `
    default-src 'self';
    script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""};
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data:;
    font-src 'self';
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    upgrade-insecure-requests;
`;

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: cspHeader.replace(/\n/g, ""),
          },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
