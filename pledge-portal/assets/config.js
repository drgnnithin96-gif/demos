// Demo build: no database and no password. Data lives in this browser only.
window.AC_CONFIG = { SUPABASE_URL: "", SUPABASE_ANON_KEY: "", ADMIN_PASSWORD: "demo", EVIDENCE_BUCKET: "demo", CLAUDE_PROXY_URL: "" };
try { sessionStorage.setItem('ac_admin', '1'); } catch (e) {}
