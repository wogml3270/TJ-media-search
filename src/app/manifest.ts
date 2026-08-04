import type { MetadataRoute } from "next";

/** 설치형 웹앱과 모바일 홈 화면에 사용할 서비스 정보를 제공한다. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TJ 노래 검색",
    short_name: "노래 검색",
    description: "TJ 노래방 곡을 제목, 가수, 작사가, 작곡가, 곡번호로 빠르게 검색하세요.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4ede4",
    theme_color: "#4a154b",
    lang: "ko-KR",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
