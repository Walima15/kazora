"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/AppHeader";
import { SAMPLE_TX, addressUrl, getChain, type ChainKey } from "@/lib/chains";
import type { TxVerification } from "@/lib/evm";

type Net = { key: ChainKey; name: string; ok: boolean; chainId?: number; blockNumber?: number; usdc: string; usdcDeployed?: boolean; latencyMs: number; escrow: string | null; demo: boolean; error?: string };

export function ReadinessClient() {
  const [nets, setNets] = useState<Net[] | null>(null);
  const [tx, setTx] = useState(SAMPLE_TX.hash);
  const [chain, setChain] = useState<ChainKey>(SAMPLE_TX.chain);
  const [result, setResult] = useState<TxVerification | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { fetch("/api/network").then((r) => r.json()).then((d) => setNets(d.networks)); }, []);

  async function verify() {
    setVerifying(true); setErr(null); setResult(null);
    const res = await fetch(`/api/verify?chain=${chain}&tx=${tx.trim()}`);
    const data = await res.json();
    if (!res.ok) setErr(data.error); else setResult(data);
    setVerifying(false);
  }

  return (
    <>
      <PageHeader eyebrow="Network status" title="Live chain readiness." subtitle="Kazora talks to public testnet RPCs directly. Nothing here is mocked: chain IDs, block heights and the USDC contracts are read live." />
      <section className="kz-container pb-20 space-y-6">
        <div className="grid md:grid-cols-2 gap-5">
          {(nets || [null, null]).map((n, i) => (
            <div key={n?.key || i} className="kz-card p-7">
              {n ? (
                <>
                  <div className="flex items-center justify-between"><h3 className="kz-h3">{n.name}</h3><span className={`kz-status ${n.ok ? "kz-status-completed" : "kz-status-cancelled"}`}>{n.ok ? "RPC healthy" : "RPC error"}</span></div>
                  <dl className="kz-dl kz-dl-light mt-4">
                    <div><dt>Chain ID</dt><dd className="kz-mono">{n.chainId ?? "—"}</dd></div>
                    <div><dt>Latest block</dt><dd className="kz-mono">{n.blockNumber?.toLocaleString() ?? "—"}</dd></div>
                    <div><dt>RPC latency</dt><dd className="kz-mono">{n.latencyMs} ms</dd></div>
                    <div><dt>USDC contract</dt><dd><a className="kz-mono kz-link" href={addressUrl(getChain(n.key), n.usdc)} target="_blank" rel="noreferrer">{n.usdc.slice(0, 8)}…{n.usdc.slice(-6)}</a> {n.usdcDeployed ? "✓" : ""}</dd></div>
                    <div><dt>KazoraEscrow</dt><dd className="kz-mono">{n.escrow ? `${n.escrow.slice(0, 8)}…` : "Not deployed · demo"}</dd></div>
                  </dl>
                </>
              ) : <p className="kz-muted">Checking RPC…</p>}
            </div>
          ))}
        </div>

        <div className="kz-card p-7">
          <h3 className="kz-h3">Verify any USDC transaction</h3>
          <p className="kz-muted text-sm mt-1">The same verifier the server uses before it marks a gig funded or paid. Pre-filled with a real Arbitrum Sepolia USDC transfer.</p>
          <div className="flex flex-wrap gap-3 mt-4">
            <select className="kz-input max-w-[200px]" value={chain} onChange={(e) => setChain(e.target.value as ChainKey)}>
              <option value="arbitrum-sepolia">Arbitrum Sepolia</option>
              <option value="base-sepolia">Base Sepolia</option>
            </select>
            <input className="kz-input kz-mono flex-1 min-w-[280px]" value={tx} onChange={(e) => setTx(e.target.value)} />
            <button className="kz-btn kz-btn-dark" onClick={verify} disabled={verifying}>{verifying ? "Reading chain…" : "Verify on-chain"}</button>
          </div>
          {err ? <p className="kz-alert mt-4">{err}</p> : null}
          {result ? (
            <div className={`kz-verify mt-5 ${result.ok ? "is-ok" : "is-bad"}`}>
              <p className="font-semibold">{result.ok ? "Verified on " + result.chain : result.reason}</p>
              <p className="kz-mono text-xs mt-1">Status {result.status} · block {result.blockNumber?.toLocaleString()}</p>
              {result.transfers.map((t) => (
                <p key={t.logIndex} className="kz-mono text-xs mt-2">{t.amount.toFixed(2)} USDC · {t.from.slice(0, 8)}… → {t.to.slice(0, 8)}…</p>
              ))}
            </div>
          ) : null}
        </div>

        <div className="kz-card p-7 text-sm leading-relaxed">
          <h3 className="kz-h3 mb-3">How settlement works</h3>
          <ol className="list-decimal pl-5 space-y-1 kz-muted">
            <li>Poster approves USDC and calls <code>fund(gigId, amount, deadline)</code> on KazoraEscrow.</li>
            <li>The server reads the receipt from the public RPC and checks the USDC Transfer from poster to escrow.</li>
            <li>After proof is approved, poster calls <code>release(gigId, solver)</code>; the server verifies the escrow → solver Transfer.</li>
            <li>If nobody delivers, the poster can <code>refund(gigId)</code> after the deadline. No admin keys exist.</li>
          </ol>
          <p className="mt-4"><Link href="/privacy" className="kz-link">Privacy policy</Link></p>
        </div>
      </section>
    </>
  );
}
