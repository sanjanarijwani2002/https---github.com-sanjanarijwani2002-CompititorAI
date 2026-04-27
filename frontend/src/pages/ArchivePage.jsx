import React, { useEffect, useState } from "react";
import { listDigests } from "../lib/api";
import Badge from "../components/Badge";
import { toast } from "sonner";

export default function ArchivePage() {
    const [digests, setDigests] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        (async () => {
            try {
                const d = await listDigests(60);
                setDigests(d);
            } catch {
                toast.error("Failed to load archive");
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    return (
        <div className="space-y-10">
            <header className="border-b-2 border-black pb-6 animate-slide-up">
                <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-muted">Section Three</div>
                <h2 className="font-heading font-black text-4xl sm:text-5xl mt-1 leading-none">The Archive.</h2>
                <p className="mt-2 text-ink-muted max-w-lg">Every morning brief ever delivered. Chronological. Unedited.</p>
            </header>

            {loading ? (
                <div className="font-mono text-sm text-ink-muted">Loading archive…</div>
            ) : digests.length === 0 ? (
                <div className="border border-black/20 bg-white p-12 text-center">
                    <h3 className="font-heading italic text-2xl">No past editions yet.</h3>
                    <p className="text-ink-muted text-sm mt-2">Each completed run will appear here tomorrow morning.</p>
                </div>
            ) : (
                <ol className="space-y-0 stagger" data-testid="archive-list">
                    {digests.map((d) => (
                        <li key={d.id} className="grid grid-cols-[120px_1fr_100px] gap-6 items-start py-6 border-b border-black/15" data-testid={`archive-item-${d.date}`}>
                            <div>
                                <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-muted">
                                    {new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                </div>
                                <div className="font-heading font-black text-3xl leading-none">
                                    {new Date(d.date).toLocaleDateString("en-US", { day: "2-digit" })}
                                </div>
                                <div className="font-mono text-[11px] text-ink-muted mt-0.5">
                                    {new Date(d.date).toLocaleDateString("en-US", { year: "numeric" })}
                                </div>
                            </div>
                            <div>
                                <h3 className="font-heading font-bold text-2xl leading-tight">{d.headline}</h3>
                                <div className="mt-2 flex flex-wrap gap-3 items-center">
                                    <Badge kind={d.status === "completed" ? "LIVE" : "UPDATED"}>{d.status}</Badge>
                                    <span className="font-mono text-xs text-ink-muted">{d.entries?.length || 0} competitors</span>
                                    <span className="font-mono text-xs text-ink-muted">· {d.total_changes} changes</span>
                                </div>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {d.entries?.slice(0, 6).map((e) => (
                                        <span key={e.competitor_id} className="font-mono text-[11px] px-2 py-0.5 border border-black/20">
                                            {e.competitor_name} <span className="text-ink-muted">·</span> {e.changes.length}
                                        </span>
                                    ))}
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="font-heading text-5xl font-black leading-none">{d.total_changes}</div>
                                <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted mt-1">moves</div>
                            </div>
                        </li>
                    ))}
                </ol>
            )}
        </div>
    );
}
