import type { MetadataRoute } from "next";

const SITE_URL = "https://tj-media-search.vercel.app";

/** 공개 화면은 수집을 허용하고 API 경로는 검색엔진에서 제외한다. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
