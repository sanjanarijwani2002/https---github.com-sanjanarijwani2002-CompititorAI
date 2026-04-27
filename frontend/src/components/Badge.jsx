import React from "react";

const STYLES = {
    NEW: "bg-[#2A9D8F] text-white",
    UPDATED: "bg-black text-white",
    DROPPED: "bg-[#E63946] text-white",
    DEMO: "bg-[#E9C46A] text-black",
    LIVE: "bg-[#2A9D8F] text-white",
    OFFLINE: "bg-[#E63946] text-white",
};

export default function Badge({ kind = "NEW", children, className = "", ...rest }) {
    const base = STYLES[kind] || "bg-black text-white";
    return (
        <span
            className={`inline-flex items-center h-5 px-2 text-[10px] font-mono font-semibold uppercase tracking-[0.18em] ${base} ${className}`}
            {...rest}
        >
            {children || kind}
        </span>
    );
}
