"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { AuthProvider } from "./auth-provider";
import { SetlistProvider } from "./setlist-provider";
import { ViewModeProvider } from "./view-mode-provider";

/** 브라우저별 검색 캐시를 한 번만 만들고 전체 화면에 React Query를 제공한다. */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        gcTime: 15 * 60 * 1000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  }));

  return <QueryClientProvider client={queryClient}><ViewModeProvider><AuthProvider><SetlistProvider>{children}</SetlistProvider></AuthProvider></ViewModeProvider></QueryClientProvider>;
}
