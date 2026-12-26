// The website's database (Supabase). Visitors only ever read the shop's
// products and save an anonymous fitness test, so the public pages use two
// small requests; the full library loads on the admin page alone.
const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY; // the public key: what it may do is set in supabase/04_security.sql

export const hasDatabase = !!(URL_ && KEY);
export const PRODUCT_IMAGE_BUCKET = "product-images";

async function request(path, init = {}, ms = 6000) {
  if (!hasDatabase) throw new Error("No database is connected");
  const res = await fetch(`${URL_}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", ...init.headers },
    signal: AbortSignal.timeout?.(ms),
  });
  if (!res.ok) throw new Error(`The database answered ${res.status}`);
  return res;
}

export const readRows = async (path) => (await request(path)).json();
export const addRow = (table, row) => request(table, { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(row) });

let client;
/** The full client, for the admin page. */
export async function adminClient() {
  if (!hasDatabase) return null;
  if (!client) {
    const { createClient } = await import("@supabase/supabase-js");
    // signed in for this tab only: closing it signs out
    client = createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, storage: window.sessionStorage } });
  }
  return client;
}
