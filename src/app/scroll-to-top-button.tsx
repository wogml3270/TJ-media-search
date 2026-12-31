"use client";

import { useEffect, useState } from "react";

/** 일정 거리 이상 스크롤했을 때 오른쪽 아래에 나타나는 '맨 위로' 플로팅 버튼이다. */
export function ScrollToTopButton({ threshold = 420 }: { threshold?: number }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handleScroll = () => setShow(window.scrollY > threshold);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [threshold]);

  return <button
    type="button"
    aria-label="맨 위로"
    title="맨 위로"
    onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    className={`fixed right-[clamp(0.65rem,2.6vw,1rem)] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex size-11 items-center justify-center rounded-full bg-[#4a154b] text-white shadow-lg transition-all duration-300 hover:bg-[#611f69] ${show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true"><path d="M12 19V5" /><path d="m5 12 7-7 7 7" /></svg>
  </button>;
}
