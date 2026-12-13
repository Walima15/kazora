"use client";

import { useEffect, useState } from "react";
import { useWalletContext } from "./Providers";

type User = { streakDays: number; completedGigs: number; badges: string[]; reputation: number; earnedUsdc?: number };

export function StreakBanner() {
  const { state, ensureUser } = useWalletContext();
  const [user, setUser] = useState<User | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!state.user) return;
    fetch(`/api/streak?uid=${state.user.uid}`).then((r) => r.json()).then((d) => setUser(d.user));
  }, [state.user]);

  async function checkIn() {
    const u = await ensureUser("solver");
    const res = await fetch("/api/streak", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(u) });
    const data = await res.json();
    setUser(data.user);
    setMsg(`Day ${data.user.streakDays} locked in. Keep it going tomorrow.`);
  }

  return (
    <section className="kz-container -mt-8 mb-10 relative z-10">
      <div className="kz-card kz-streak">
        <div className="kz-streak-ring"><span>{user?.streakDays ?? 0}</span><small>days</small></div>
        <div className="flex-1 min-w-0">
          <p className="kz-eyebrow">Daily check-in</p>
          <p className="text-lg font-semibold mt-1">{user ? `${user.streakDays}-day streak · reputation ${user.reputation}` : "Start a streak to climb the solver ladder"}</p>
          <p className="kz-muted text-sm mt-1">{user ? `${user.completedGigs} settled gigs · ${(user.earnedUsdc ?? 0).toFixed(2)} USDC earned · ${user.badges.slice(-1)[0] || "Newcomer"}` : "Streaks boost reputation, which posters see before they pick a solver."}</p>
          {msg ? <p className="text-sm font-semibold mt-2 text-[var(--forest)]">{msg}</p> : null}
        </div>
        <button className="kz-btn kz-btn-dark" onClick={checkIn}>Check in</button>
      </div>
    </section>
  );
}
