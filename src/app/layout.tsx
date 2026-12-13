import type { Metadata } from "next";
import { Suspense } from "react";
import { Sora, Manrope, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import { TopBar } from "@/components/AppHeader";
import { WalletProvider } from "@/components/Providers";

const sora = Sora({ variable: "--font-display", subsets: ["latin"] });
const manrope = Manrope({ variable: "--font-body", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-code", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Kazora — Local work, settled in USDC",
  description: "A micro-gig and local services marketplace with USDC escrow on Arbitrum and Base.",
  icons: { icon: "/kazora-logo.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${sora.variable} ${manrope.variable} ${mono.variable} antialiased`}>
        <WalletProvider>
          <Suspense fallback={null}><TopBar /></Suspense>
          <main className="kz-main">{children}</main>
          <footer className="kz-footer"><div className="kz-container flex flex-wrap justify-between gap-3"><span>© 2026 Kazora · USDC escrow for local work</span><span><a href="/privacy">Privacy</a> · <a href="/readiness">Network status</a></span></div></footer>
          <Suspense fallback={null}><BottomNav /></Suspense>
        </WalletProvider>
      </body>
    </html>
  );
}
