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

Dans l'admin :
- stats et détail des réponses
- export CSV
- **import CSV** (restaure une sauvegarde exportée depuis LinkOut)
- QR code accueil

## Déployer sur Vercel (avec admin + réponses persistantes)

L'espace admin fonctionne sur Vercel. Pour que les réponses restent enregistrées, il faut une base Postgres (le fichier local ne survit pas sur Vercel).

1. Poussez le repo sur GitHub, puis importez-le dans [Vercel](https://vercel.com).
2. Dans le projet Vercel, ajoutez l'intégration **Neon** (Storage > Create Database > Neon) ou reconnectez une base existante.
3. Ajoutez aussi :
   ```
   ADMIN_PASSWORD=un_mot_de_passe_fort
   ```
4. Redéployez.

### Reconnecter Neon après suppression du projet Vercel

1. Allez sur [console.neon.tech](https://console.neon.tech) et vérifiez que l'ancienne base existe encore.
2. Dans Vercel > projet LinkOut > **Storage** > **Connect Database** > choisissez l'ancienne base Neon (pas une nouvelle si vous voulez récupérer les données encore en base).
3. Laissez le **Custom Prefix** vide pour obtenir `DATABASE_URL` / `POSTGRES_URL`.
4. Vérifiez dans **Settings > Environment Variables** que les variables Neon sont bien là.
5. Ajoutez `ADMIN_PASSWORD` si besoin, puis **Redeploy**.

### Restaurer depuis un export CSV

Si la base Neon a été perdue mais que vous avez un export CSV :

1. Connectez Neon au projet Vercel (étapes ci-dessus).
2. Allez sur `/admin`.
3. Cliquez **Importer un CSV** et sélectionnez votre fichier exporté depuis LinkOut.

Le format attendu est celui de l'export LinkOut : `id, audience, date, question, reponse, label`.

Sans `DATABASE_URL`, le build fonctionne mais les réponses ne seront pas fiables en production.
