import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getCompetitor, getSnapshots } from "../lib/api";
import Badge from "../components/Badge";
import { ArrowLeft, ExternalLink, Globe, FileText, Newspaper } from "lucide-react";
import { toast } from "sonner";

const PAGE_ICON = { homepage: Globe, pricing: FileText, blog: Newspaper };

export default function CompetitorDetailPage() {
    const { id } = useParams();
    const [competitor, setCompetitor] = useState(null);
    const [snapshots, setSnapshots] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        (async () => {
            try {
                setLoading(true);
                const [c, s] = await Promise.all([getCompetitor(id), getSnapshots(id)]);
                setCompetitor(c);
                setSnapshots(s);
            } catch {
                toast.error("Could not load competitor");
            } finally {
                setLoading(false);
            }
        })();
    }, [id]);

    if (loading) return <div className="font-mono text-sm text-ink-muted">Loading…</div>;
    if (!competitor) return <div>Not found.</div>;

    return (
        <div className="space-y-10">
            <div>
                <Link to="/competitors" className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.2em] text-ink-muted hover:text-ink" data-testid="back-to-competitors">
                    <ArrowLeft className="w-3 h-3" /> Watch List
                </Link>
            </div>

            <div className="grid md:grid-cols-[1fr_2fr] gap-10">
                {/* Left: Profile */}
                <aside className="space-y-6 md:border-r md:border-black/20 md:pr-10">
                    <div className="flex items-start gap-4">
                        <div className="w-16 h-16 shrink-0 bg-paper border border-black/20 flex items-center justify-center overflow-hidden">
                            {competitor.logo_url ? (
                                <img src={competitor.logo_url} alt="" className="w-full h-full object-contain" />
                            ) : (
                                <span className="font-heading font-black text-2xl">{competitor.name[0]}</span>
                            )}
                        </div>
                        <div>
                            <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-muted">Profile</div>
                            <h1 className="font-heading font-black text-4xl leading-none mt-1" data-testid="competitor-detail-name">{competitor.name}</h1>
                        </div>
                    </div>
                    {competitor.tagline && (
                        <p className="font-heading italic text-lg text-ink-muted border-l-2 border-black/40 pl-4">
                            {competitor.tagline}
                        </p>
                    )}

                    <div className="space-y-3">
                        <SectionLabel>URLs</SectionLabel>
                        <UrlLine label="Homepage" url={competitor.website} />
                        {competitor.pricing_url && <UrlLine label="Pricing" url={competitor.pricing_url} />}
                        {competitor.blog_url && <UrlLine label="Blog" url={competitor.blog_url} />}
                    </div>

                    <div className="space-y-2">
                        <SectionLabel>Social</SectionLabel>
                        <div className="font-mono text-sm space-y-1">
                            {competitor.linkedin_handle && <div>LinkedIn · in/{competitor.linkedin_handle}</div>}
                            {competitor.twitter_handle && <div>Twitter · x/{competitor.twitter_handle}</div>}
                            {competitor.instagram_handle && <div>Instagram · ig/{competitor.instagram_handle}</div>}
                            {!competitor.linkedin_handle && !competitor.twitter_handle && !competitor.instagram_handle && (
                                <div className="text-ink-muted">No social handles tracked.</div>
                            )}
                        </div>
                        <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted mt-3">
                            <Badge kind="DEMO" className="mr-2" /> Social posts are demo data for preview
                        </p>
                    </div>
                </aside>

                {/* Right: Timeline */}
                <div>
                    <div className="flex items-end justify-between border-b-2 border-black pb-3 mb-6">
                        <h2 className="font-heading font-bold text-3xl">Scrape Timeline</h2>
                        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-muted">{snapshots.length} snapshots</span>
                    </div>

                    {snapshots.length === 0 ? (
                        <p className="text-ink-muted font-heading italic">No snapshots yet. The next scheduled run will populate this timeline.</p>
                    ) : (
                        <ol className="relative border-l border-black/25 pl-8 space-y-8" data-testid="snapshot-timeline">
                            {snapshots.map((s) => (
                                <li key={s.id} className="relative">
                                    <span className="absolute -left-[41px] top-1.5 timeline-dot rounded-full" />
                                    <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-ink-muted">{s.date}</div>
                                    <h3 className="font-heading font-bold text-xl mt-0.5">Snapshot</h3>

                                    <div className="mt-3 grid sm:grid-cols-2 gap-3">
                                        {s.pages.map((p, i) => {
                                            const Icon = PAGE_ICON[p.page_type] || Globe;
                                            return (
                                                <div key={i} className="border border-black/15 bg-white p-4">
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <Icon className="w-3.5 h-3.5" />
                                                        <span className="font-mono text-[11px] uppercase tracking-[0.2em]">{p.page_type}</span>
                                                        {p.status === "failed" && <Badge kind="DROPPED">FAIL</Badge>}
                                                    </div>
                                                    <p className="text-sm line-clamp-2">{p.title || "Untitled"}</p>
                                                    <div className="mt-2 flex justify-between items-center text-[11px] font-mono text-ink-muted">
                                                        <span>{p.word_count.toLocaleString()} words</span>
                                                        <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-ink">
                                                            visit <ExternalLink className="w-3 h-3" />
                                                        </a>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {s.social_posts?.length > 0 && (
                                        <div className="mt-3 space-y-2">
                                            {s.social_posts.map((p, i) => (
                                                <div key={i} className="border-l-2 border-[#E9C46A] pl-3 py-1">
                                                    <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted">
                                                        <span>{p.platform}</span>
                                                        <Badge kind="DEMO">DEMO</Badge>
                                                    </div>
                                                    <p className="text-sm mt-1">{p.content}</p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ol>
                    )}
                </div>
            </div>
        </div>
    );
}

function SectionLabel({ children }) {
    return <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-muted">{children}</div>;
}

function UrlLine({ label, url }) {
    return (
        <a href={url} target="_blank" rel="noreferrer" className="group flex items-center justify-between gap-2 border-b border-black/10 pb-2">
            <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-muted">{label}</div>
                <div className="font-mono text-sm truncate group-hover:text-[#E63946]">{url.replace(/^https?:\/\//, "")}</div>
            </div>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>
    );
}
