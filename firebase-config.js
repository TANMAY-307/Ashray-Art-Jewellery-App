/* =====================================================================
   FIREBASE CONFIG
   Keys are injected via env-config.js (local) or Vercel env vars (production).
   Do NOT hardcode keys here — this file is committed to git.
   ===================================================================== */

if (typeof firebase === 'undefined') {
  const root = document.getElementById('root');
  if (root) {
    root.innerHTML = '<div class="auth-wrap"><div class="auth-card"><div class="auth-title" style="text-align:center;">Can\'t reach Firebase</div><div style="color:var(--ink-dim);font-size:14px;margin-top:12px;text-align:center;line-height:1.6;">This app needs an internet connection to load its cloud database library. Please check your connection and reload the page.</div></div></div>';
  }
  throw new Error('Firebase SDK failed to load (no internet connection?)');
}

const _env = window.__ENV__ || {};

const firebaseConfig = {
  apiKey:            _env.FIREBASE_API_KEY,
  authDomain:        _env.FIREBASE_AUTH_DOMAIN,
  projectId:         _env.FIREBASE_PROJECT_ID,
  storageBucket:     _env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: _env.FIREBASE_MESSAGING_SENDER_ID,
  appId:             _env.FIREBASE_APP_ID,
  measurementId:     _env.FIREBASE_MEASUREMENT_ID,
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db   = firebase.firestore();
try { db.enablePersistence({ synchronizeTabs: true }).catch(() => {}); } catch (e) {}

const CONFIG_NOT_SET = !firebaseConfig.apiKey || firebaseConfig.apiKey === '';
const BRAND_NAME     = "Ashray Art Jewellery";
const LOGO_DATA_URI  = "app_logo.png";
