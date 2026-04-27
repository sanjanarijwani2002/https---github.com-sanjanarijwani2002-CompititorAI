import React, { useEffect, useState } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import Layout from "@/components/Layout";
import DigestPage from "@/pages/DigestPage";
import CompetitorsPage from "@/pages/CompetitorsPage";
import CompetitorDetailPage from "@/pages/CompetitorDetailPage";
import ArchivePage from "@/pages/ArchivePage";
import SettingsPage from "@/pages/SettingsPage";
import { getSchedulerStatus } from "@/lib/api";

function App() {
    const [scheduler, setScheduler] = useState(null);

    useEffect(() => {
        getSchedulerStatus().then(setScheduler).catch(() => setScheduler({ active: false }));
    }, []);

    return (
        <BrowserRouter>
            <Layout schedulerStatus={scheduler}>
                <Routes>
                    <Route path="/" element={<DigestPage />} />
                    <Route path="/competitors" element={<CompetitorsPage />} />
                    <Route path="/competitors/:id" element={<CompetitorDetailPage />} />
                    <Route path="/archive" element={<ArchivePage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                </Routes>
            </Layout>
            <Toaster
                position="bottom-right"
                toastOptions={{
                    style: {
                        fontFamily: '"IBM Plex Mono", monospace',
                        fontSize: "12px",
                        textTransform: "uppercase",
                        letterSpacing: "0.15em",
                        border: "1px solid #111",
                        borderRadius: "0",
                        background: "#fff",
                        color: "#111",
                    },
                }}
            />
        </BrowserRouter>
    );
}

export default App;
