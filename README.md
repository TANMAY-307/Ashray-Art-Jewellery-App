# Ashray Art Jewellery

## Local Development

1. Install dependencies:
   ```
   npm install
   ```

2. Copy the example config and fill in your Firebase keys:
   ```
   cp env-config.example.js env-config.js
   ```
   Then edit `env-config.js` with your real values.  
   ⚠️ `env-config.js` is gitignored — never commit it.

3. Start the local server:
   ```
   npm start
   ```
   Open http://localhost:5000

---

## Deploy to Vercel

### Step 1 — Push to GitHub
Make sure `env-config.js` is NOT in your repo (it's in `.gitignore`).

### Step 2 — Add Environment Variables in Vercel
Go to your Vercel project → **Settings → Environment Variables** and add:

| Name | Value |
|------|-------|
| `FIREBASE_API_KEY` | your key |
| `FIREBASE_AUTH_DOMAIN` | your-project.firebaseapp.com |
| `FIREBASE_PROJECT_ID` | your-project-id |
| `FIREBASE_STORAGE_BUCKET` | your-project.firebasestorage.app |
| `FIREBASE_MESSAGING_SENDER_ID` | your sender id |
| `FIREBASE_APP_ID` | your app id |
| `FIREBASE_MEASUREMENT_ID` | your measurement id |

### Step 3 — Deploy
Vercel will automatically run `node build.js` (the `buildCommand` in `vercel.json`),
which generates `env-config.js` on the server using your env vars — keys never touch GitHub.

---

## File Structure

```
├── index.html             # Main app entry point
├── firebase-config.js     # Reads keys from window.__ENV__ (no hardcoded keys)
├── env-config.js          # ⛔ GITIGNORED — local secrets only
├── env-config.example.js  # ✅ Safe template — commit this
├── build.js               # Vercel build script — generates env-config.js
├── vercel.json            # Vercel config
├── package.json
├── .gitignore
├── state.js
├── theme.js
├── format-calc.js
├── firestore.js
├── render.js
├── pdf-export.js
├── events.js
├── styles.css
└── app_logo.png
```
