"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadErrorCard } from "@/components/common/LoadErrorCard";
import { RiskBadge } from "@/components/crypto/CryptoShared";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { cryptoForensicsService, humanize } from "@/services/crypto-forensics.service";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 break-inside-avoid">
      <h2 className="text-lg font-black uppercase tracking-tight border-b pb-1">{title}</h2>
      {children}
    </section>
  );
}

const money = (values: Record<string, string>) =>
  Object.entries(values)
    .map(([asset, amount]) => `${Number(amount).toLocaleString(undefined, { maximumFractionDigits: 8 })} ${asset}`)
    .join(", ") || "—";

export default function CryptoCaseFilePage() {
  const { investigationId } = useParams<{ investigationId: string }>();
  const file = useAsyncResource(() => cryptoForensicsService.caseFile(investigationId), `crypto-case-file:${investigationId}`, {
    label: "case file",
  });
  const data = file.data;

  const download = () => {
    if (!data) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `case-file-${data.investigation.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16 print:max-w-none">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/dashboard/crypto/investigations/${investigationId}`} className="text-sm text-indigo-700 inline-flex items-center gap-1 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to investigation
        </Link>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.print()} className="rounded-full">
            <Printer className="h-4 w-4 mr-1" /> Print
          </Button>
          <Button variant="outline" onClick={download} disabled={!data} className="rounded-full">
            <Download className="h-4 w-4 mr-1" /> Download JSON
          </Button>
        </div>
      </div>
      {file.isError && <LoadErrorCard error={file.error} what="the case file" onRetry={file.refetch} />}
      {data && (
        <article className="space-y-8" data-testid="crypto-case-file">
          <header className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Crypto investigation case file</p>
            <h1 className="text-3xl font-black">{data.investigation.title}</h1>
            <p className="text-sm text-muted-foreground">
              {humanize(data.investigation.status)} · opened {data.investigation.opened_at ? new Date(data.investigation.opened_at).toLocaleDateString() : "—"} ·
              generated {new Date(data.generated_at).toLocaleString()}
            </p>
            {data.typology && (
              <p className="text-sm">
                Typology: <b>{data.typology.name}</b>
                {data.typology.sar_key_term && (
                  <>
                    {" "}
                    · SAR key term <code className="font-bold">{data.typology.sar_key_term}</code>
                  </>
                )}
              </p>
            )}
          </header>

          <Section title="Draft narrative">
            <p className="text-sm leading-relaxed whitespace-pre-wrap" data-testid="crypto-case-narrative">
              {data.draft_narrative}
            </p>
            {data.investigation.summary && <p className="text-sm text-muted-foreground whitespace-pre-wrap">Investigator summary: {data.investigation.summary}</p>}
          </Section>

          <Section title="Totals">
            <dl className="grid gap-2 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-muted-foreground">Reported losses</dt>
                <dd className="font-semibold">{money(data.reported_losses)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Funds reaching cash-out points</dt>
                <dd className="font-semibold">{money(data.funds_reaching_cash_out_points)}</dd>
              </div>
            </dl>
          </Section>

          <Section title={`Wallets (${data.wallets.length})`}>
            {data.wallets.map((wallet) => (
              <div key={`${wallet.chain}:${wallet.address}`} className="rounded-2xl border p-4 space-y-2 break-inside-avoid">
                <div className="flex flex-wrap items-center gap-2">
                  <code className="text-xs break-all">{wallet.address}</code>
                  <span className="text-xs text-muted-foreground">
                    {humanize(wallet.chain)} · {humanize(wallet.role)}
                  </span>
                  {wallet.screening && <RiskBadge band={wallet.screening.risk_band} score={wallet.screening.risk_score} />}
                </div>
                {!wallet.screening && <p className="text-xs text-muted-foreground">Not screened.</p>}
                {wallet.screening && (
                  <ul className="text-sm list-disc pl-5 space-y-1">
                    {wallet.screening.labels.map((label, i) => (
                      <li key={`l-${i}`}>
                        Label: {humanize(label.category)}
                        {label.entity_name ? ` (${label.entity_name})` : ""} — {humanize(label.source)}, {Math.round(label.confidence * 100)}%
                      </li>
                    ))}
                    {wallet.screening.signals.map((signal) => (
                      <li key={signal.code}>
                        <b>{signal.title}</b> ({signal.severity}): {signal.explanation}
                        {signal.evidence.tx_hashes && signal.evidence.tx_hashes.length > 0 && (
                          <span className="block text-xs font-mono text-muted-foreground break-all">{signal.evidence.tx_hashes.join(", ")}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {wallet.cash_out_points.length > 0 && (
                  <div className="text-sm">
                    <p className="font-semibold">Cash-out points reached</p>
                    <ul className="list-disc pl-5">
                      {wallet.cash_out_points.map((end) => (
                        <li key={`${end.chain}:${end.address}`}>
                          <code className="text-xs">{end.address}</code> ({humanize(end.chain)}) —{" "}
                          {end.operator ? `member: ${end.operator.entity_name}` : end.labels.map((l) => humanize(l.category)).join(", ")} · {money(end.received)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </Section>

          {data.cross_chain_links.length > 0 && (
            <Section title="Cross-chain hops">
              <ul className="text-sm list-disc pl-5">
                {data.cross_chain_links.map((link, i) => (
                  <li key={i}>
                    <code className="text-xs">{link.from}</code> → <code className="text-xs">{link.to}</code>
                    {link.bridge ? ` via ${link.bridge}` : ""} {link.amount ? `· ${link.amount} ${link.asset ?? ""}` : ""}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title={`Victim reports (${data.victim_reports.length})`}>
            {data.victim_reports.length === 0 && <p className="text-sm text-muted-foreground">None linked to these wallets.</p>}
            <ul className="text-sm list-disc pl-5">
              {data.victim_reports.map((r) => (
                <li key={r.id}>
                  {humanize(r.typology)} · {humanize(r.status)} · {r.loss_amount ? `${r.loss_amount} ${r.loss_currency ?? ""}` : "loss not stated"}
                  {r.contact_channel ? ` · contacted via ${humanize(r.contact_channel)}` : ""}
                  {r.victim_reference ? ` · customer ${r.victim_reference}` : ""}
                </li>
              ))}
            </ul>
          </Section>

          {data.freeze_requests.length > 0 && (
            <Section title="Freeze requests">
              <ul className="text-sm list-disc pl-5">
                {data.freeze_requests.map((r) => (
                  <li key={r.id}>
                    {humanize(r.kind)} to {r.operator} · {humanize(r.status)}
                    {r.response_note ? ` — “${r.response_note}”` : ""}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Deconfliction">
            <ul className="text-sm list-disc pl-5">
              {data.deconfliction.map((d) => (
                <li key={`${d.chain}:${d.address}`}>
                  <code className="text-xs">{d.address}</code>: {d.other_organizations} other organisation(s) investigating
                </li>
              ))}
            </ul>
          </Section>

          <p className="text-xs text-muted-foreground">
            Generated from data recorded in DeepSense. Review every statement before filing a report or making a referral.
          </p>
        </article>
      )}
    </div>
  );
}
