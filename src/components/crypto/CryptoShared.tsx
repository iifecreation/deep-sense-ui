"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, ScanSearch } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { describeError } from "@/services/verification-flows.service";
import {
  BAND_STYLES,
  SEVERITY_STYLES,
  cryptoForensicsService,
  humanize,
  shortAddress,
  type CryptoReferenceRead,
  type DetectorSignal,
  type ScreeningResult,
  type TraceResult,
} from "@/services/crypto-forensics.service";

export const CARD_TITLE = "text-base font-black uppercase italic tracking-tight";

/** Form option lists from GET /crypto/reference (one shared request per page). */
export function useCryptoReference() {
  return useAsyncResource(() => cryptoForensicsService.reference(), "crypto-reference", { label: "crypto form options" });
}

export const isEvmChain = (reference: CryptoReferenceRead | null, chain: string) =>
  reference?.chains.some((c) => c.key === chain && c.family === "evm") ?? false;

/** `<SelectItem>`s for a reference list, labelled with `humanize`. */
export function OptionItems({ options }: { options: readonly string[] | undefined }) {
  return (
    <>
      {(options ?? []).map((item) => (
        <SelectItem key={item} value={item}>
          {humanize(item)}
        </SelectItem>
      ))}
    </>
  );
}

const SECTIONS = [
  { href: "/dashboard/crypto", label: "Overview" },
  { href: "/dashboard/crypto/monitoring", label: "Monitoring" },
  { href: "/dashboard/crypto/bulk", label: "Bulk screening" },
  { href: "/dashboard/crypto/investigations", label: "Investigations" },
  { href: "/dashboard/crypto/freeze-requests", label: "Freeze requests" },
  { href: "/dashboard/crypto/reports", label: "Victim reports" },
  { href: "/dashboard/crypto/labels", label: "Address labels" },
  { href: "/dashboard/crypto/typologies", label: "Scam typologies" },
];

export function CryptoHeader({ title, description }: { title: string; description: string }) {
  const pathname = usePathname();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-black uppercase italic tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground mt-1">{description}</p>
      </div>
      <nav className="flex flex-wrap gap-2" aria-label="Crypto forensics sections">
        {SECTIONS.map((section) => {
          const active = section.href === "/dashboard/crypto" ? pathname === section.href : pathname?.startsWith(section.href);
          return (
            <Link
              key={section.href}
              href={section.href}
              className={`rounded-full border px-4 py-1.5 text-xs font-bold uppercase tracking-wide ${
                active ? "bg-neutral-900 text-white border-neutral-900" : "bg-white text-neutral-600 hover:bg-neutral-50"
              }`}
            >
              {section.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function RiskBadge({ band, score }: { band: string; score?: number }) {
  return (
    <Badge className={`rounded-full border px-3 py-0.5 text-[11px] font-bold uppercase ${BAND_STYLES[band] ?? BAND_STYLES.unknown}`} data-testid="risk-badge">
      {band}
      {score !== undefined ? ` · ${score}` : ""}
    </Badge>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  return (
    <Badge className={`rounded-full border px-2 py-0 text-[10px] font-bold uppercase ${SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.low}`}>
      {severity}
    </Badge>
  );
}

export function addressHref(chain: string, address: string): string {
  return `/dashboard/crypto/address/${encodeURIComponent(chain)}/${encodeURIComponent(address)}`;
}

export function AddressLink({ chain, address, full = false }: { chain: string; address: string; full?: boolean }) {
  return (
    <Link href={addressHref(chain, address)} className="font-mono text-xs text-indigo-700 hover:underline break-all" title={address}>
      {full ? address : shortAddress(address)}
    </Link>
  );
}

export function ChainSelect({ value, onChange, id }: { value: string; onChange: (value: string) => void; id?: string }) {
  const reference = useCryptoReference();
  return (
    <Select value={value} onValueChange={onChange} disabled={!reference.data}>
      <SelectTrigger id={id} className="w-full sm:w-48" aria-label="Chain">
        <SelectValue placeholder={reference.isError ? "Chains unavailable" : "Chain"} />
      </SelectTrigger>
      <SelectContent>
        {(reference.data?.chains ?? []).map((chain) => (
          <SelectItem key={chain.key} value={chain.key}>
            {chain.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Screen an address and open its page with the result. */
export function ScreenAddressForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [chain, setChain] = useState("ethereum");
  const [address, setAddress] = useState("");
  const [purpose, setPurpose] = useState("manual");
  const [busy, setBusy] = useState(false);
  const reference = useCryptoReference();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!address.trim()) return;
    setBusy(true);
    try {
      const result = await cryptoForensicsService.screen(chain, address.trim(), purpose);
      router.push(addressHref(result.chain, result.address));
    } catch (cause) {
      toast.error(describeError(cause, "Could not screen the address"));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className={`flex flex-col gap-3 ${compact ? "" : "lg:flex-row"}`} data-testid="crypto-screen-form">
      <ChainSelect value={chain} onChange={setChain} />
      <Input
        aria-label="Wallet address"
        placeholder="Wallet address, e.g. 0x… or bc1…"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        className="font-mono text-sm flex-1"
        required
      />
      <Select value={purpose} onValueChange={setPurpose}>
        <SelectTrigger className="w-full lg:w-44" aria-label="Purpose">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <OptionItems options={reference.data?.screen_purposes} />
        </SelectContent>
      </Select>
      <Button type="submit" disabled={busy} className="rounded-full">
        {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ScanSearch className="h-4 w-4 mr-2" />}
        Screen
      </Button>
    </form>
  );
}

export function SignalList({ signals, chain }: { signals: DetectorSignal[]; chain: string }) {
  if (!signals.length) return <p className="text-sm text-muted-foreground">No behavioural scam patterns found in the transfers analysed.</p>;
  return (
    <div className="space-y-3">
      {signals.map((signal) => (
        <div key={signal.code} className="rounded-2xl border p-4 space-y-2" data-testid={`signal-${signal.code}`}>
          <div className="flex flex-wrap items-center gap-2">
            <SeverityBadge severity={signal.severity} />
            <span className="font-semibold text-sm">{signal.title}</span>
            <span className="text-xs text-muted-foreground">+{signal.score} points</span>
          </div>
          <p className="text-sm text-neutral-700">{signal.explanation}</p>
          {signal.evidence.tx_hashes && signal.evidence.tx_hashes.length > 0 && (
            <p className="text-xs text-muted-foreground break-all">
              Evidence: {signal.evidence.tx_hashes.slice(0, 5).map((hash) => shortAddress(hash)).join(", ")}
            </p>
          )}
          {typeof signal.evidence.counterparty === "string" && (
            <p className="text-xs">
              Counterparty: <AddressLink chain={chain} address={signal.evidence.counterparty} />
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

export function ScoreBreakdown({ result }: { result: ScreeningResult }) {
  if (!result.score_breakdown.length) return <p className="text-sm text-muted-foreground">Nothing added to the score.</p>;
  return (
    <ul className="divide-y text-sm" data-testid="score-breakdown">
      {result.score_breakdown.map((item, index) => (
        <li key={`${item.component}-${index}`} className="flex items-start justify-between gap-4 py-2">
          <span>{item.reason}</span>
          <span className="font-mono font-bold text-neutral-900 shrink-0">+{item.points}</span>
        </li>
      ))}
      <li className="flex justify-between py-2 font-bold">
        <span>Score (capped at 100)</span>
        <span className="font-mono">{result.risk_score}</span>
      </li>
    </ul>
  );
}

const NODE_W = 150;
const NODE_H = 46;
const COL_GAP = 70;
const ROW_GAP = 16;

function nodeColor(risk: number, root: boolean): { fill: string; stroke: string } {
  if (root) return { fill: "#111827", stroke: "#111827" };
  if (risk >= 80) return { fill: "#fee2e2", stroke: "#dc2626" };
  if (risk >= 50) return { fill: "#ffedd5", stroke: "#ea580c" };
  if (risk > 0) return { fill: "#fef9c3", stroke: "#ca8a04" };
  return { fill: "#f8fafc", stroke: "#94a3b8" };
}

/** Layered fund-flow graph: one column per hop, edges labelled with amounts. */
export function TraceGraph({ trace }: { trace: TraceResult }) {
  const columns = new Map<number, string[]>();
  // Nodes are keyed by chain and address: the same EVM address can appear on several chains.
  const keyOf = (node: { key?: string; chain?: string; address: string }) => node.key ?? `${node.chain ?? trace.chain}:${node.address}`;
  for (const node of trace.nodes) columns.set(node.hop, [...(columns.get(node.hop) ?? []), keyOf(node)]);
  const hops = [...columns.keys()].sort((a, b) => a - b);
  const position = new Map<string, { x: number; y: number }>();
  const reversed = trace.direction === "backward";
  hops.forEach((hop, column) => {
    const x = (reversed ? hops.length - 1 - column : column) * (NODE_W + COL_GAP) + 10;
    (columns.get(hop) ?? []).forEach((key, row) => position.set(key, { x, y: row * (NODE_H + ROW_GAP) + 10 }));
  });
  const width = hops.length * (NODE_W + COL_GAP) + 20;
  const height = Math.max(...[...columns.values()].map((c) => c.length), 1) * (NODE_H + ROW_GAP) + 20;
  const byKey = new Map(trace.nodes.map((n) => [keyOf(n), n]));

  return (
    <div className="overflow-auto rounded-2xl border bg-white" data-testid="trace-graph">
      <svg width={width} height={height} role="img" aria-label="Fund flow graph">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
          </marker>
        </defs>
        {trace.edges.map((edge) => {
          const a = position.get(edge.from_key ?? `${trace.chain}:${edge.from}`);
          const b = position.get(edge.to_key ?? `${trace.chain}:${edge.to}`);
          if (!a || !b) return null;
          const forward = a.x <= b.x;
          const x1 = forward ? a.x + NODE_W : a.x;
          const x2 = forward ? b.x : b.x + NODE_W;
          const y1 = a.y + NODE_H / 2;
          const y2 = b.y + NODE_H / 2;
          return (
            <g key={`${edge.from_key}-${edge.to_key}-${edge.asset}-${edge.kind}`}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={edge.kind === "bridge" ? "#7c3aed" : "#94a3b8"}
                strokeDasharray={edge.kind === "bridge" ? "6 4" : undefined}
                strokeWidth={1.5}
                markerEnd="url(#arrow)"
              />
              <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 4} fontSize="10" textAnchor="middle" fill="#334155">
                {edge.kind === "bridge" ? `bridge → ${humanize(edge.to_chain)}: ` : ""}
                {Number(edge.amount).toLocaleString(undefined, { maximumFractionDigits: 4 })} {edge.asset}
              </text>
            </g>
          );
        })}
        {[...position.entries()].map(([key, { x, y }]) => {
          const node = byKey.get(key);
          if (!node) return null;
          const address = node.address;
          const nodeChain = node.chain ?? trace.chain;
          const colors = nodeColor(node.risk, node.root);
          const label = node.labels[0];
          return (
            <a key={key} href={addressHref(nodeChain, address)}>
              <rect x={x} y={y} width={NODE_W} height={NODE_H} rx={10} fill={colors.fill} stroke={colors.stroke} strokeWidth={node.terminal ? 2.5 : 1.2} />
              <text x={x + 8} y={y + 18} fontSize="11" fontFamily="monospace" fill={node.root ? "#fff" : "#0f172a"}>
                {shortAddress(address)}
              </text>
              <text x={x + 8} y={y + 34} fontSize="10" fill={node.root ? "#e5e7eb" : "#475569"}>
                {node.root
                  ? "Start"
                  : node.operator
                    ? `Member: ${node.operator.entity_name}`.slice(0, 26)
                    : label
                      ? `${humanize(label.category)}${label.entity_name ? ` · ${label.entity_name}` : ""}`.slice(0, 26)
                      : nodeChain !== trace.chain
                        ? `${humanize(nodeChain)} · hop ${node.hop}`
                        : `Hop ${node.hop}`}
              </text>
            </a>
          );
        })}
      </svg>
    </div>
  );
}
