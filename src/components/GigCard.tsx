"use client";

import Link from "next/link";
import type { Gig } from "@/lib/types";
import { getChain } from "@/lib/chains";

export const STATUS_LABEL: Record<string, string> = {
  open: "Awaiting escrow", funded: "Escrowed · open", claimed: "In progress", submitted: "Proof submitted", completed: "Settled", cancelled: "Cancelled",
};

export function StatusPill({ status }: { status: string }) {
  return <span className={`kz-status kz-status-${status}`}>{STATUS_LABEL[status] || status}</span>;
}

export function GigCard({ gig }: { gig: Gig }) {
  const chain = getChain(gig.chain);
  return (
    <Link href={`/gigs/${gig.id}`} className="kz-card kz-gig group">
      <div className="flex items-center justify-between gap-2">
        <span className="kz-chip">{gig.category}</span>
        <StatusPill status={gig.status} />
      </div>
      <h3 className="kz-gig-title">{gig.title}</h3>
      <p className="kz-gig-desc">{gig.description}</p>
      <div className="kz-gig-foot">
        <div>
          <div className="kz-amount">{gig.rewardUsdc.toFixed(2)}<span>USDC</span></div>
          <div className="kz-meta">{chain.name} · {gig.turnaroundHours}h · {gig.location || "Remote"}</div>
        </div>
        <span className="kz-arrow" aria-hidden>→</span>
      </div>
    </Link>
  );
}
