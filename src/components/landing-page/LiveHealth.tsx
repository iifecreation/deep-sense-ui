"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Activity, RefreshCw } from "lucide-react";

interface Readiness {
  status: string;
  version: string;
  dependencies: Record<string, { status: string; detail?: string | null }>;
}

type State = { kind: "loading" } | { kind: "ok"; data: Readiness; at: Date } | { kind: "down"; at: Date };

const humanize = (v: string) => v.replace(/_/g, " ");

/** Live readiness of the API, read from /api/v1/health/ready (no figures are made up here). */
export function LiveHealth() {
  const [state, setState] = useState<State>({ kind: "loading" });

  const check = useCallback(async () => {
    try {
      const response = await fetch("/api/v1/health/ready", { cache: "no-store" });
      setState({ kind: "ok", data: (await response.json()) as Readiness, at: new Date() });
    } catch {
      setState({ kind: "down", at: new Date() });
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/health/ready", { cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json()) as Readiness;
        if (active) setState({ kind: "ok", data, at: new Date() });
      })
      .catch(() => active && setState({ kind: "down", at: new Date() }));
    return () => {
      active = false;
    };
  }, []);

  const healthy = state.kind === "ok" && state.data.status === "ok";
  const label =
    state.kind === "loading" ? "Checking…" : state.kind === "down" ? "Unreachable" : healthy ? "Operational" : "Degraded";

  return (
    <div className="bg-white border border-zinc-200 rounded-[32px] p-8 md:p-12 shadow-xl space-y-8" data-testid="live-health">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-zinc-100 pb-8">
        <div>
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block font-mono">Live API readiness</span>
          <h3 className="text-2xl font-black italic uppercase tracking-tight text-neutral-900 mt-1">{label}</h3>
          {state.kind !== "loading" && (
            <p className="text-xs text-zinc-500 mt-1">Checked {state.at.toLocaleTimeString()}</p>
          )}
        </div>
        <button
          type="button"
          onClick={check}
          className="flex items-center gap-2 bg-zinc-50 border border-zinc-200 px-5 py-2.5 rounded-full text-xs font-bold text-neutral-900"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Check again
        </button>
      </div>

      {state.kind === "ok" && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {Object.entries(state.data.dependencies).map(([name, dep]) => (
            <div key={name} className="bg-zinc-50 border border-zinc-200 rounded-2xl p-6 space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-tight text-neutral-900 block">{humanize(name)}</span>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider font-mono flex items-center gap-1 ${
                  dep.status === "ok" ? "text-emerald-600" : "text-amber-600"
                }`}
              >
                <Activity className="w-3 h-3" /> {dep.status}
              </span>
            </div>
          ))}
          <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-6 space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-tight text-neutral-900 block">API version</span>
            <span className="text-[10px] font-bold font-mono text-zinc-600">{state.data.version}</span>
          </div>
        </div>
      )}
      <p className="text-xs text-zinc-500">
        This is the API&apos;s own readiness check. Availability commitments are part of your agreement; see the{" "}
        <Link href="/legal/sla" className="underline">
          SLA page
        </Link>
        .
      </p>
    </div>
  );
}
