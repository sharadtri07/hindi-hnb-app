/*
 * Where the first-visit sign-ups are saved.
 *
 * Leave both empty  → local test mode: uses server/server.js on the same site (node server/server.js).
 * Fill both in      → Supabase mode: for GitHub Pages. Take them from Supabase:
 *                     Project Settings → API → "Project URL" and the "anon public" / "publishable" key.
 *
 * Both values are meant to be public. The key can only call register_user() and log_visit()
 * (see supabase/setup.sql); it cannot read anyone's data. Never put the "service_role" / "secret" key here.
 */
window.HINDI_DB = Object.freeze({
  url: '',
  key: ''
});
