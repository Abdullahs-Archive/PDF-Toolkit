# Firebase Deployment Guide — Folio PDF Toolkit

## How Firebase fits this project

Firebase gives you two things:

- **Firebase Hosting** — serves your Next.js frontend as a static site (fast, global CDN, free tier)
- **Firebase Cloud Functions** — runs your Express backend as a serverless function (spins up on demand, no server to manage)

```
User's browser
     │
     ├─── GET /  ──────────────────► Firebase Hosting (static Next.js files)
     │
     └─── POST /api/pdf/merge ─────► Firebase Cloud Function (your Express backend)
```

The `firebase.json` file tells Firebase: "serve the frontend from `/frontend/out`, and for any request to `/api/*`, route it to the Cloud Function named `api`."

---

## Prerequisites

You need:
- A Google account
- Node.js 18+ installed
- npm installed

---

## Step 1 — Install Firebase CLI

```bash
npm install -g firebase-tools
```

Verify it worked:
```bash
firebase --version
```

---

## Step 2 — Login to Firebase

```bash
firebase login
```

This opens a browser. Sign in with your Google account.

---

## Step 3 — Create a Firebase Project

1. Go to **https://console.firebase.google.com**
2. Click **"Add project"**
3. Give it a name like `folio-pdf-toolkit`
4. Disable Google Analytics (you don't need it)
5. Click **Create project**
6. Wait for it to finish, then click **Continue**

Note your **Project ID** — it looks like `folio-pdf-toolkit-a1b2c` (Firebase auto-generates a suffix). You'll need this.

---

## Step 4 — Upgrade to Blaze Plan (required for Cloud Functions)

Firebase's free "Spark" plan does NOT allow outbound network calls from Cloud Functions. You need the **Blaze (pay-as-you-go)** plan.

Don't panic — for a PDF toolkit with normal traffic you will pay **$0 or a few cents per month**. Blaze just removes the restriction.

1. In the Firebase Console, click **"Upgrade"** in the bottom-left
2. Select **Blaze plan**
3. Enter a credit card
4. Set a **budget alert** of $5 so you get emailed if anything unexpected happens

---

## Step 5 — Connect your local project to Firebase

Inside the `pdf-toolkit/` folder (the root, not frontend or backend):

```bash
firebase use YOUR_PROJECT_ID
```

Replace `YOUR_PROJECT_ID` with the ID from Step 3. This updates `.firebaserc`.

---

## Step 6 — Build the frontend

```bash
cd frontend

# Create your production environment file
echo "NEXT_PUBLIC_API_URL=https://us-central1-YOUR_PROJECT_ID.cloudfunctions.net" > .env.production

# Install dependencies
npm install

# Build the static export
npm run build
```

This creates a `frontend/out/` folder — these are the static HTML/CSS/JS files Firebase Hosting will serve.

**Important:** Replace `YOUR_PROJECT_ID` in the echo command above with your actual Firebase project ID. The Cloud Function URL always follows this pattern:
```
https://us-central1-YOUR_PROJECT_ID.cloudfunctions.net
```

---

## Step 7 — Install backend dependencies

```bash
cd ../backend
npm install
```

---

## Step 8 — Deploy everything

From the root `pdf-toolkit/` folder:

```bash
firebase deploy
```

Firebase will:
1. Upload `frontend/out/` to Firebase Hosting
2. Deploy the Express app in `backend/` as a Cloud Function named `api`

This takes 2–5 minutes the first time (Cloud Functions deploy slowly).

When it finishes you'll see:
```
✔  Deploy complete!

Hosting URL: https://folio-pdf-toolkit-a1b2c.web.app
Function URL (api): https://us-central1-folio-pdf-toolkit-a1b2c.cloudfunctions.net/api
```

Open the Hosting URL — your app is live.

---

## Step 9 — Test it

Open your Hosting URL and try each tool. If anything fails:

```bash
firebase functions:log
```

This streams your Cloud Function logs so you can see errors.

---

## Redeploying after changes

If you change the **frontend**:
```bash
cd frontend
npm run build
cd ..
firebase deploy --only hosting
```

If you change the **backend**:
```bash
firebase deploy --only functions
```

Deploy both:
```bash
firebase deploy
```

---

## Local testing before deploying

Firebase has an emulator that runs everything locally:

```bash
# Install emulators the first time
firebase setup:emulators:hosting
firebase setup:emulators:functions

# Run the emulator
firebase emulators:start
```

This runs the full stack locally at `http://localhost:5000` — identical to production.

---

## Important things to know about Cloud Functions

**Cold starts:** Cloud Functions "sleep" when not in use and take 1–3 seconds to wake up on the first request. After that they're fast. This is normal.

**`/tmp` storage:** Cloud Functions can only write files to `/tmp`. The backend already handles this — all temp files go to `/tmp/pdf-toolkit`. Firebase automatically clears `/tmp` when a function instance shuts down, so you don't need the cron cleanup job. This is already handled in the code.

**100MB file limit:** Firebase Hosting has a 10MB request body limit by default, but Cloud Functions allow up to 32MB. For the 100MB limit you set, you'd need to use Firebase Storage (see advanced section below).

**Timeout:** Functions are set to 120 seconds timeout in the code (`timeoutSeconds: 120`). This is enough for most PDFs. Very large files might hit this.

**Memory:** Functions are set to 512MB in the code. This handles pdf-lib and sharp comfortably.

---

## Costs (realistic estimate)

Firebase Cloud Functions free tier (per month):
- 2 million invocations free
- 400,000 GB-seconds compute free
- 200 GB outbound transfer free

For a PDF toolkit with normal traffic (say, 1,000 users/day), you'll realistically pay **$0–$2/month**. The free tier is very generous.

Firebase Hosting:
- 10 GB storage free
- 360 MB/day transfer free
- Beyond that: $0.026/GB

---

## Custom Domain (optional)

1. In Firebase Console → Hosting → Add custom domain
2. Enter your domain (e.g. `foliopdf.com`)
3. Firebase gives you DNS records to add at your registrar
4. SSL is automatic and free

---

## Advanced: Increase file size limit beyond 32MB

If you want to handle very large PDFs (100MB+), you need Firebase Storage:

1. Enable Firebase Storage in the console
2. Upload the file to Storage from the frontend using the Firebase SDK
3. Trigger a Cloud Function via a Storage trigger (not HTTP)
4. Process the file and write back to Storage
5. Generate a signed download URL and return it to the frontend

This is a bigger change but the architecture is well-documented at firebase.google.com/docs/storage.

---

## Troubleshooting

**"Error: Functions did not deploy properly"**
— Run `cd backend && npm install` and try again. Sharp sometimes needs to rebuild native binaries.

**"Your project doesn't support Cloud Functions"**
— You're on Spark plan. Upgrade to Blaze (Step 4).

**API calls return 404 in production**
— The `NEXT_PUBLIC_API_URL` in `.env.production` is wrong. Rebuild the frontend with the correct URL.

**"Cannot find module 'firebase-functions'"**
— Run `npm install` inside the `backend/` folder.

**Functions work locally but not in production**
— Check `firebase functions:log` for the actual error. Most common cause is a missing package in `backend/package.json`.
