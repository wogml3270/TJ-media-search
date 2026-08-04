import type { Metadata } from "next";
import type { ReactNode } from "react";
import { QueryProvider } from "./query-provider";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://tj-media-search.vercel.app"),
  applicationName: "TJ 노래 검색",
  title: {
    default: "TJ 노래 검색 | 곡 제목·가수·곡번호 검색",
    template: "%s | TJ 노래 검색",
  },
  description: "TJ 노래방 곡을 제목, 가수, 작사가, 작곡가, 곡번호로 빠르게 검색하고 이달의 최신곡도 확인하세요.",
  keywords: ["TJ 노래 검색", "TJ 노래방", "노래방 검색", "곡번호 검색", "노래 제목 검색", "가수 검색", "노래방 최신곡"],
  authors: [{ name: "재희" }],
  creator: "재희",
  publisher: "재희",
  category: "music",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: "TJ 노래 검색",
    title: "TJ 노래 검색 | 노래방 곡을 빠르게",
    description: "곡 제목, 가수, 작사·작곡가, 곡번호로 TJ 노래방 곡을 검색하고 이달의 최신곡을 확인하세요.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "TJ 노래 검색" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "TJ 노래 검색 | 노래방 곡을 빠르게",
    description: "곡 제목, 가수, 작사·작곡가, 곡번호로 TJ 노래방 곡을 검색하세요.",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  formatDetection: { telephone: false, address: false, email: false },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ko">
      <body><QueryProvider>{children}</QueryProvider></body>
    </html>
  );
}
