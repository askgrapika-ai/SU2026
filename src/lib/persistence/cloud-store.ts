/**
 * Cloud Persistence Adapter for Vercel Serverless + Supabase
 * Supports:
 * 1. Supabase Postgres (bsu_app_state table) when real Supabase env vars are configured
 * 2. Local Disk JSON (.bsu-local-state.json) when running locally (non-Vercel)
 * 3. Safe fallback to globalThis memory cache with short TTL revalidation
 */

import { createClient as createSupabaseJsClient, SupabaseClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

export type PersistenceMode = "SUPABASE_CLOUD" | "LOCAL_DISK" | "EPHEMERAL_MEMORY";

export interface PersistenceStatus {
  mode: PersistenceMode;
  supabaseConfigured: boolean;
  supabaseUrl?: string;
  tableName: string;
  lastHydratedAt?: string;
  lastSavedAt?: string;
  lastError?: string;
}

const TABLE_NAME = "bsu_app_state";
const LOCAL_STATE_FILE = path.join(process.cwd(), ".bsu-local-state.json");

interface PersistenceRuntimeState {
  hydratedAtMs: number;
  lastHydratedAt?: string;
  lastSavedAt?: string;
  lastError?: string;
  hydratePromise: Promise<void> | null;
  localLoaded: boolean;
}

const gPersist = globalThis as unknown as {
  __BSU_PERSIST_RUNTIME__?: PersistenceRuntimeState;
};

if (!gPersist.__BSU_PERSIST_RUNTIME__) {
  gPersist.__BSU_PERSIST_RUNTIME__ = {
    hydratedAtMs: 0,
    hydratePromise: null,
    localLoaded: false,
  };
}

const runtime = gPersist.__BSU_PERSIST_RUNTIME__!;

function getNormalizedSupabaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  return raw.replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
}

export function isSupabaseConfigured(): boolean {
  const url = getNormalizedSupabaseUrl();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();
  return (
    Boolean(url) &&
    Boolean(key) &&
    !url.includes("placeholder-project") &&
    !url.includes("your-project-id") &&
    !key.includes("placeholder-anon-key") &&
    !key.includes("your-supabase-anon-key")
  );
}

function getSupabaseAdminClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  const url = getNormalizedSupabaseUrl();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )!.trim();
  return createSupabaseJsClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getPersistenceMode(): PersistenceMode {
  if (isSupabaseConfigured()) return "SUPABASE_CLOUD";
  if (!process.env.VERCEL) return "LOCAL_DISK";
  return "EPHEMERAL_MEMORY";
}

export function getPersistenceStatus(): PersistenceStatus {
  const mode = getPersistenceMode();
  return {
    mode,
    supabaseConfigured: isSupabaseConfigured(),
    supabaseUrl: isSupabaseConfigured() ? getNormalizedSupabaseUrl() : undefined,
    tableName: TABLE_NAME,
    lastHydratedAt: runtime.lastHydratedAt,
    lastSavedAt: runtime.lastSavedAt,
    lastError: runtime.lastError,
  };
}

export async function loadStateSlice<T>(key: string): Promise<T | null> {
  const mode = getPersistenceMode();

  if (mode === "SUPABASE_CLOUD") {
    const client = getSupabaseAdminClient();
    if (!client) return null;
    try {
      const { data, error } = await client
        .from(TABLE_NAME)
        .select("payload")
        .eq("state_key", key)
        .maybeSingle();

      if (error) {
        runtime.lastError = `Supabase load (${key}): ${error.message}`;
        return null;
      }
      runtime.lastError = undefined;
      return (data?.payload as T) ?? null;
    } catch (err: any) {
      runtime.lastError = `Supabase load (${key}): ${err?.message || "Unknown error"}`;
      return null;
    }
  }

  if (mode === "LOCAL_DISK") {
    try {
      if (!fs.existsSync(LOCAL_STATE_FILE)) return null;
      const raw = fs.readFileSync(LOCAL_STATE_FILE, "utf8");
      const parsed = JSON.parse(raw);
      return (parsed?.[key] as T) ?? null;
    } catch {
      return null;
    }
  }

  return null;
}

export async function saveStateSlice<T>(key: string, payload: T): Promise<boolean> {
  const mode = getPersistenceMode();

  if (mode === "SUPABASE_CLOUD") {
    const client = getSupabaseAdminClient();
    if (!client) return false;
    try {
      const now = new Date().toISOString();
      const { error } = await client.from(TABLE_NAME).upsert(
        {
          state_key: key,
          payload: payload as any,
          updated_at: now,
        },
        { onConflict: "state_key" }
      );

      if (error) {
        runtime.lastError = `Supabase save (${key}): ${error.message}`;
        console.error(runtime.lastError);
        return false;
      }
      runtime.lastSavedAt = now;
      runtime.lastError = undefined;
      return true;
    } catch (err: any) {
      runtime.lastError = `Supabase save (${key}): ${err?.message || "Unknown error"}`;
      console.error(runtime.lastError);
      return false;
    }
  }

  if (mode === "LOCAL_DISK") {
    try {
      let existing: Record<string, any> = {};
      if (fs.existsSync(LOCAL_STATE_FILE)) {
        try {
          existing = JSON.parse(fs.readFileSync(LOCAL_STATE_FILE, "utf8")) || {};
        } catch {
          existing = {};
        }
      }
      existing[key] = payload;
      fs.writeFileSync(LOCAL_STATE_FILE, JSON.stringify(existing, null, 2), "utf8");
      runtime.lastSavedAt = new Date().toISOString();
      return true;
    } catch (err: any) {
      runtime.lastError = `Local save (${key}): ${err?.message || "Failed"}`;
      return false;
    }
  }

  return false;
}

export async function loadAllStateSlices(): Promise<Record<string, any> | null> {
  const mode = getPersistenceMode();

  if (mode === "SUPABASE_CLOUD") {
    const client = getSupabaseAdminClient();
    if (!client) return null;
    try {
      const { data, error } = await client.from(TABLE_NAME).select("state_key, payload");
      if (error) {
        runtime.lastError = `Supabase hydrate: ${error.message}`;
        return null;
      }
      const map: Record<string, any> = {};
      for (const row of data || []) {
        map[row.state_key] = row.payload;
      }
      runtime.lastError = undefined;
      return map;
    } catch (err: any) {
      runtime.lastError = `Supabase hydrate: ${err?.message || "Unknown error"}`;
      return null;
    }
  }

  if (mode === "LOCAL_DISK") {
    try {
      if (!fs.existsSync(LOCAL_STATE_FILE)) return null;
      return JSON.parse(fs.readFileSync(LOCAL_STATE_FILE, "utf8"));
    } catch {
      return null;
    }
  }

  return null;
}

export function getRuntimeHydrationMeta() {
  return runtime;
}
