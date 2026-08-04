import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** iOS 홈 화면에서도 식별되는 마이크·검색 심볼 아이콘을 생성한다. */
export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 40, background: "#4a154b", color: "white", fontSize: 92, fontWeight: 800 }}>
      ♪⌕
    </div>,
    size,
  );
}
