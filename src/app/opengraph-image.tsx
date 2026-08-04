import { ImageResponse } from "next/og";

export const alt = "TJ 노래 검색 - 곡 제목과 가수로 빠르게 찾기";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** 카카오톡과 SNS에 링크를 공유할 때 표시할 브랜드 이미지를 생성한다. */
export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#f4ede4", color: "#1d1d1d", padding: 72 }}>
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", borderRadius: 48, background: "white", padding: "72px 84px", boxShadow: "0 24px 70px rgba(74,21,75,.14)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ color: "#4a154b", fontSize: 30, fontWeight: 700 }}>노래방에서 부를 곡을 빠르게</div>
          <div style={{ maxWidth: 680, fontSize: 78, lineHeight: 1.08, fontWeight: 900 }}>TJ 노래 검색</div>
          <div style={{ color: "#57534e", fontSize: 34 }}>곡 제목 · 가수 · 작사 · 작곡 · 곡번호</div>
        </div>
        <div style={{ width: 250, height: 250, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 64, background: "#4a154b", color: "white", fontSize: 126, fontWeight: 900 }}>♪⌕</div>
      </div>
    </div>,
    size,
  );
}
