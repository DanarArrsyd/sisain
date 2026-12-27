import type { CookieOptions } from "@supabase/ssr";
import { sessionCookieOptions } from "@/server/auth/cookies";

export const FLOW_COOKIE = "google-oauth";
export const CALLBACK_PATH = "/api/google/callback";

export const flowCookieOptions: CookieOptions = { ...sessionCookieOptions, path: CALLBACK_PATH, maxAge: 600 };
