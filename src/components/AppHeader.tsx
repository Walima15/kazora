"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useWalletContext } from "./Providers";
import { LogoMark } from "./Logo";
import { CHAINS, type ChainKey } from "@/lib/chains";

const NAV = [
  { href: "/", label: "Marketplace" },
  { href: "/post", label: "Post a gig" },
  { href: "/profile", label: "Profile" },
  { href: "/readiness", label: "Network" },
];

export function TopBar() {
  const pathname = usePathname();
  const { state, busy, connectWallet, enterDemo, signOut, setChain, error, setError } = useWalletContext();
  const [open, setOpen] = useState(false);
  return (
    <header className="kz-topbar">
      <div className="kz-container flex items-center gap-6 h-16">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <LogoMark size={30} />
          <span className="kz-wordmark">Kazora</span>
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          {NAV.map((n) => {
            const active = n.href === "/" ? pathname === "/" : pathname.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} className={`kz-navlink ${active ? "is-active" : ""}`}>{n.label}</Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <select aria-label="Network" className="kz-chain-select" value={state.chain} onChange={(e) => setChain(e.target.value as ChainKey)}>
            {Object.values(CHAINS).map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
          </select>
          <span className={`kz-mode ${state.demo ? "is-demo" : "is-live"}`}>{state.demo ? "Judge Demo" : "On-chain"}</span>
          <div className="relative">
            <button className="kz-btn kz-btn-dark" onClick={() => setOpen((o) => !o)} disabled={busy}>
              {state.user ? (
                <><span className="kz-dot" />{state.user.username}{state.balance !== null ? <span className="kz-mono opacity-70">· {state.balance.toFixed(2)} USDC</span> : null}</>
              ) : "Connect"}
            </button>
            {open ? (
              <div className="kz-menu" onMouseLeave={() => setOpen(false)}>
                <p className="kz-eyebrow px-3 pt-2">Wallet</p>
                <button onClick={async () => { setOpen(false); await connectWallet(); }}>Connect EVM wallet{state.hasProvider ? "" : " (none detected)"}</button>
                <p className="kz-eyebrow px-3 pt-3">Judge Demo Mode</p>
                <button onClick={() => { setOpen(false); enterDemo("poster"); }}>Act as poster · amara_studio</button>
                <button onClick={() => { setOpen(false); enterDemo("solver"); }}>Act as solver · lombe_fixes</button>
                {state.user ? <button className="text-[var(--danger)]" onClick={() => { setOpen(false); signOut(); }}>Disconnect</button> : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
      {error ? (
        <div className="kz-container pb-3"><div className="kz-alert" onClick={() => setError(null)}>{error}</div></div>
      ) : null}
    </header>
  );
}

export function PageHeader({ eyebrow, title, subtitle, children }: { eyebrow?: string; title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="kz-container pt-10 pb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow ? <p className="kz-eyebrow mb-2">{eyebrow}</p> : null}
        <h1 className="kz-h1">{title}</h1>
        {subtitle ? <p className="kz-sub mt-3">{subtitle}</p> : null}
      </div>
      {children}
    </div>
  );
}
