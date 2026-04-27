import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getLatestDigest, runNow, getSchedulerStatus, listCompetitors } from "../lib/api";
import Badge from "../components/Badge";
import { Button } from "../components/ui/button";
import { ArrowRight, Globe, Zap, Clock, RefreshCw, ExternalLink, Sparkles } from "lucide-react";
import { toast } from "sonner";

function formatDateLong(iso) {
    if (!iso) return "—";
    try {
        return new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
    } catch {
        return iso;
    }
}

function Kicker({ children, testid }) {
    return (
        <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-muted" data-testid={testid}>
            {children}
        </div>
    );
}

function ChangeBlock({ change }) {
    return (
        <div className="border-t border-black/15 pt-5 mt-5 first:border-t-0 first:pt-0 first:mt-0">
            <div className="flex items-center gap-2 mb-3 flex-wrap">
                <Badge kind={change.change_type} data-testid={`change-badge-${change.change_type.toLowerCase()}`} />
                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink">{change.source_label}</span>
                {change.source_url && (
                    <a
                        href={change.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-auto text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted hover:text-ink inline-flex items-center gap-1 link-underline"
                        data-testid="change-source-link"
                    >
                        Source <ExternalLink className="w-3 h-3" />
                    </a>
                )}
            </div>

            {/* Bullets */}
            <ul className="space-y-1.5">
                {change.summary?.map((s, i) => (
                    <li key={i} className="text-[15px] leading-snug flex gap-3">
                        <span className="text-ink-muted font-mono text-xs mt-1">0{i + 1}</span>
                        <span>{s}</span>
                    </li>
                ))}
            </ul>

            {/* Why it matters */}
            {change.why_it_matters && (
                <div
                    className="mt-4 p-4 bg-[#FFF9E6] border-l-4 border-[#E9C46A]"
                    data-testid="why-it-matters"
                >
                    <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-muted mb-1 flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3" /> Why it matters
                    </div>
                    <p className="font-heading italic text-[16px] leading-snug">{change.why_it_matters}</p>
                </div>
            )}
        </div>
    );
}

function CompetitorBlock({ entry }) {
    return (
        <article className="border border-black/20 bg-white p-6 md:p-7 hard-hover" data-testid={`digest-entry-${entry.competitor_id}`}>
            <header className="flex items-start gap-4 pb-4 border-b border-black/15">
                <div className="w-12 h-12 shrink-0 bg-paper border border-black/20 flex items-center justify-center overflow-hidden">
                    {entry.logo_url ? (
                        <img src={entry.logo_url} alt={entry.competitor_name} className="w-full h-full object-contain" />
                    ) : (
                        <span className="font-heading font-black text-lg">{entry.competitor_name?.[0] || "?"}</span>
                    )}
                </div>
                <div className="min-w-0 flex-1">
                    <h3 className="font-heading font-bold text-2xl leading-tight">{entry.competitor_name}</h3>
                    <a
                        href={entry.website}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-mono text-ink-muted truncate block"
                    >
                        {entry.website}
                    </a>
                </div>
                <div className="text-right">
                    <Kicker>Changes</Kicker>
                    <div className="font-heading text-3xl font-bold leading-none mt-0.5">
                        {entry.changes?.length || 0}
                    </div>
                </div>
            </header>

            <div className="pt-5">
                {entry.has_changes ? (
                    entry.changes.map((c, i) => <ChangeBlock key={i} change={c} />)
                ) : (
                    <div className="py-8 text-center">
                        <Kicker>Nothing to report</Kicker>
                        <p className="mt-2 font-heading italic text-ink-muted">All quiet on this front today.</p>
                    </div>
                )}
            </div>
        </article>
    );
}

export default function DigestPage() {
    const [digest, setDigest] = useState(null);
    const [loading, setLoading] = useState(true);
    const [running, setRunning] = useState(false);
    const [scheduler, setScheduler] = useState(null);
    const [competitors, setCompetitors] = useState([]);

    const load = async () => {
        try {
            setLoading(true);
            const [d, s, c] = await Promise.all([getLatestDigest(), getSchedulerStatus(), listCompetitors()]);
            setDigest(d);
            setScheduler(s);
            setCompetitors(c);
        } catch (e) {
            console.error(e);
            toast.error("Could not load digest");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const handleRunNow = async () => {
        setRunning(true);
        toast.info("Scraping competitors and briefing the AI...", { duration: 3000 });
        try {
            const d = await runNow();
            setDigest(d);
            toast.success(`Brief updated — ${d.total_changes} change${d.total_changes === 1 ? "" : "s"} detected`);
        } catch (e) {
            toast.error("Run failed. Check backend logs.");
        } finally {
            setRunning(false);
        }
    };

    const dateLabel = digest?.date
        ? new Date(digest.date).toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
          })
        : "—";

    return (
        <div className="space-y-10">
            {/* Front-page headline */}
            <section className="border-t-4 border-b-2 border-black py-8 animate-slide-up" data-testid="digest-hero">
                <div className="flex items-center gap-3 flex-wrap">
                    <Kicker testid="digest-date">{dateLabel}</Kicker>
                    <span className="text-ink-muted">·</span>
                    <Kicker>Morning Brief</Kicker>
                    <span className="text-ink-muted">·</span>
                    <Kicker>Issue {digest?.date?.replaceAll("-", "") || "—"}</Kicker>
                </div>
                <h2 className="mt-4 font-heading font-black text-4xl sm:text-5xl lg:text-6xl leading-[1.05] tracking-tight max-w-5xl" data-testid="digest-headline">
                    {loading ? <span className="cursor-blink">Briefing the desk</span> : (digest?.headline || "No digest yet — run the first scrape to begin.")}
                </h2>
                <div className="mt-6 flex flex-wrap items-center gap-6 text-[13px] font-mono">
                    <div className="flex items-center gap-2">
                        <Globe className="w-4 h-4" />
                        <span className="uppercase tracking-[0.15em]">{competitors.length} competitors tracked</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4" />
                        <span className="uppercase tracking-[0.15em]">{digest?.total_changes ?? 0} changes today</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        <span className="uppercase tracking-[0.15em]">Next auto-run {scheduler?.next_run ? formatDateLong(scheduler.next_run) : "09:00 UTC"}</span>
                    </div>
                    <div className="ml-auto">
                        <Button
                            onClick={handleRunNow}
                            disabled={running}
                            className="rounded-none bg-black text-white hover:bg-black/80 font-mono uppercase tracking-[0.18em] h-10 px-5"
                            data-testid="run-now-button"
                        >
                            <RefreshCw className={`w-4 h-4 mr-2 ${running ? "animate-spin" : ""}`} />
                            {running ? "Running…" : "Run Now"}
                        </Button>
                    </div>
                </div>
            </section>

            {/* Ticker */}
            {digest?.entries?.length > 0 && (
                <section className="border-y border-black/30 overflow-hidden bg-white" data-testid="digest-ticker">
                    <div className="ticker-track py-2">
                        {[...digest.entries, ...digest.entries].map((e, i) => (
                            <span key={i} className="font-mono text-[12px] uppercase tracking-[0.22em] px-8 whitespace-nowrap">
                                <span className="text-[#E63946] mr-2">●</span>
                                {e.competitor_name}
                                <span className="mx-3 text-ink-muted">//</span>
                                {e.changes.length} {e.changes.length === 1 ? "move" : "moves"} detected
                                <span className="mx-3 text-ink-muted">//</span>
                                {e.changes[0]?.source_label || "no activity"}
                            </span>
                        ))}
                    </div>
                </section>
            )}

            {/* Digest entries */}
            {loading ? (
                <div className="grid md:grid-cols-2 gap-6">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="border border-black/20 bg-white h-64 animate-pulse" />
                    ))}
                </div>
            ) : !digest || !digest.entries?.length ? (
                <EmptyDigest />
            ) : (
                <section className="grid md:grid-cols-2 gap-6 stagger" data-testid="digest-grid">
                    {digest.entries.map((e) => (
                        <CompetitorBlock key={e.competitor_id} entry={e} />
                    ))}
                </section>
            )}

            {/* CTA footer */}
            <section className="border-t-2 border-black pt-8 flex flex-col md:flex-row gap-6 items-start md:items-center">
                <div>
                    <Kicker>Modular by design</Kicker>
                    <h3 className="font-heading font-bold text-2xl mt-1">Add or remove competitors — the digest adapts.</h3>
                </div>
                <Link
                    to="/competitors"
                    className="ml-auto inline-flex items-center gap-2 font-mono uppercase tracking-[0.18em] text-sm border border-black px-5 h-11 hover:bg-black hover:text-white transition-colors"
                    data-testid="manage-competitors-cta"
                >
                    Manage Competitors <ArrowRight className="w-4 h-4" />
                </Link>
            </section>
        </div>
    );
}

function EmptyDigest() {
    return (
        <div className="border border-black/20 bg-white p-12 text-center" data-testid="digest-empty">
            <Kicker>Desk is quiet</Kicker>
            <h3 className="font-heading font-bold text-3xl mt-2">No digest yet.</h3>
            <p className="mt-2 text-ink-muted max-w-md mx-auto">
                Add a competitor or hit <span className="font-mono">Run Now</span> to generate this morning's brief.
            </p>
        </div>
    );
}
