import React, { useEffect, useState } from "react";
import { getSettings, patchSettings, getSchedulerStatus } from "../lib/api";
import Badge from "../components/Badge";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Button } from "../components/ui/button";
import { Mail, MessageCircle, Clock, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

export default function SettingsPage() {
    const [settings, setSettings] = useState(null);
    const [scheduler, setScheduler] = useState(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        (async () => {
            try {
                const [s, sc] = await Promise.all([getSettings(), getSchedulerStatus()]);
                setSettings(s);
                setScheduler(sc);
            } catch {
                toast.error("Failed to load settings");
            }
        })();
    }, []);

    const save = async () => {
        setSaving(true);
        try {
            await patchSettings(settings);
            toast.success("Settings saved");
        } catch {
            toast.error("Could not save");
        } finally {
            setSaving(false);
        }
    };

    if (!settings) return <div className="font-mono text-sm text-ink-muted">Loading…</div>;

    return (
        <div className="space-y-10 max-w-4xl">
            <header className="border-b-2 border-black pb-6 animate-slide-up">
                <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-muted">Section Four</div>
                <h2 className="font-heading font-black text-4xl sm:text-5xl mt-1 leading-none">The Control Room.</h2>
                <p className="mt-2 text-ink-muted max-w-lg">Delivery preferences & scheduler status.</p>
            </header>

            {/* Scheduler */}
            <section className="border border-black/25 bg-white p-6 md:p-8 hard-hover" data-testid="scheduler-card">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                        <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-muted">Scheduler</div>
                        <h3 className="font-heading font-bold text-2xl mt-1 flex items-center gap-3">
                            <Clock className="w-5 h-5" /> Daily auto-run
                            <Badge kind={scheduler?.active ? "LIVE" : "OFFLINE"}>{scheduler?.active ? "ACTIVE" : "OFFLINE"}</Badge>
                        </h3>
                        <p className="font-mono text-sm text-ink-muted mt-2">
                            Cron: <span className="text-ink">{scheduler?.cron || "0 9 * * *"}</span> · Timezone: <span className="text-ink">{scheduler?.timezone || "UTC"}</span>
                        </p>
                        {scheduler?.next_run && (
                            <p className="font-mono text-sm mt-1">
                                Next fire: <span className="text-ink">{new Date(scheduler.next_run).toLocaleString()}</span>
                            </p>
                        )}
                    </div>
                    <div className="text-right">
                        <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-muted">Last run</div>
                        <div className="font-heading text-lg">
                            {settings.last_run ? new Date(settings.last_run).toLocaleString() : "Never"}
                        </div>
                    </div>
                </div>
            </section>

            {/* Delivery */}
            <section className="border border-black/25 bg-white p-6 md:p-8" data-testid="delivery-card">
                <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-muted">Delivery</div>
                <h3 className="font-heading font-bold text-2xl mt-1">Where should the brief land?</h3>

                <div className="mt-6 grid md:grid-cols-2 gap-6">
                    <div>
                        <Label className="font-mono text-[11px] uppercase tracking-[0.2em] flex items-center gap-2">
                            <Mail className="w-3.5 h-3.5" /> Email
                        </Label>
                        <Input
                            type="email"
                            value={settings.email || ""}
                            onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                            placeholder="you@company.com"
                            className="rounded-none border-black/30 focus-visible:ring-0 focus-visible:border-black font-mono text-sm mt-1.5"
                            data-testid="settings-email-input"
                        />
                        <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted mt-2">
                            <Badge kind="DEMO" className="mr-2" /> Stored only — email dispatch disabled in preview
                        </p>
                    </div>
                    <div>
                        <Label className="font-mono text-[11px] uppercase tracking-[0.2em] flex items-center gap-2">
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Number
                        </Label>
                        <Input
                            value={settings.whatsapp || ""}
                            onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                            placeholder="+1 555 000 0000"
                            className="rounded-none border-black/30 focus-visible:ring-0 focus-visible:border-black font-mono text-sm mt-1.5"
                            data-testid="settings-whatsapp-input"
                        />
                        <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted mt-2">
                            <Badge kind="DEMO" className="mr-2" /> Stored only — WhatsApp dispatch disabled in preview
                        </p>
                    </div>
                </div>

                <div className="mt-6 flex gap-3">
                    <Button
                        onClick={save}
                        disabled={saving}
                        className="rounded-none bg-black text-white hover:bg-black/80 font-mono uppercase tracking-[0.18em] h-11 px-6"
                        data-testid="save-settings-button"
                    >
                        {saving ? "Saving…" : "Save Preferences"}
                    </Button>
                </div>
            </section>

            {/* Honest disclosure */}
            <section className="border-l-4 border-[#E9C46A] bg-[#FFF9E6] p-5 flex gap-3">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="font-mono text-xs leading-relaxed">
                    <strong className="uppercase tracking-[0.2em]">Demo notice.</strong> Social-media posts
                    and delivery channels (Email/WhatsApp) are simulated in this preview to showcase the end-to-end flow.
                    Website scraping is fully real. Plug in Twilio / Resend / LinkedIn-Twitter-Instagram APIs to activate live delivery.
                </div>
            </section>
        </div>
    );
}
