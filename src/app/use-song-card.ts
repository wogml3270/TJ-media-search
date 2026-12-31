"use client";

import { type KeyboardEvent, type MouseEvent, useState } from "react";

/** 카드 내부에서 모달 열기로 이어지면 안 되는 상호작용 요소 선택자다. */
const INTERACTIVE_SELECTOR = "button, a, input, select, textarea, summary, details, label";

/** 클릭 대상이 버튼·링크·크레딧 펼치기 같은 내부 상호작용 요소인지 판별한다. */
function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null;
}

/**
 * 곡 카드 전체를 눌러 TJ 번호 모달을 여는 상태와 접근성 속성을 만든다.
 * 카드 안의 버튼·링크·크레딧 토글을 누르면 모달이 열리지 않고 원래 동작만 실행된다.
 */
export function useSongCardModal() {
  const [open, setOpen] = useState(false);
  const cardProps = {
    role: "button" as const,
    tabIndex: 0,
    "aria-haspopup": "dialog" as const,
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (event.defaultPrevented || isInteractiveTarget(event.target)) return;
      setOpen(true);
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget) return;
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      setOpen(true);
    },
  };
  return { open, setOpen, cardProps };
}
