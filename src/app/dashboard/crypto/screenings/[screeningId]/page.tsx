"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadErrorCard } from "@/components/common/LoadErrorCard";
import { AddressLink, CARD_TITLE, RiskBadge, ScoreBreakdown, SignalList, addressHref } from "@/components/crypto/CryptoShared";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { cryptoForensicsService, humanize } from "@/services/crypto-forensics.service";

/** One screening exactly as it was recorded: the evidence behind a decision, for audits and case notes. */
export default function CryptoScreeningDetailPage() {
  const { screeningId } = useParams<{ screeningId: string }>();
  const screening = useAsyncResource(() => cryptoForensicsService.screening(screeningId), `crypto-screening:${screeningId}`, {
    label: "screening",
  });
  const data = screening.data;
  const result = data?.result;

  return (
    <div className="space-y-6 pb-10 max-w-5xl">
      <Link href="/dashboard/crypto" className="text-sm text-indigo-700 inline-flex items-center gap-1 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Crypto overview
      </Link>
      {screening.isError && <LoadErrorCard error={screening.error} what="the screening" onRetry={screening.refetch} />}
      {data && result && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4" data-testid="crypto-screening-detail">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                Screening · {humanize(data.purpose)} · {new Date(data.created_at).toLocaleString()}
              </p>
              <AddressLink chain={data.chain} address={data.address} full />
              <p className="text-xs text-muted-foreground">
                {humanize(data.chain)}
                {data.reference ? ` · reference ${data.reference}` : ""} · {result.transfers_analysed} transfers analysed
              </p>
            </div>
            <div className="text-right space-y-2">
              <RiskBadge band={result.risk_band} score={result.risk_score} />
              <p className="text-sm font-semibold">Recommended: {humanize(result.recommended_action)}</p>
              <Link href={addressHref(data.chain, data.address)} className="text-xs text-indigo-700 inline-flex items-center gap-1 hover:underline">
                Current profile <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>

          <Card className="rounded-3xl">
            <CardContent className="pt-6 text-sm">{result.recommended_action_text}</CardContent>
          </Card>

          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle className={CARD_TITLE}>Why this score</CardTitle>
            </CardHeader>
            <CardContent>
              <ScoreBreakdown result={result} />
            </CardContent>
          </Card>

          {result.signals.length > 0 && (
            <Card className="rounded-3xl">
              <CardHeader>
                <CardTitle className={CARD_TITLE}>Behaviour signals</CardTitle>
              </CardHeader>
              <CardContent>
                <SignalList signals={result.signals} chain={data.chain} />
              </CardContent>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="rounded-3xl">
              <CardHeader>
                <CardTitle className={CARD_TITLE}>Labels</CardTitle>
              </CardHeader>
              <CardContent>
                {result.labels.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No labels at the time.</p>
                ) : (
                  <ul className="text-sm space-y-2">
                    {result.labels.map((label, i) => (
                      <li key={`${label.category}-${i}`}>
                        <b>{humanize(label.category)}</b>
                        {label.entity_name ? ` (${label.entity_name})` : ""} · {humanize(label.source)} · {Math.round(label.confidence * 100)}%
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
            <Card className="rounded-3xl">
              <CardHeader>
                <CardTitle className={CARD_TITLE}>Direct exposure</CardTitle>
              </CardHeader>
              <CardContent>
                {result.exposure.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No transfers with labelled wallets.</p>
                ) : (
                  <ul className="text-sm space-y-2">
                    {result.exposure.map((e) => (
                      <li key={`${e.direction}-${e.address}`}>
                        {humanize(e.direction)} <AddressLink chain={data.chain} address={e.address} /> ·{" "}
                        {e.categories.map(humanize).join(", ")} ·{" "}
                        {Object.entries(e.amounts)
                          .map(([asset, amount]) => `${amount} ${asset}`)
                          .join(", ")}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <p className="text-xs text-muted-foreground">
            Victim reports at the time: {result.victim_reports.own_reports} yours, {result.victim_reports.network_reports} from{" "}
            {result.victim_reports.network_organizations} other organisation(s). Chain data: {result.chain_data}.
          </p>
        </>
      )}
    </div>
  );
}
