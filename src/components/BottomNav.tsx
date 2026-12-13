"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "Market" },
  { href: "/post", label: "Post" },
  { href: "/profile", label: "Profile" },
  { href: "/readiness", label: "Network" },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="kz-bottomnav md:hidden" aria-label="Primary">
      {items.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return <Link key={item.href} href={item.href} className={active ? "active" : undefined}>{item.label}</Link>;
      })}
    </nav>
  );
}
