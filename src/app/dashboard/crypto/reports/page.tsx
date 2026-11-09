"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { LoadErrorCard } from "@/components/common/LoadErrorCard";
import { AddressLink, CARD_TITLE, ChainSelect, CryptoHeader, OptionItems, useCryptoReference } from "@/components/crypto/CryptoShared";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { cryptoForensicsService, humanize, type ScamReportRead } from "@/services/crypto-forensics.service";
import { describeError } from "@/services/verification-flows.service";


export default function CryptoReportsPage() {
  const reference = useCryptoReference();
  const [status, setStatus] = useState("all");
  const reports = useAsyncResource(
    () => cryptoForensicsService.reports({ status: status === "all" ? undefined : status, limit: 100 }),
    `crypto-reports:${status}`,
    { label: "victim reports" },
  );
  const typologies = useAsyncResource(() => cryptoForensicsService.typologies(), "crypto-typologies", { label: "typologies" });
  const [creating, setCreating] = useState(false);

  const update = async (report: ScamReportRead, next: string) => {
    try {
      await cryptoForensicsService.updateReport(report.id, { status: next, label_addresses: next === "confirmed" });
      toast.success(next === "confirmed" ? "Confirmed and scammer addresses labelled" : `Marked ${humanize(next)}`);
      await reports.refetch();
    } catch (cause) {
      toast.error(describeError(cause, "Could not update the report"));
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <CryptoHeader
        title="Victim reports"
        description="Record scams your customers report. Confirmed reports label the scammer's wallets; shared reports warn other organisations."
      />
      <Card className="rounded-3xl">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle className={CARD_TITLE}>Reports</CardTitle>
          <div className="flex gap-2">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-40" aria-label="Status filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <OptionItems options={reference.data?.report_statuses} />
              </SelectContent>
            </Select>
            <Button onClick={() => setCreating(true)} className="rounded-full" data-testid="crypto-new-report">
              <Plus className="h-4 w-4 mr-1" /> New report
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {reports.isError && <LoadErrorCard error={reports.error} what="victim reports" onRetry={reports.refetch} />}
          {reports.data && reports.data.items.length === 0 && <p className="text-sm text-muted-foreground">No reports yet.</p>}
          {reports.data && reports.data.items.length > 0 && (
            <Table data-testid="crypto-reports-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Filed</TableHead>
                  <TableHead>Scam type</TableHead>
                  <TableHead>Scammer address(es)</TableHead>
                  <TableHead>Loss</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.data.items.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell className="text-xs">
                      <Link href={`/dashboard/crypto/reports/${report.id}`} className="text-indigo-700 hover:underline">
                        {new Date(report.created_at).toLocaleDateString()}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm">{humanize(report.typology)}</TableCell>
                    <TableCell className="space-y-1">
                      {report.addresses
                        .filter((a) => a.role === "scammer")
                        .map((a) => (
                          <div key={`${a.chain}-${a.address}`}>
                            <AddressLink chain={a.chain} address={a.address} />
                          </div>
                        ))}
                    </TableCell>
                    <TableCell className="text-xs">
                      {report.loss_amount ? `${Number(report.loss_amount).toLocaleString()} ${report.loss_currency ?? ""}` : "—"}
                    </TableCell>
                    <TableCell className="text-xs">{humanize(report.contact_channel)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="rounded-full text-[10px] uppercase">
                        {humanize(report.status)}
                      </Badge>
                      {report.shared_with_network && <span className="ml-1 text-[10px] text-indigo-700">shared</span>}
                    </TableCell>
                    <TableCell>
                      {report.status !== "confirmed" && report.status !== "rejected" && (
                        <div className="flex gap-1">
                          <Button size="sm" variant="outline" onClick={() => update(report, "confirmed")}>
                            Confirm
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => update(report, "rejected")}>
                            Reject
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <NewReportDialog
        open={creating}
        onClose={() => setCreating(false)}
        typologies={(typologies.data ?? []).map((t) => ({ key: t.key, name: t.name }))}
        onDone={reports.refetch}
      />
    </div>
  );
}

function NewReportDialog({
  open,
  onClose,
  typologies,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  typologies: { key: string; name: string }[];
  onDone: () => void | Promise<void>;
}) {
  const reference = useCryptoReference();
  const [typology, setTypology] = useState("pig_butchering");
  const [chain, setChain] = useState("ethereum");
  const [address, setAddress] = useState("");
  const [txHashes, setTxHashes] = useState("");
  const [channel, setChannel] = useState("messaging_app");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [customerRef, setCustomerRef] = useState("");
  const [urls, setUrls] = useState("");
  const [narrative, setNarrative] = useState("");
  const [share, setShare] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await cryptoForensicsService.createReport({
        typology,
        reporter_type: "customer",
        contact_channel: channel,
        victim_reference: customerRef || null,
        loss_amount: amount || null,
        loss_currency: amount ? currency : null,
        urls: urls.split(/\s+/).filter(Boolean),
        narrative: narrative || null,
        shared_with_network: share,
        addresses: [
          {
            chain,
            address: address.trim(),
            role: "scammer",
            tx_hashes: txHashes.split(/[\s,]+/).filter(Boolean),
          },
        ],
      });
      toast.success("Report filed");
      onClose();
      setAddress("");
      setNarrative("");
      await onDone();
    } catch (cause) {
      toast.error(describeError(cause, "Could not file the report"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form onSubmit={submit} className="space-y-4" data-testid="crypto-report-form">
          <DialogHeader>
            <DialogTitle>File a victim report</DialogTitle>
            <DialogDescription>
              Record what the customer told you. The narrative is stored encrypted; use your customer reference, not their name.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Scam type</Label>
            <Select value={typology} onValueChange={setTypology}>
              <SelectTrigger aria-label="Scam type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {typologies.map((t) => (
                  <SelectItem key={t.key} value={t.key}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Address the funds were sent to</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <ChainSelect value={chain} onChange={setChain} />
              <Input aria-label="Scammer address" className="font-mono" value={address} onChange={(e) => setAddress(e.target.value)} required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="report-tx">Transaction hashes (optional)</Label>
            <Input id="report-tx" className="font-mono" value={txHashes} onChange={(e) => setTxHashes(e.target.value)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>First contact</Label>
              <Select value={channel} onValueChange={setChannel}>
                <SelectTrigger aria-label="Contact channel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <OptionItems options={reference.data?.contact_channels} />
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="report-amount">Amount lost</Label>
              <Input id="report-amount" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="report-currency">Currency</Label>
              <Input id="report-currency" value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} maxLength={8} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="report-ref">Customer reference</Label>
            <Input id="report-ref" value={customerRef} onChange={(e) => setCustomerRef(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="report-urls">Websites, apps or profiles used (space separated)</Label>
            <Input id="report-urls" value={urls} onChange={(e) => setUrls(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="report-narrative">What happened</Label>
            <Textarea id="report-narrative" rows={4} value={narrative} onChange={(e) => setNarrative(e.target.value)} />
          </div>
          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={share} onCheckedChange={(checked) => setShare(checked === true)} aria-label="Share with network" />
            Count this report, anonymously, when other organisations screen the same address.
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              File report
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
