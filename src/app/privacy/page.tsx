import type { Metadata } from "next";
import { PageHeader } from "@/components/AppHeader";

export const metadata: Metadata = { title: "Privacy Policy · Kazora" };

const SECTIONS: { h: string; p: string[] }[] = [
  { h: "What we store", p: ["Your public wallet address (or a demo identity), a display name, the gigs you post or claim, proof links and notes you submit, check-in streaks, badges and reputation.", "Transaction hashes for escrow funding and payouts, so anyone can verify settlement on a public block explorer."] },
  { h: "What we never store", p: ["Private keys, seed phrases, passwords, card numbers or bank details. Kazora never takes custody of your funds; USDC sits in the KazoraEscrow smart contract until the poster releases or refunds it."] },
  { h: "Where data lives", p: ["Marketplace data is stored in Netlify Blobs (store kazora-data) for the hosted app. Blockchain data is public by design and is read from public Arbitrum Sepolia and Base Sepolia RPC endpoints."] },
  { h: "Tracking", p: ["No advertising trackers, no analytics cookies and no selling of data. A small local-storage entry remembers which wallet or demo identity you chose."] },
  { h: "Your choices", p: ["You can disconnect at any time from the wallet menu. To delete your marketplace profile and gigs, email alfredwalima@gmail.com from any address and include your wallet address. On-chain transactions cannot be deleted by anyone."] },
];

export default function PrivacyPage() {
  return (
    <>
      <PageHeader eyebrow="Legal" title="Privacy policy" subtitle="Last updated 13 December 2026. Plain language, no surprises." />
      <section className="kz-container pb-20">
        <div className="kz-card p-8 max-w-3xl space-y-7">
          {SECTIONS.map((s) => (
            <div key={s.h}>
              <h2 className="kz-h3">{s.h}</h2>
              {s.p.map((t) => <p key={t} className="kz-muted mt-2 leading-relaxed">{t}</p>)}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
