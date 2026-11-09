"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2, Pause, Play, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LoadErrorCard } from "@/components/common/LoadErrorCard";
import { AddressLink, CARD_TITLE, ChainSelect, CryptoHeader, OptionItems, RiskBadge, useCryptoReference } from "@/components/crypto/CryptoShared";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { cryptoForensicsService, humanize, type WatchRead } from "@/services/crypto-forensics.service";
import { describeError } from "@/services/verification-flows.service";


export default function CryptoMonitoringPage() {
  const options = useCryptoReference();
  const watchlist = useAsyncResource(() => cryptoForensicsService.watchlist({ limit: 200 }), "crypto-watchlist", { label: "watched wallets" });
  const policy = useAsyncResource(() => cryptoForensicsService.policy(), "crypto-policy", { label: "policy" });
  const [chain, setChain] = useState("ethereum");
  const [address, setAddress] = useState("");
  const [reference, setReference] = useState("");
  const [purpose, setPurpose] = useState("customer_withdrawal");
  const [band, setBand] = useState("high");
  const [busy, setBusy] = useState<string | null>(null);

  const act = async (key: string, action: () => Promise<unknown>, success: string, failure: string) => {
    setBusy(key);
    try {
      await action();
      toast.success(success);
      await watchlist.refetch();
    } catch (cause) {
      toast.error(describeError(cause, failure));
    } finally {
      setBusy(null);
    }
  };

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    void act(
      "add",
      () => cryptoForensicsService.addWatch({ chain, address: address.trim(), purpose, reference: reference || null, alert_on_band: band }),
      "Wallet added to monitoring",
      "Could not add the wallet",
    ).then(() => {
      setAddress("");
      setReference("");
    });
  };

  const check = (watch: WatchRead) =>
    act(
      `check-${watch.id}`,
      async () => {
        const result = await cryptoForensicsService.checkWatch(watch.id);
        if (result.alerted) toast.warning(`Risk rose to ${result.watch.last_risk_band}: an alert was raised`);
      },
      "Re-screened",
      "Could not re-screen",
    );

  const savePolicy = async (changes: { travel_rule_hold_band?: "high" | "severe" | null; monitoring_refresh_chain_data?: boolean }) => {
    try {
      await cryptoForensicsService.updatePolicy(changes);
      toast.success("Policy saved");
      await policy.refetch();
    } catch (cause) {
      toast.error(describeError(cause, "Only organisation admins can change the policy"));
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <CryptoHeader
        title="Monitoring"
        description="Wallets re-screened every day against new labels, sanctions designations and victim reports. You get an alert when one becomes risky."
      />

      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle className={CARD_TITLE}>Monitor a wallet</CardTitle>
          <CardDescription>Add the wallets your customers withdraw to or receive from.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={add} className="grid gap-3 lg:grid-cols-6" data-testid="crypto-watch-form">
            <ChainSelect value={chain} onChange={setChain} />
            <Input aria-label="Wallet address" className="font-mono lg:col-span-2" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Wallet address" required />
            <Input aria-label="Reference" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Customer reference" />
            <Select value={purpose} onValueChange={setPurpose}>
              <SelectTrigger aria-label="Purpose">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <OptionItems options={options.data?.watch_purposes} />
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Select value={band} onValueChange={setBand}>
                <SelectTrigger aria-label="Alert at" className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="medium">Alert at medium</SelectItem>
                  <SelectItem value="high">Alert at high</SelectItem>
                  <SelectItem value="severe">Alert at severe</SelectItem>
                </SelectContent>
              </Select>
              <Button type="submit" disabled={busy === "add"}>
                Add
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle className={CARD_TITLE}>Monitored wallets</CardTitle>
          <CardDescription>
            Alerts appear in <Link href="/dashboard/alerts" className="text-indigo-700 hover:underline">Alerts</Link> and as{" "}
            <code>crypto.monitoring.risk_increased</code> webhooks.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {watchlist.isError && <LoadErrorCard error={watchlist.error} what="watched wallets" onRetry={watchlist.refetch} />}
          {watchlist.data?.items.length === 0 && <p className="text-sm text-muted-foreground">No wallets monitored yet.</p>}
          {watchlist.data && watchlist.data.items.length > 0 && (
            <Table data-testid="crypto-watchlist">
              <TableHeader>
                <TableRow>
                  <TableHead>Wallet</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Purpose</TableHead>
                  <TableHead>Risk</TableHead>
                  <TableHead>Last checked</TableHead>
                  <TableHead>Alerts at</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {watchlist.data.items.map((watch) => (
                  <TableRow key={watch.id} className={watch.status === "paused" ? "opacity-60" : ""}>
                    <TableCell>
                      <AddressLink chain={watch.chain} address={watch.address} />
                      <div className="text-[10px] text-muted-foreground">{humanize(watch.chain)}</div>
                    </TableCell>
                    <TableCell className="text-xs">{watch.reference ?? "—"}</TableCell>
                    <TableCell className="text-xs">{humanize(watch.purpose)}</TableCell>
                    <TableCell>{watch.last_risk_band ? <RiskBadge band={watch.last_risk_band} score={watch.last_risk_score ?? undefined} /> : <span className="text-xs text-muted-foreground">Not yet</span>}</TableCell>
                    <TableCell className="text-xs">{watch.last_checked_at ? new Date(watch.last_checked_at).toLocaleString() : "—"}</TableCell>
                    <TableCell className="text-xs">{humanize(watch.alert_on_band)}</TableCell>
                    <TableCell className="whitespace-nowrap space-x-1">
                      <Button size="sm" variant="outline" onClick={() => check(watch)} disabled={busy !== null} aria-label="Re-screen now">
                        {busy === `check-${watch.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={watch.status === "active" ? "Pause" : "Resume"}
                        onClick={() =>
                          act(
                            `toggle-${watch.id}`,
                            () => cryptoForensicsService.updateWatch(watch.id, { status: watch.status === "active" ? "paused" : "active" }),
                            watch.status === "active" ? "Paused" : "Resumed",
                            "Could not update",
                          )
                        }
                      >
                        {watch.status === "active" ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Stop monitoring"
                        onClick={() => act(`del-${watch.id}`, () => cryptoForensicsService.removeWatch(watch.id), "Stopped monitoring", "Could not remove")}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-3xl" data-testid="crypto-policy">
        <CardHeader>
          <CardTitle className={CARD_TITLE}>Policy</CardTitle>
          <CardDescription>Organisation admins only.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2">
          {policy.data && (
            <>
              <div className="space-y-1.5">
                <Label>Hold Travel Rule withdrawals to risky wallets</Label>
                <Select
                  value={policy.data.travel_rule_hold_band ?? "off"}
                  onValueChange={(value) => savePolicy({ travel_rule_hold_band: value === "off" ? null : (value as "high" | "severe") })}
                >
                  <SelectTrigger aria-label="Travel Rule hold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="off">Off — screen and record only</SelectItem>
                    <SelectItem value="severe">Hold severe risk (sanctioned, confirmed crime)</SelectItem>
                    <SelectItem value="high">Hold high and severe risk</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Held transfers stop before anything is sent to the counterparty. A reviewer must confirm or reject them; retrying is blocked.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label>Fetch new on-chain activity during daily monitoring</Label>
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={policy.data.monitoring_refresh_chain_data}
                    onCheckedChange={(checked) => savePolicy({ monitoring_refresh_chain_data: checked })}
                    aria-label="Fetch chain data during monitoring"
                  />
                  Also detect new behavioural patterns (uses chain-data quota)
                </label>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
