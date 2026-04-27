import React from "react";
import { NavLink, Link } from "react-router-dom";
import { Activity } from "lucide-react";

const NAV = [
    { to: "/", label: "Digest", testid: "nav-digest" },
    { to: "/competitors", label: "Competitors", testid: "nav-competitors" },
    { to: "/archive", label: "Archive", testid: "nav-archive" },
    { to: "/settings", label: "Settings", testid: "nav-settings" },
];

export default function Layout({ children, schedulerStatus }) {
    const today = new Date().toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
    });
    const volume = `VOL. ${new Date().getFullYear()} · NO. ${Math.ceil(
        (new Date() - new Date(new Date().getFullYear(), 0, 1)) / (1000 * 60 * 60 * 24)
    )}`;

    return (
        <div className="min-h-screen bg-paper text-ink paper-grain">
            {/* Masthead */}
            <header className="border-b-2 border-black bg-paper" data-testid="app-masthead">
                <div className="max-w-[1400px] mx-auto px-6 md:px-10 pt-6 pb-3">
                    <div className="flex items-center justify-between gap-4 text-[11px] font-mono uppercase tracking-[0.2em]">
                        <span data-testid="masthead-volume">{volume}</span>
                        <span className="hidden md:block" data-testid="masthead-date">{today}</span>
                        <span className="flex items-center gap-2" data-testid="masthead-status">
                            <span className={`inline-block w-2 h-2 rounded-full ${schedulerStatus?.active ? "bg-[#2A9D8F]" : "bg-[#E63946]"} animate-pulse`} />
                            {schedulerStatus?.active ? "LIVE · 09:00 UTC DAILY" : "OFFLINE"}
                        </span>
                    </div>

                    <Link to="/" className="block mt-3" data-testid="masthead-title-link">
                        <h1 className="font-heading font-black tracking-tight leading-none text-5xl sm:text-6xl lg:text-7xl">
                            The Pulse Desk
                            <span className="text-[#E63946]">.</span>
                        </h1>
                    </Link>
                    <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.3em] text-ink-muted">
                        — a morning intelligence brief on your competition —
                    </p>
                </div>

                {/* Nav */}
                <nav className="border-t border-black/20 bg-paper">
                    <div className="max-w-[1400px] mx-auto px-6 md:px-10">
                        <ul className="flex items-stretch gap-0 overflow-x-auto">
                            {NAV.map((n) => (
                                <li key={n.to}>
                                    <NavLink
                                        to={n.to}
                                        end={n.to === "/"}
                                        data-testid={n.testid}
                                        className={({ isActive }) =>
                                            `block px-5 py-3 text-sm font-mono uppercase tracking-[0.2em] border-b-2 ${
                                                isActive ? "border-black text-ink" : "border-transparent text-ink-muted hover:text-ink"
                                            }`
                                        }
                                    >
                                        {n.label}
                                    </NavLink>
                                </li>
                            ))}
                            <li className="ml-auto hidden md:flex items-center pr-2">
                                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted flex items-center gap-1.5">
                                    <Activity className="w-3 h-3" /> Auto-scrape engine
                                </span>
                            </li>
                        </ul>
                    </div>
                </nav>
            </header>

            {/* Body */}
            <main className="max-w-[1400px] mx-auto px-6 md:px-10 py-8 md:py-12">{children}</main>

            {/* Footer */}
            <footer className="border-t border-black/20 mt-16">
                <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-6 flex flex-col md:flex-row justify-between items-center gap-3 text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted">
                    <span>© {new Date().getFullYear()} The Pulse Desk · Built for marketing intelligence.</span>
                    <span>Powered by GPT-5.2 · Scrape → Diff → Brief</span>
                </div>
            </footer>
        </div>
    );
}
