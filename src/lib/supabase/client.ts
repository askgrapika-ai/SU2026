import { createBrowserClient } from "@supabase/ssr";

/**
 * Creates and returns a Supabase client for Client Components.
 * Reads environment variables configured via NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
 * Falls back gracefully if environment variables are unconfigured during local development.
 */
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    // Non-throwing stub logger for development before credentials are provided
    if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
      console.warn(
        "Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY) are not set. Database integration will be active once credentials are configured."
      );
    }
    // Return standard client configured with dummy values to prevent initialization crash
    return createBrowserClient(
      supabaseUrl || "https://placeholder-project.supabase.co",
      supabaseAnonKey || "placeholder-anon-key"
    );
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
