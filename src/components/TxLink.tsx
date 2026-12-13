import { getChain, txUrl } from "@/lib/chains";

export function TxLink({ hash, chain, mode }: { hash?: string; chain?: string; mode?: "demo" | "onchain" }) {
  if (!hash) return null;
  const short = `${hash.slice(0, 10)}…${hash.slice(-6)}`;
  if (mode === "onchain") {
    return <a className="kz-mono kz-link" href={txUrl(getChain(chain), hash)} target="_blank" rel="noreferrer">{short} ↗</a>;
  }
  return <span className="kz-mono" title="Simulated in Judge Demo Mode">{short} <span className="kz-tag">demo</span></span>;
}
