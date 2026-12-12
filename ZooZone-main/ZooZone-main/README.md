# AntiFish

AntiFish is a web app for checking suspicious emails, text messages, and phone-call descriptions. It gives users a risk score, matched warning signs, and practical next steps instead of only returning a yes/no scam label.

Christopher Napolin and Eric Jackson built AntiFish as a shared two-person full-stack project and won second place in the Security & Safety category at HenHacks 2026. The app uses a React/TypeScript frontend, a FastAPI backend, scikit-learn text classifiers for email and SMS analysis, rules-based phone-call analysis, Gemini-assisted follow-up guidance, and Firebase-backed scam tracking.

- Live demo: https://chrisnapcode.github.io/AntiFish/
- Devpost: https://devpost.com/software/antifish-dackeq
- Frontend: React, TypeScript, Vite, Tailwind CSS
- Backend: FastAPI, scikit-learn, Gemini API, Firebase Admin SDK, Firestore
- Deployment: GitHub Pages frontend, Railway backend

## What It Does

- Analyzes suspicious email, SMS, and phone-call content.
- Returns a risk score, risk level, verdict, matched scam indicators, and safety recommendations.
- Uses Gemini to generate follow-up questions and optional conversational guidance after the first model/rules pass.
- Lets users browse known scams, search by company name, and find similar scams in the tracker.
- Stores scam records and user-submitted reports in Firestore for the demo database.

## Architecture

```text
React/TypeScript frontend
  -> VITE_API_URL
  -> FastAPI backend on Railway
      -> scikit-learn email and SMS classifiers
      -> rules-based call analysis
      -> Gemini follow-up and chat helpers
      -> Firebase Admin SDK / Firestore scam database
```

The GitHub Pages build injects `VITE_API_URL` from repository secrets. Local development falls back to `http://localhost:8001`.

## Detection Pipeline

AntiFish uses different techniques depending on the communication type:

| Type | Current implementation | Notes |
| --- | --- | --- |
| Email | scikit-learn TF-IDF + Logistic Regression model, plus indicator extraction | Model artifact: `backend/models/email_model.joblib` |
| Text message | scikit-learn TF-IDF + Logistic Regression pipeline blended with rules | Model artifact: `backend/models/text_model_pipeline.joblib` |
| Phone call | Keyword and rules-based heuristic | keyword/rules heuristic |
| Follow-up analysis | Gemini-generated questions, enhanced verdicts, and chat | Falls back to standard analysis if Gemini is unavailable |
| Similar scam search | Simple word-overlap Jaccard similarity over Firestore records | Jaccard word-overlap |

## Model Evidence

The committed notebooks document the training/evaluation work:

| Model | Notebook-reported evaluation |
| --- | --- |
| SMS spam/scam classifier | PR-AUC 0.9801, accuracy 0.9864 on a 516-message test split |
| Email phishing classifier | PR-AUC 0.9984, accuracy 0.9830 on a 7,831-example group-aware test split under the normal input condition |
| SMS rules overlay sanity set | 0.8667 accuracy on a 30-example handcrafted edge-case set |

These metrics are useful for project context, not a production security guarantee. The app is a hackathon/demo project and should not be treated as a replacement for a deployed anti-phishing security product.

The backend also exposes `GET /api/model-status` to report loaded model availability, evaluation metadata, and known limitations without opening the notebooks.

## Backend Capabilities

The FastAPI backend exposes routes for:

- health checks and model-status metadata for the deployed demo
- scam analysis for email, SMS, and phone-call descriptions
- Gemini-assisted follow-up questions and chat when configured
- scam tracker browsing, company lookup, and word-overlap similarity search
- demo report submission to Firestore

## Local Development

### Frontend

```bash
npm install
copy .env.example .env
npm run dev
```

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn main:app --reload --port 8001
```

Use placeholders until you need Gemini or Firestore locally. Do not commit real API keys or Firebase service account credentials.

## Environment Variables

Frontend `.env`:

```text
VITE_API_URL=http://localhost:8001
```

Backend `backend/.env`:

```text
GEMINI_API_KEY=
FIREBASE_SERVICE_ACCOUNT_KEY=
FIREBASE_SERVICE_ACCOUNT_JSON=
BACKEND_CORS_ORIGINS=http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,https://chrisnapcode.github.io
```

## Deployment

- Frontend deploys to GitHub Pages through `.github/workflows/deploy.yml`.
- Backend is configured for Railway with `backend/Procfile` and `backend/railway.toml`.
- The deployed frontend uses the GitHub Actions secret `VITE_API_URL` to call the Railway backend.
- Backend changes require a Railway redeploy. This may happen automatically if the Railway service is connected to this GitHub branch; otherwise redeploy from the Railway dashboard or CLI.

## Limitations

- This is a demo/hackathon project, not production-grade security software.
- Phone-call analysis is rules-based, not an ML model.
- Similarity search uses word overlap, not semantic embeddings or vector search.
- User reports are demo-oriented and need stronger moderation before any real production use.
- Users should remove passwords, account numbers, verification codes, and other sensitive details before submitting content to the live demo.
- In-memory conversation sessions reset when the backend process restarts.
- Model metrics are notebook-reported and should be documented with dataset/split details before making stronger claims.

## Project Summary

Co-built a deployed full-stack phishing analysis demo with React/TypeScript, FastAPI, scikit-learn text classifiers, Gemini-assisted follow-up analysis, and Firebase-backed scam tracking.
