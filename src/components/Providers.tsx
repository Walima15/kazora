"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useWallet } from "@/hooks/useWallet";

type WalletContextValue = ReturnType<typeof useWallet>;
const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const value = useWallet();
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWalletContext() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWalletContext must be used within WalletProvider");
  return ctx;
}
