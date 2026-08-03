import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * 크롤러 저장에만 사용하는 Supabase 서버 클라이언트를 생성한다.
 * publishable key는 쓰기 권한용 키가 아니므로 저장 모드에서 거부한다.
 */
export function createSupabaseServerClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";

  if (!url) throw new Error("SUPABASE_URL이 비어 있습니다.");
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY가 비어 있습니다.");
  if (key.startsWith("sb_publishable_")) {
    throw new Error("publishable key가 아닌 서버 전용 secret/service_role key를 설정해 주세요.");
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
