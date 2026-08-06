interface IdentityLike {
  identity_data?: Record<string, unknown> | null;
}

interface UserProfileLike {
  user_metadata?: Record<string, unknown> | null;
  identities?: IdentityLike[] | null;
}

const AVATAR_KEYS = ["avatar_url", "picture", "profile_image", "thumbnail_image"] as const;

/** Google·Kakao가 서로 다른 이름으로 전달하는 프로필 이미지 URL을 하나로 통합한다. */
export function getUserAvatarUrl(user: UserProfileLike | null | undefined): string | null {
  const sources = [user?.user_metadata, ...(user?.identities?.map((identity) => identity.identity_data) ?? [])];
  for (const source of sources) {
    for (const key of AVATAR_KEYS) {
      const value = source?.[key];
      if (typeof value !== "string" || !value.trim()) continue;
      try {
        const url = new URL(value);
        if (url.protocol === "https:" || url.protocol === "http:") return url.toString();
      } catch { /* 잘못된 외부 이미지 URL은 기본 프로필로 대체한다. */ }
    }
  }
  return null;
}
