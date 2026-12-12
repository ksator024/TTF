import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Env (öffentliche Werte stehen in `.env`, lokal überschreibbar per `.env.local`):
 * - NEXT_PUBLIC_SUPABASE_URL
 * - NEXT_PUBLIC_SUPABASE_ANON_KEY
 *
 * Direkt als `process.env.NEXT_PUBLIC_…` gelesen, damit Next sie ins
 * Client-Bundle einsetzt.
 */
let client: SupabaseClient | null = null;

/** true, wenn Supabase konfiguriert ist (sonst z. B. lokaler Fallback). */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

/** Gemeinsamer Supabase-Client (Browser + Server, anon key). */
export function getSupabase(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "Supabase nicht konfiguriert: NEXT_PUBLIC_SUPABASE_URL und NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local setzen.",
    );
  }
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

/** Wirft mit lesbarer Meldung, falls Supabase einen Fehler liefert. */
export function unwrap<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  if (res.data === null) throw new Error(`${what}: keine Daten`);
  return res.data;
}
