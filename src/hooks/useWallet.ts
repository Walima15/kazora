"use client";

import { useCallback, useEffect, useState } from "react";
import { CHAINS, type ChainKey } from "@/lib/chains";
import { encodeApprove, encodeFund, encodeRelease, toUnits } from "@/lib/evm";
import { DEMO_POSTER, DEMO_SOLVER } from "@/lib/seed";
import type { Gig } from "@/lib/types";

type Eip1193 = { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> };
declare global {
  interface Window { ethereum?: Eip1193 }
}

export type Identity = { uid: string; username: string };
type ChainInfo = { key: ChainKey; name: string; escrow: string | null; demo: boolean };

export type WalletState = {
  user: Identity | null;
  kind: "demo" | "wallet" | null;
  chain: ChainKey;
  hasProvider: boolean;
  balance: number | null;
  chains: ChainInfo[];
  demo: boolean;
};

const STORE_KEY = "kazora.identity";

async function waitForReceipt(eth: Eip1193, hash: string, tries = 60) {
  for (let i = 0; i < tries; i++) {
    const r = (await eth.request({ method: "eth_getTransactionReceipt", params: [hash] })) as { status?: string } | null;
    if (r) {
      if (r.status !== "0x1") throw new Error("Transaction reverted");
      return;
    }
    await new Promise((res) => setTimeout(res, 2000));
  }
  throw new Error("Timed out waiting for confirmation");
}

export function useWallet() {
  const [state, setState] = useState<WalletState>({
    user: null, kind: null, chain: "arbitrum-sepolia", hasProvider: false, balance: null, chains: [], demo: true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const cfg = await fetch("/api/me").then((r) => r.json()).catch(() => null);
      let saved: { user: Identity; kind: "demo" | "wallet" } | null = null;
      try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null"); } catch {}
      if (cancelled) return;
      setState((s) => ({
        ...s,
        hasProvider: typeof window !== "undefined" && Boolean(window.ethereum),
        chain: cfg?.defaultChain || s.chain,
        chains: cfg?.chains || [],
        demo: cfg ? Boolean(cfg.demo) : true,
        user: saved?.user || null,
        kind: saved?.kind || null,
      }));
    })();
    return () => { cancelled = true; };
  }, []);

  const persist = (user: Identity | null, kind: "demo" | "wallet" | null) => {
    if (user && kind) localStorage.setItem(STORE_KEY, JSON.stringify({ user, kind }));
    else localStorage.removeItem(STORE_KEY);
  };

  const refreshBalance = useCallback(async (address: string, chain: ChainKey) => {
    const d = await fetch(`/api/balance?chain=${chain}&address=${address}`).then((r) => r.json()).catch(() => null);
    setState((s) => ({ ...s, balance: typeof d?.usdc === "number" ? d.usdc : null }));
  }, []);

  const register = async (user: Identity) => {
    await fetch("/api/me", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(user) });
  };

  const enterDemo = useCallback(async (role: "poster" | "solver") => {
    const user = role === "poster" ? DEMO_POSTER : DEMO_SOLVER;
    await register(user);
    persist(user, "demo");
    setState((s) => ({ ...s, user, kind: "demo", balance: null }));
    return user;
  }, []);

  const connectWallet = useCallback(async () => {
    setError(null);
    const eth = window.ethereum;
    if (!eth) {
      setError("No EVM wallet found. Install MetaMask, Coinbase Wallet or Rabby, or continue in Judge Demo Mode.");
      return null;
    }
    setBusy(true);
    try {
      const accounts = (await eth.request({ method: "eth_requestAccounts" })) as string[];
      const address = accounts[0].toLowerCase();
      const chain = CHAINS[state.chain];
      try {
        await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: chain.chainIdHex }] });
      } catch {
        await eth.request({
          method: "wallet_addEthereumChain",
          params: [{ chainId: chain.chainIdHex, chainName: chain.name, rpcUrls: [chain.rpcUrl], blockExplorerUrls: [chain.explorer], nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 } }],
        });
      }
      const user = { uid: address, username: `${address.slice(0, 6)}…${address.slice(-4)}` };
      await register(user);
      persist(user, "wallet");
      setState((s) => ({ ...s, user, kind: "wallet" }));
      await refreshBalance(address, state.chain);
      return user;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Wallet connection failed");
      return null;
    } finally {
      setBusy(false);
    }
  }, [state.chain, refreshBalance]);

  const setChain = useCallback((chain: ChainKey) => {
    setState((s) => ({ ...s, chain }));
    if (state.kind === "wallet" && state.user) refreshBalance(state.user.uid, chain);
  }, [state.kind, state.user, refreshBalance]);

  const signOut = useCallback(() => {
    persist(null, null);
    setState((s) => ({ ...s, user: null, kind: null, balance: null }));
  }, []);

  const ensureUser = useCallback(async (role: "poster" | "solver" = "poster") => {
    if (state.user) return state.user;
    return enterDemo(role);
  }, [state.user, enterDemo]);

  const chainInfo = (key?: string) => state.chains.find((c) => c.key === key);

  /** Locks the gig reward in escrow: approve + fund on-chain, or a demo settlement. */
  const fundEscrow = useCallback(async (gig: Gig) => {
    setBusy(true);
    setError(null);
    try {
      const info = chainInfo(gig.chain);
      let txHash: string | undefined;
      if (info && !info.demo && info.escrow && state.kind === "wallet" && window.ethereum && state.user) {
        const eth = window.ethereum;
        const chain = CHAINS[info.key];
        const amount = toUnits(gig.rewardUsdc);
        const approveHash = (await eth.request({ method: "eth_sendTransaction", params: [{ from: state.user.uid, to: chain.usdc, data: encodeApprove(info.escrow, amount) }] })) as string;
        await waitForReceipt(eth, approveHash);
        const deadline = Math.floor(Date.now() / 1000) + gig.turnaroundHours * 3600 + 7 * 86400;
        txHash = (await eth.request({ method: "eth_sendTransaction", params: [{ from: state.user.uid, to: info.escrow, data: encodeFund(gig.id, amount, deadline) }] })) as string;
        await waitForReceipt(eth, txHash);
      }
      const res = await fetch("/api/escrow/fund", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ gigId: gig.id, txHash, from: state.user?.uid }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Funding failed");
      return data as { gig: Gig; mode: "demo" | "onchain"; txHash: string };
    } catch (e) {
      setError(e instanceof Error ? e.message : "Funding failed");
      throw e;
    } finally {
      setBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.kind, state.user, state.chains]);

  /** Releases escrowed USDC to the solver. */
  const releaseEscrow = useCallback(async (gig: Gig) => {
    setBusy(true);
    setError(null);
    try {
      const info = chainInfo(gig.chain);
      let txHash: string | undefined;
      if (info && !info.demo && info.escrow && state.kind === "wallet" && window.ethereum && state.user && gig.solverUid) {
        const eth = window.ethereum;
        txHash = (await eth.request({ method: "eth_sendTransaction", params: [{ from: state.user.uid, to: info.escrow, data: encodeRelease(gig.id, gig.solverUid) }] })) as string;
        await waitForReceipt(eth, txHash);
      }
      const res = await fetch(`/api/gigs/${gig.id}/release`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ posterUid: state.user?.uid, txHash }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Release failed");
      return data as { gig: Gig; mode: "demo" | "onchain"; txHash: string };
    } catch (e) {
      setError(e instanceof Error ? e.message : "Release failed");
      throw e;
    } finally {
      setBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.kind, state.user, state.chains]);

  return { state, busy, error, setError, enterDemo, connectWallet, setChain, signOut, ensureUser, fundEscrow, releaseEscrow, refreshBalance };
}
