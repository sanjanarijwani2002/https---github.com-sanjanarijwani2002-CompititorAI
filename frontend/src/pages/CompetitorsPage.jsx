import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    listCompetitors,
    createCompetitor,
    updateCompetitor,
    deleteCompetitor,
} from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogTrigger,
} from "../components/ui/dialog";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "../components/ui/alert-dialog";
import { Plus, Pencil, Trash2, ExternalLink, Globe } from "lucide-react";
import { toast } from "sonner";

const EMPTY = {
    name: "",
    website: "",
    pricing_url: "",
    blog_url: "",
    linkedin_handle: "",
    twitter_handle: "",
    instagram_handle: "",
    tagline: "",
    logo_url: "",
};

function CompetitorForm({ value, onChange, idPrefix = "form" }) {
    const bind = (k) => ({
        value: value[k] || "",
        onChange: (e) => onChange({ ...value, [k]: e.target.value }),
        className: "rounded-none border-black/30 focus-visible:ring-0 focus-visible:border-black font-mono text-sm",
        "data-testid": `${idPrefix}-input-${k}`,
    });

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
                <Label className="font-mono text-[11px] uppercase tracking-[0.2em]">Name *</Label>
                <Input {...bind("name")} placeholder="Notion" />
            </div>
            <div>
                <Label className="font-mono text-[11px] uppercase tracking-[0.2em]">Website *</Label>
                <Input {...bind("website")} placeholder="https://..." />
            </div>
            <div>
                <Label className="font-mono text-[11px] uppercase tracking-[0.2em]">Logo URL</Label>
                <Input {...bind("logo_url")} placeholder="https://logo.clearbit.com/..." />
            </div>
            <div>
                <Label className="font-mono text-[11px] uppercase tracking-[0.2em]">Pricing URL</Label>
                <Input {...bind("pricing_url")} placeholder="https://.../pricing" />
            </div>
            <div>
                <Label className="font-mono text-[11px] uppercase tracking-[0.2em]">Blog URL</Label>
                <Input {...bind("blog_url")} placeholder="https://.../blog" />
            </div>
            <div>
                <Label className="font-mono text-[11px] uppercase tracking-[0.2em]">LinkedIn Handle</Label>
                <Input {...bind("linkedin_handle")} placeholder="notionhq" />
            </div>
            <div>
                <Label className="font-mono text-[11px] uppercase tracking-[0.2em]">Twitter / X Handle</Label>
                <Input {...bind("twitter_handle")} placeholder="NotionHQ" />
            </div>
            <div>
                <Label className="font-mono text-[11px] uppercase tracking-[0.2em]">Instagram Handle</Label>
                <Input {...bind("instagram_handle")} placeholder="notionhq" />
            </div>
            <div className="md:col-span-2">
                <Label className="font-mono text-[11px] uppercase tracking-[0.2em]">Tagline</Label>
                <Input {...bind("tagline")} placeholder="Short description shown in the digest." />
            </div>
        </div>
    );
}

export default function CompetitorsPage() {
    const [list, setList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(EMPTY);

    const load = async () => {
        setLoading(true);
        try {
            const data = await listCompetitors();
            setList(data);
        } catch (e) {
            toast.error("Failed to load competitors");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const openCreate = () => {
        setEditing(null);
        setForm(EMPTY);
        setOpen(true);
    };

    const openEdit = (c) => {
        setEditing(c);
        setForm({ ...EMPTY, ...c });
        setOpen(true);
    };

    const submit = async () => {
        if (!form.name || !form.website) {
            toast.error("Name and website are required");
            return;
        }
        try {
            if (editing) {
                await updateCompetitor(editing.id, form);
                toast.success("Competitor updated");
            } else {
                await createCompetitor(form);
                toast.success("Competitor added");
            }
            setOpen(false);
            load();
        } catch (e) {
            toast.error("Save failed");
        }
    };

    const remove = async (c) => {
        try {
            await deleteCompetitor(c.id);
            toast.success(`${c.name} removed`);
            load();
        } catch (e) {
            toast.error("Delete failed");
        }
    };

    return (
        <div className="space-y-8">
            <header className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4 border-b-2 border-black pb-6 animate-slide-up">
                <div>
                    <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-muted">Section Two</div>
                    <h2 className="font-heading font-black text-4xl sm:text-5xl mt-1 leading-none">The Watch List.</h2>
                    <p className="mt-2 text-ink-muted max-w-lg">
                        Every entity below is scraped daily at 09:00 UTC. Add or remove — the pipeline adapts automatically.
                    </p>
                </div>
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogTrigger asChild>
                        <Button
                            onClick={openCreate}
                            className="rounded-none bg-black text-white hover:bg-black/80 font-mono uppercase tracking-[0.18em] h-11 px-5"
                            data-testid="add-competitor-button"
                        >
                            <Plus className="w-4 h-4 mr-2" /> Add Competitor
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="rounded-none border-2 border-black max-w-2xl bg-white" data-testid="competitor-dialog">
                        <DialogHeader>
                            <DialogTitle className="font-heading text-3xl font-bold">
                                {editing ? "Edit Competitor" : "Add Competitor"}
                            </DialogTitle>
                        </DialogHeader>
                        <CompetitorForm value={form} onChange={setForm} />
                        <DialogFooter className="gap-2">
                            <Button
                                variant="outline"
                                onClick={() => setOpen(false)}
                                className="rounded-none border-black bg-transparent hover:bg-black/5 font-mono uppercase tracking-[0.18em]"
                                data-testid="cancel-competitor-button"
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={submit}
                                className="rounded-none bg-black text-white hover:bg-black/80 font-mono uppercase tracking-[0.18em]"
                                data-testid="save-competitor-button"
                            >
                                {editing ? "Save Changes" : "Add to Watch List"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </header>

            {/* Table */}
            <div className="border border-black/25 bg-white overflow-hidden" data-testid="competitors-table">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-paper">
                            <th className="text-left font-mono text-[11px] uppercase tracking-[0.2em] py-3 px-4 border-b border-black/30 w-[30%]">Competitor</th>
                            <th className="text-left font-mono text-[11px] uppercase tracking-[0.2em] py-3 px-4 border-b border-black/30">URLs Tracked</th>
                            <th className="text-left font-mono text-[11px] uppercase tracking-[0.2em] py-3 px-4 border-b border-black/30">Social</th>
                            <th className="text-right font-mono text-[11px] uppercase tracking-[0.2em] py-3 px-4 border-b border-black/30 w-[120px]">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            [1, 2, 3].map((i) => (
                                <tr key={i}>
                                    <td colSpan={4} className="py-6 px-4 border-b border-black/10 animate-pulse">
                                        <div className="h-5 bg-paper rounded-none w-2/3" />
                                    </td>
                                </tr>
                            ))
                        ) : list.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="py-12 text-center">
                                    <Globe className="w-8 h-8 mx-auto text-ink-muted" />
                                    <p className="mt-3 font-heading italic text-xl">Your watch list is empty.</p>
                                    <p className="text-sm text-ink-muted mt-1">Add your first competitor to begin the morning brief.</p>
                                </td>
                            </tr>
                        ) : (
                            list.map((c) => (
                                <tr key={c.id} className="border-b border-black/10 hover:bg-paper/60 transition-colors" data-testid={`competitor-row-${c.id}`}>
                                    <td className="py-4 px-4 align-top">
                                        <div className="flex items-start gap-3">
                                            <div className="w-9 h-9 shrink-0 bg-paper border border-black/20 flex items-center justify-center overflow-hidden">
                                                {c.logo_url ? (
                                                    <img src={c.logo_url} alt="" className="w-full h-full object-contain" />
                                                ) : (
                                                    <span className="font-heading font-bold text-sm">{c.name[0]}</span>
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <Link
                                                    to={`/competitors/${c.id}`}
                                                    className="font-heading font-bold text-lg leading-tight link-underline"
                                                    data-testid={`competitor-link-${c.id}`}
                                                >
                                                    {c.name}
                                                </Link>
                                                {c.tagline && <p className="text-xs text-ink-muted mt-0.5 line-clamp-1">{c.tagline}</p>}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="py-4 px-4 align-top font-mono text-xs space-y-1">
                                        <UrlChip label="site" url={c.website} />
                                        {c.pricing_url && <UrlChip label="pricing" url={c.pricing_url} />}
                                        {c.blog_url && <UrlChip label="blog" url={c.blog_url} />}
                                    </td>
                                    <td className="py-4 px-4 align-top font-mono text-xs space-y-1">
                                        {c.linkedin_handle && <div>in/{c.linkedin_handle}</div>}
                                        {c.twitter_handle && <div>x/{c.twitter_handle}</div>}
                                        {c.instagram_handle && <div>ig/{c.instagram_handle}</div>}
                                        {!c.linkedin_handle && !c.twitter_handle && !c.instagram_handle && (
                                            <span className="text-ink-muted">—</span>
                                        )}
                                    </td>
                                    <td className="py-4 px-4 align-top text-right">
                                        <div className="inline-flex items-center gap-1">
                                            <button
                                                onClick={() => openEdit(c)}
                                                className="w-8 h-8 border border-black/30 hover:border-black hover:bg-black hover:text-white transition-colors flex items-center justify-center"
                                                title="Edit"
                                                data-testid={`edit-competitor-${c.id}`}
                                            >
                                                <Pencil className="w-3.5 h-3.5" />
                                            </button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <button
                                                        className="w-8 h-8 border border-black/30 hover:border-[#E63946] hover:bg-[#E63946] hover:text-white transition-colors flex items-center justify-center"
                                                        title="Delete"
                                                        data-testid={`delete-competitor-${c.id}`}
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent className="rounded-none border-2 border-black bg-white">
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle className="font-heading text-2xl">Remove {c.name}?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This will stop tracking and delete all collected snapshots. This cannot be undone.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel className="rounded-none border-black font-mono uppercase tracking-[0.18em]">Cancel</AlertDialogCancel>
                                                        <AlertDialogAction
                                                            onClick={() => remove(c)}
                                                            className="rounded-none bg-[#E63946] text-white hover:bg-[#E63946]/80 font-mono uppercase tracking-[0.18em]"
                                                            data-testid={`confirm-delete-${c.id}`}
                                                        >
                                                            Remove
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function UrlChip({ label, url }) {
    return (
        <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#E63946]"
        >
            <span className="text-ink-muted uppercase tracking-[0.15em]">{label}</span>
            <span className="truncate max-w-[240px]">{url.replace(/^https?:\/\//, "")}</span>
            <ExternalLink className="w-3 h-3" />
        </a>
    );
}
