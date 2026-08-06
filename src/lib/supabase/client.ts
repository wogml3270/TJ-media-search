import { createBrowserClient } from "@supabase/ssr";

/** OAuth 세션과 사용자별 RLS 요청에 사용하는 브라우저 Supabase 클라이언트다. */
export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";
  if (!url || !key) throw new Error("공개 Supabase 환경변수가 설정되지 않았습니다.");
  return createBrowserClient(url, key);
}
