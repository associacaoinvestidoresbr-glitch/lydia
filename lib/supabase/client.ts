import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    "https://zbkhfwzgkmigofzuuzxt.supabase.co"!,
    "sb_publishable_YJkqGsE69DpMynSfWTgrqg_Eu4mkOhH"!,
  );
}

