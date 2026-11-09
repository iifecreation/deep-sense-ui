"use client";

import Link from "next/link";
import { AlertTriangle, BookOpen, FolderSearch, Handshake, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LoadErrorCard } from "@/components/common/LoadErrorCard";
import { AddressLink, CARD_TITLE, CryptoHeader, RiskBadge, ScreenAddressForm } from "@/components/crypto/CryptoShared";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { cryptoForensicsService, humanize } from "@/services/crypto-forensics.service";

const BANDS = ["severe", "high", "medium", "low"] as const;

export default function CryptoOverviewPage() {
  const overview = useAsyncResource(() => cryptoForensicsService.overview(), "crypto-overview", { label: "crypto overview" });
  const recent = useAsyncResource(() => cryptoForensicsService.screenings({ limit: 15 }), "crypto-recent", { label: "screenings" });
  const data = overview.data;

  return (
    <div className="space-y-6 pb-10">
      <CryptoHeader
        title="Crypto forensics"
        description="Screen wallets for scam, sanctions and laundering risk, trace funds, and run investigations."
      />

      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle className={CARD_TITLE}>Screen a wallet</CardTitle>
          <CardDescription>
            Checks your labels, the global registry, OFAC-sanctioned wallets, victim reports, direct exposure and
            behavioural scam patterns. Every point in the score is explained.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScreenAddressForm />
        </CardContent>
      </Card>

      {overview.isError && <LoadErrorCard error={overview.error} what="the crypto overview" onRetry={overview.refetch} />}
      {data && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4" data-testid="crypto-kpis">
          <Card className="rounded-3xl">
            <CardContent className="p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <ShieldAlert className="h-4 w-4" /> Screenings, last 30 days
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {BANDS.map((band) => (
                  <span key={band} className="flex items-center gap-1 text-sm">
                    <RiskBadge band={band} /> <b>{data.screenings_30d[band] ?? 0}</b>
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-3xl">
            <CardContent className="p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <FolderSearch className="h-4 w-4" /> Open investigations
              </p>
              <p className="text-3xl font-black mt-2">{data.open_investigations}</p>
            </CardContent>
          </Card>
          <Card className="rounded-3xl">
            <CardContent className="p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Handshake className="h-4 w-4" /> Contact requests waiting
              </p>
              <p className="text-3xl font-black mt-2">{data.pending_contact_requests}</p>
              <Link href="/dashboard/crypto/investigations" className="text-xs text-indigo-700 hover:underline">
                Review requests
              </Link>
            </CardContent>
          </Card>
          <Card className="rounded-3xl">
            <CardContent className="p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" /> Chain data
              </p>
              <p className="text-lg font-bold mt-2">{humanize(data.chain_data_provider)}</p>
              {data.chain_data_provider === "disabled" && (
                <p className="text-xs text-muted-foreground">
                  Screening uses labels, sanctions and reports only. Ask an admin to enable a chain-data provider for
                  behavioural detection and tracing.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="rounded-3xl xl:col-span-2">
          <CardHeader>
            <CardTitle className={CARD_TITLE}>Recent screenings</CardTitle>
          </CardHeader>
          <CardContent>
            {recent.isError && <LoadErrorCard error={recent.error} what="screenings" onRetry={recent.refetch} />}
            {recent.data && recent.data.items.length === 0 && (
              <p className="text-sm text-muted-foreground">No wallets screened yet.</p>
            )}
            {recent.data && recent.data.items.length > 0 && (
              <Table data-testid="recent-screenings">
                <TableHeader>
                  <TableRow>
                    <TableHead>Address</TableHead>
                    <TableHead>Chain</TableHead>
                    <TableHead>Risk</TableHead>
                    <TableHead>Typologies</TableHead>
                    <TableHead>Purpose</TableHead>
                    <TableHead>When</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.data.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <AddressLink chain={item.chain} address={item.address} />
                      </TableCell>
                      <TableCell className="text-xs">{humanize(item.chain)}</TableCell>
                      <TableCell>
                        <RiskBadge band={item.risk_band} score={item.risk_score} />
                      </TableCell>
                      <TableCell className="text-xs">{(item.typologies ?? []).map(humanize).join(", ") || "—"}</TableCell>
                      <TableCell className="text-xs">{humanize(item.purpose)}</TableCell>
                      <TableCell className="text-xs">
                        <Link href={`/dashboard/crypto/screenings/${item.id}`} className="text-indigo-700 hover:underline">
                          {new Date(item.created_at).toLocaleString()}
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-3xl">
          <CardHeader>
            <CardTitle className={CARD_TITLE}>Victim reports by scam type</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data && Object.keys(data.reports_by_typology).length === 0 && (
              <p className="text-sm text-muted-foreground">No victim reports filed yet.</p>
            )}
            {data &&
              Object.entries(data.reports_by_typology)
                .sort((a, b) => b[1] - a[1])
                .map(([typology, count]) => (
                  <div key={typology} className="flex justify-between text-sm">
                    <span>{humanize(typology)}</span>
                    <b>{count}</b>
                  </div>
                ))}
            <Link
              href="/dashboard/crypto/typologies"
              className="inline-flex items-center gap-1 text-xs text-indigo-700 hover:underline pt-2"
            >
              <BookOpen className="h-3.5 w-3.5" /> Scam typology library
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
