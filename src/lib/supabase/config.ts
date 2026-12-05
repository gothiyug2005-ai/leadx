export interface SupabaseConfig {
  url: string;
  publishableKey: string;
}

/**
 * Public Supabase settings. These are safe to ship to the browser: the
 * publishable key only works together with a signed-in user's session and
 * Row Level Security.
 *
 * Returns null when the project has not been connected to Supabase yet, so
 * callers can show the setup screen instead of crashing.
 */
export function getSupabaseConfig(): SupabaseConfig | null {
  // Referenced literally so Next.js can inline them into the browser bundle.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) return null;
  if (isSecretKey(publishableKey)) {
    // A secret key here would let every user see every user's data, and
    // would be sent to every browser. Refuse to run rather than leak.
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY holds a SECRET key. Use the publishable key (sb_publishable_…) or the legacy anon key, and rotate the secret key.",
    );
  }
  return { url, publishableKey };
}

/**
 * True for keys that bypass Row Level Security: new-style secret keys, and
 * legacy JWT keys whose role is service_role.
 */
export function isSecretKey(key: string): boolean {
  const value = key.trim();
  if (value.startsWith("sb_secret_")) return true;
  const payload = value.split(".")[1];
  if (!payload) return false;
  try {
    const json = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/")),
    ) as { role?: unknown };
    return json.role === "service_role";
  } catch {
    return false;
  }
}

export function requireSupabaseConfig(): SupabaseConfig {
  const config = getSupabaseConfig();
  if (!config) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    );
  }
  return config;
}

/** True when the Supabase URL points at a local development stack. */
export function isLocalSupabase(config: SupabaseConfig | null): boolean {
  if (!config) return false;
  try {
    const { hostname } = new URL(config.url);
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch {
    return false;
  }
}
