"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Eye, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadErrorCard } from "@/components/common/LoadErrorCard";
import { AddressLink, CARD_TITLE } from "@/components/crypto/CryptoShared";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { cryptoForensicsService, humanize } from "@/services/crypto-forensics.service";
import { describeError } from "@/services/verification-flows.service";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{children}</dd>
    </div>
  );
}

export default function CryptoReportDetailPage() {
  const { reportId } = useParams<{ reportId: string }>();
  const [showStory, setShowStory] = useState(false);
  const [busy, setBusy] = useState(false);
  const report = useAsyncResource(() => cryptoForensicsService.report(reportId, showStory), `crypto-report:${reportId}:${showStory}`, {
    label: "report",
  });
  const data = report.data;

  const update = async (body: { status?: string; shared_with_network?: boolean; label_addresses?: boolean }, done: string) => {
    setBusy(true);
    try {
      await cryptoForensicsService.updateReport(reportId, body);
      toast.success(done);
      await report.refetch();
    } catch (cause) {
      toast.error(describeError(cause, "Could not update the report"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 pb-10 max-w-5xl">
      <Link href="/dashboard/crypto/reports" className="text-sm text-indigo-700 inline-flex items-center gap-1 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Victim reports
      </Link>
      {report.isError && <LoadErrorCard error={report.error} what="the report" onRetry={report.refetch} />}
      {data && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3" data-testid="crypto-report-detail">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground">Victim report</p>
              <h1 className="text-2xl font-black">{humanize(data.typology)}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="uppercase text-[10px]">
                {humanize(data.status)}
              </Badge>
              {(data.status === "open" || data.status === "under_review") && (
                <>
                  <Button size="sm" disabled={busy} onClick={() => update({ status: "confirmed", label_addresses: true }, "Confirmed: the scammer wallets are now labelled")}>
                    {busy && <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />} Confirm and label wallets
                  </Button>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => update({ status: "rejected" }, "Report rejected")}>
                    Reject
                  </Button>
                </>
              )}
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  update(
                    { shared_with_network: !data.shared_with_network },
                    data.shared_with_network ? "No longer shared with the network" : "Shared anonymously with the network",
                  )
                }
              >
                {data.shared_with_network ? "Stop sharing" : "Share with network"}
              </Button>
            </div>
          </div>

          <Card className="rounded-3xl">
            <CardContent className="pt-6">
              <dl className="grid gap-4 sm:grid-cols-3">
                <Field label="Reported">{new Date(data.created_at).toLocaleString()}</Field>
                <Field label="Reporter">{humanize(data.reporter_type)}</Field>
                <Field label="Contacted via">{data.contact_channel ? humanize(data.contact_channel) : "—"}</Field>
                <Field label="Loss">{data.loss_amount ? `${Number(data.loss_amount).toLocaleString()} ${data.loss_currency ?? ""}` : "Not stated"}</Field>
                <Field label="Incident">{data.incident_at ? new Date(data.incident_at).toLocaleDateString() : "—"}</Field>
                <Field label="Customer reference">{data.victim_reference ?? "—"}</Field>
              </dl>
            </CardContent>
          </Card>

          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle className={CARD_TITLE}>Wallets</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.addresses.map((a) => (
                <div key={`${a.chain}:${a.address}`} className="rounded-2xl border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <AddressLink chain={a.chain} address={a.address} full />
                    <span className="text-xs text-muted-foreground">
                      {humanize(a.chain)} · {humanize(a.role)}
                    </span>
                  </div>
                  {(a.tx_hashes ?? []).length > 0 && <p className="text-xs font-mono text-muted-foreground break-all mt-1">{(a.tx_hashes ?? []).join(", ")}</p>}
                </div>
              ))}
            </CardContent>
          </Card>

          {(data.urls ?? []).length > 0 && (
            <Card className="rounded-3xl">
              <CardHeader>
                <CardTitle className={CARD_TITLE}>Websites and profiles used</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="text-sm list-disc pl-5 break-all">
                  {(data.urls ?? []).map((url) => (
                    <li key={url}>{url}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Card className="rounded-3xl">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className={CARD_TITLE}>What happened</CardTitle>
              {!showStory && (
                <Button size="sm" variant="outline" onClick={() => setShowStory(true)}>
                  <Eye className="h-3.5 w-3.5 mr-1" /> Show (recorded in the audit log)
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {showStory ? (
                <p className="text-sm whitespace-pre-wrap" data-testid="crypto-report-story">
                  {data.narrative || "No story was recorded, or your role cannot view it."}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">The victim&apos;s story is personal data and hidden by default.</p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
