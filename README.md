# LinkOut | Sondage parcours post-urgences

App web de validation produit : deux questionnaires (patients / soignants) + espace admin pour consulter les réponses.

## Démarrer en local

```bash
npm install
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000).

En local, les réponses sont stockées dans `data/responses.json`.

## Parcours

| Route | Usage |
|-------|--------|
| `/` | Accueil, choix patient / soignant |
| `/patient` | Questionnaire patients (QR code) |
| `/soignant` | Questionnaire soignants (lien) |
| `/admin` | Tableau de bord des réponses |

## Admin

Mot de passe par défaut : `linkout2026`

À définir via la variable d'environnement :

```
ADMIN_PASSWORD=votre_mot_de_passe
```

## Déployer sur Vercel (avec admin + réponses persistantes)

L'espace admin fonctionne sur Vercel. Pour que les réponses restent enregistrées, il faut une base Postgres (le fichier local ne survit pas sur Vercel).

1. Poussez le repo sur GitHub, puis importez-le dans [Vercel](https://vercel.com).
2. Dans le projet Vercel, ajoutez l'intégration **Neon** (Storage > Create Database > Neon) ou collez une `DATABASE_URL` / `POSTGRES_URL`.
3. Ajoutez aussi :
   ```
   ADMIN_PASSWORD=un_mot_de_passe_fort
   ```
4. Redéployez.

Une fois en ligne :
- questionnaires publics sur `/patient` et `/soignant`
- admin sur `/admin` avec le mot de passe choisi
- QR code patients généré automatiquement dans l'admin

Sans `DATABASE_URL`, le build fonctionne mais les réponses ne seront pas fiables en production.
