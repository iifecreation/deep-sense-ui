"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Eye, FileCode2, FolderPlus, Loader2, RefreshCw, ScanSearch, Snowflake, Tag, Waypoints } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { LoadErrorCard } from "@/components/common/LoadErrorCard";
import {
  AddressLink,
  CARD_TITLE,
  CryptoHeader,
  OptionItems,
  RiskBadge,
  ScoreBreakdown,
  SeverityBadge,
  SignalList,
  TraceGraph,
  isEvmChain,
  useCryptoReference,
} from "@/components/crypto/CryptoShared";
import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  cryptoForensicsService,
  humanize,
  shortAddress,
  type ContractCheck,
  type ScreeningResult,
  type TraceResult,
} from "@/services/crypto-forensics.service";
import { describeError } from "@/services/verification-flows.service";

const ACTION_STYLES: Record<string, string> = {
  block: "border-red-300 bg-red-50 text-red-900",
  hold: "border-orange-300 bg-orange-50 text-orange-900",
  review: "border-amber-300 bg-amber-50 text-amber-900",
  allow: "border-emerald-300 bg-emerald-50 text-emerald-900",
};

export default function CryptoAddressPage() {
  const reference = useCryptoReference();
  const params = useParams<{ chain: string; address: string }>();
  const chain = decodeURIComponent(params.chain);
  const address = decodeURIComponent(params.address);
  const profile = useAsyncResource(() => cryptoForensicsService.profile(chain, address), `crypto-profile:${chain}:${address}`, {
    label: "address profile",
  });
  const [fresh, setFresh] = useState<ScreeningResult | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [trace, setTrace] = useState<TraceResult | null>(null);
  const [direction, setDirection] = useState("forward");
  const [depth, setDepth] = useState("3");
  const [contract, setContract] = useState<ContractCheck | null>(null);
  const [labelOpen, setLabelOpen] = useState(false);
  const [investigationOpen, setInvestigationOpen] = useState(false);
  const [freezeTarget, setFreezeTarget] = useState<TraceResult["endpoints"][number] | null>(null);

  const watch = () =>
    run(
      "watch",
      async () => {
        await cryptoForensicsService.addWatch({ chain, address, purpose: "investigation" });
        toast.success("Monitoring: you will get an alert if this wallet becomes risky");
      },
      "Could not monitor the wallet",
    );

  const result = fresh ?? profile.data?.latest_screening ?? null;

  const run = async (key: string, action: () => Promise<void>, failure: string) => {
    setBusy(key);
    try {
      await action();
    } catch (cause) {
      toast.error(describeError(cause, failure));
    } finally {
      setBusy(null);
    }
  };

  const screen = () =>
    run(
      "screen",
      async () => {
        const screening = await cryptoForensicsService.screen(chain, address);
        setFresh(screening.result);
        await profile.refetch();
        toast.success(`Screened: ${screening.risk_band} risk`);
      },
      "Could not screen the address",
    );

  const refresh = () =>
    run(
      "refresh",
      async () => {
        const res = await cryptoForensicsService.refresh(chain, address);
        toast.success(`${res.new} new transfer(s) from ${humanize(res.provider)}`);
        await profile.refetch();
      },
      "Could not fetch on-chain data",
    );

  const runTrace = (fetch: boolean) =>
    run(
      "trace",
      async () => setTrace(await cryptoForensicsService.trace(chain, address, { direction, depth: Number(depth), fetch })),
      "Could not trace funds",
    );

  const checkContract = () =>
    run("contract", async () => setContract(await cryptoForensicsService.checkContract(chain, address)), "Contract check failed");

  return (
    <div className="space-y-6 pb-10">
      <CryptoHeader title="Wallet" description={`${humanize(chain)} address`} />

      <Card className="rounded-3xl">
        <CardContent className="p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <p className="font-mono text-sm break-all" data-testid="crypto-address">
                {address}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>{humanize(chain)}</span>
                {profile.data && (
                  <span>
                    · {profile.data.transfer_count} transfer(s) on record · {profile.data.counterparties} counterpart(ies)
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={screen} disabled={busy !== null} data-testid="crypto-screen-again">
                {busy === "screen" ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <ScanSearch className="h-4 w-4 mr-1" />}
                {result ? "Screen again" : "Screen"}
              </Button>
              <Button size="sm" variant="outline" onClick={refresh} disabled={busy !== null}>
                <RefreshCw className="h-4 w-4 mr-1" /> Fetch on-chain data
              </Button>
              <Button size="sm" variant="outline" onClick={() => setLabelOpen(true)}>
                <Tag className="h-4 w-4 mr-1" /> Label
              </Button>
              <Button size="sm" variant="outline" onClick={() => setInvestigationOpen(true)}>
                <FolderPlus className="h-4 w-4 mr-1" /> Add to investigation
              </Button>
              <Button size="sm" variant="outline" onClick={watch} disabled={busy !== null} data-testid="crypto-watch-wallet">
                <Eye className="h-4 w-4 mr-1" /> Monitor
              </Button>
            </div>
          </div>

          {profile.isError && <LoadErrorCard error={profile.error} what="this address" onRetry={profile.refetch} />}
          {!result && profile.data && <p className="text-sm text-muted-foreground">This wallet has not been screened yet.</p>}
          {result && (
            <div className={`rounded-2xl border p-4 ${ACTION_STYLES[result.recommended_action] ?? ""}`} data-testid="crypto-verdict">
              <div className="flex flex-wrap items-center gap-3">
                <RiskBadge band={result.risk_band} score={result.risk_score} />
                <span className="font-bold uppercase text-sm">Recommended: {result.recommended_action}</span>
                {result.typologies.length > 0 && (
                  <span className="text-xs">Matches: {result.typologies.map(humanize).join(", ")}</span>
                )}
              </div>
              <p className="text-sm mt-2">{result.recommended_action_text}</p>
              {result.chain_data !== "ok" && <p className="text-xs mt-2 opacity-80">Chain data: {result.chain_data}</p>}
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="risk" className="space-y-4">
        <TabsList>
          <TabsTrigger value="risk">Risk</TabsTrigger>
          <TabsTrigger value="flow">Fund flow</TabsTrigger>
          <TabsTrigger value="transfers">Transfers</TabsTrigger>
          {isEvmChain(reference.data, chain) && <TabsTrigger value="contract">Contract</TabsTrigger>}
        </TabsList>

        <TabsContent value="risk" className="space-y-6">
          {result && (
            <div className="grid gap-6 xl:grid-cols-2">
              <Card className="rounded-3xl">
                <CardHeader>
                  <CardTitle className={CARD_TITLE}>Why this score</CardTitle>
                </CardHeader>
                <CardContent>
                  <ScoreBreakdown result={result} />
                </CardContent>
              </Card>
              <Card className="rounded-3xl">
                <CardHeader>
                  <CardTitle className={CARD_TITLE}>Behavioural patterns</CardTitle>
                  <CardDescription>{result.transfers_analysed} transfer(s) analysed</CardDescription>
                </CardHeader>
                <CardContent>
                  <SignalList signals={result.signals} chain={chain} />
                </CardContent>
              </Card>
            </div>
          )}
          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="rounded-3xl">
              <CardHeader>
                <CardTitle className={CARD_TITLE}>Labels</CardTitle>
                <CardDescription>Each label shows its source and confidence.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3" data-testid="crypto-labels">
                {(result?.labels ?? profile.data?.labels ?? []).length === 0 && (
                  <p className="text-sm text-muted-foreground">No labels for this address.</p>
                )}
                {(result?.labels ?? profile.data?.labels ?? []).map((label, index) => (
                  <div key={`${label.category}-${index}`} className="rounded-2xl border p-3 text-sm space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <b>{humanize(label.category)}</b>
                      {label.entity_name && <span>· {label.entity_name}</span>}
                      <span className="text-xs text-muted-foreground">
                        {humanize(label.scope)} · {humanize(label.source)} · {Math.round(label.confidence * 100)}% confidence
                      </span>
                    </div>
                    {label.evidence.map((item, i) => (
                      <p key={i} className="text-xs text-muted-foreground break-all">
                        {humanize(item.kind)}: {item.value}
                      </p>
                    ))}
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card className="rounded-3xl">
              <CardHeader>
                <CardTitle className={CARD_TITLE}>Exposure and reports</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {result && (
                  <p>
                    Victim reports: <b>{result.victim_reports.own_reports}</b> from your organisation,{" "}
                    <b>{result.victim_reports.network_reports}</b> shared by {result.victim_reports.network_organizations} other
                    organisation(s).
                  </p>
                )}
                {result?.exposure.length === 0 && <p className="text-muted-foreground">No direct transfers with high-risk wallets.</p>}
                {result?.exposure.map((item) => (
                  <div key={`${item.address}-${item.direction}`} className="rounded-2xl border p-3 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity="high" />
                      <span>{item.direction === "sent_to" ? "Sent to" : "Received from"}</span>
                      <AddressLink chain={chain} address={item.address} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {item.categories.map(humanize).join(", ")}
                      {item.entity_names.length ? ` · ${item.entity_names.join(", ")}` : ""} · {item.transfers} transfer(s) ·{" "}
                      {Object.entries(item.amounts)
                        .map(([asset, amount]) => `${Number(amount).toLocaleString()} ${asset}`)
                        .join(", ")}
                    </p>
                  </div>
                ))}
                {profile.data && profile.data.investigations.length > 0 && (
                  <p className="text-xs">
                    In investigations:{" "}
                    {profile.data.investigations.map((inv) => (
                      <a key={inv.id} className="text-indigo-700 hover:underline mr-2" href={`/dashboard/crypto/investigations/${inv.id}`}>
                        {inv.title}
                      </a>
                    ))}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="flow" className="space-y-4">
          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle className={CARD_TITLE}>
                <Waypoints className="inline h-4 w-4 mr-2 -mt-1" />
                Trace funds
              </CardTitle>
              <CardDescription>
                Follows transfers hop by hop. Paths stop at exchanges, bridges, mixers, merchants and sanctioned wallets.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1">
                  <Label>Direction</Label>
                  <Select value={direction} onValueChange={setDirection}>
                    <SelectTrigger className="w-40" aria-label="Direction">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="forward">Where funds went</SelectItem>
                      <SelectItem value="backward">Where funds came from</SelectItem>
                      <SelectItem value="both">Both</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Hops</Label>
                  <Select value={depth} onValueChange={setDepth}>
                    <SelectTrigger className="w-24" aria-label="Hops">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["1", "2", "3", "4", "5", "6"].map((d) => (
                        <SelectItem key={d} value={d}>
                          {d}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={() => runTrace(false)} disabled={busy !== null} data-testid="crypto-trace">
                  {busy === "trace" ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : null}
                  Trace stored data
                </Button>
                <Button variant="outline" onClick={() => runTrace(true)} disabled={busy !== null}>
                  Trace and fetch new hops
                </Button>
              </div>
              {trace && (
                <>
                  <TraceGraph trace={trace} />
                  {trace.truncated && <p className="text-xs text-amber-700">The graph hit its size limit; narrow the hops.</p>}
                  {trace.notes.map((note) => (
                    <p key={note} className="text-xs text-muted-foreground">
                      {note}
                    </p>
                  ))}
                  <div className="space-y-2">
                    <p className="text-sm font-bold">Labelled endpoints reached</p>
                    <p className="text-xs text-muted-foreground">
                      Where an endpoint is run by a member institution you can ask it to freeze or preserve the funds.
                    </p>
                    {trace.endpoints.length === 0 && <p className="text-sm text-muted-foreground">None.</p>}
                    {trace.endpoints.map((end) => (
                      <div key={`${end.chain}:${end.address}`} className="flex flex-wrap items-center gap-2 text-sm" data-testid="trace-endpoint">
                        <AddressLink chain={end.chain ?? chain} address={end.address} />
                        {end.chain && end.chain !== chain && <span className="text-xs text-violet-700">on {humanize(end.chain)}</span>}
                        {end.operator && <span className="text-xs font-semibold">Member: {end.operator.entity_name}</span>}
                        <span>{end.labels.map((l) => `${humanize(l.category)}${l.entity_name ? ` (${l.entity_name})` : ""}`).join(", ")}</span>
                        <span className="text-xs text-muted-foreground">
                          hop {end.hop} ·{" "}
                          {Object.entries(end.received)
                            .map(([asset, amount]) => `${Number(amount).toLocaleString()} ${asset}`)
                            .join(", ")}
                        </span>
                        {end.operator && (
                          <Button size="sm" variant="outline" onClick={() => setFreezeTarget(end)} data-testid="crypto-request-freeze">
                            <Snowflake className="h-3.5 w-3.5 mr-1" /> Request freeze
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transfers">
          <Card className="rounded-3xl">
            <CardContent className="p-0">
              {profile.data && profile.data.recent_transfers.length === 0 && (
                <p className="text-sm text-muted-foreground p-6">No transfers on record. Fetch on-chain data first.</p>
              )}
              {profile.data && profile.data.recent_transfers.length > 0 && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>When</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>From</TableHead>
                      <TableHead>To</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Tx</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {profile.data.recent_transfers.map((row) => (
                      <TableRow key={`${row.tx_hash}-${row.from}-${row.to}-${row.kind}`}>
                        <TableCell className="text-xs">{new Date(row.block_time).toLocaleString()}</TableCell>
                        <TableCell className="text-xs">{humanize(row.method || row.kind)}</TableCell>
                        <TableCell>
                          <AddressLink chain={chain} address={row.from} />
                        </TableCell>
                        <TableCell>
                          <AddressLink chain={chain} address={row.to} />
                        </TableCell>
                        <TableCell className="text-right text-xs font-mono">
                          {row.kind === "approval" ? "allowance" : Number(row.amount).toLocaleString(undefined, { maximumFractionDigits: 6 })}{" "}
                          {row.asset}
                        </TableCell>
                        <TableCell className="font-mono text-xs">{shortAddress(row.tx_hash)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {isEvmChain(reference.data, chain) && (
          <TabsContent value="contract">
            <Card className="rounded-3xl">
              <CardHeader>
                <CardTitle className={CARD_TITLE}>
                  <FileCode2 className="inline h-4 w-4 mr-2 -mt-1" />
                  Token and contract check
                </CardTitle>
                <CardDescription>
                  Reads the deployed bytecode for owner powers used in rug pulls and unsellable tokens: minting, blacklisting,
                  pausing, fee changes, withdrawals and upgrades.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button onClick={checkContract} disabled={busy !== null} data-testid="crypto-contract-check">
                  {busy === "contract" ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : null}
                  Check contract
                </Button>
                {contract && (
                  <div className="space-y-2" data-testid="crypto-contract-result">
                    <div className="flex items-center gap-2">
                      <RiskBadge band={contract.risk_band} />
                      <span className="text-sm">{contract.summary}</span>
                    </div>
                    {contract.flags.map((flag) => (
                      <div key={flag.selector} className="flex flex-wrap items-center gap-2 text-sm">
                        <SeverityBadge severity={flag.severity} />
                        <code className="text-xs">{flag.function}</code>
                        <span className="text-muted-foreground">{flag.explanation}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {freezeTarget && (
        <FreezeRequestDialog
          target={freezeTarget}
          onClose={() => setFreezeTarget(null)}
          defaultTxHashes={[]}
        />
      )}
      <LabelDialog open={labelOpen} onClose={() => setLabelOpen(false)} chain={chain} address={address} onDone={profile.refetch} />
      <AddToInvestigationDialog
        open={investigationOpen}
        onClose={() => setInvestigationOpen(false)}
        chain={chain}
        address={address}
        onDone={profile.refetch}
      />
    </div>
  );
}

function LabelDialog({
  open,
  onClose,
  chain,
  address,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  chain: string;
  address: string;
  onDone: () => void | Promise<void>;
}) {
  const reference = useCryptoReference();
  const [category, setCategory] = useState("scam");
  const [entity, setEntity] = useState("");
  const [confidence, setConfidence] = useState("0.8");
  const [evidence, setEvidence] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await cryptoForensicsService.createLabel({
        chain,
        address,
        category,
        entity_name: entity || null,
        confidence: Number(confidence),
        evidence: evidence ? [{ kind: evidence.startsWith("http") ? "url" : "note", value: evidence }] : [],
      });
      toast.success("Label added");
      onClose();
      await onDone();
    } catch (cause) {
      toast.error(describeError(cause, "Could not add the label"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Label this address</DialogTitle>
            <DialogDescription>Labels are private to your organisation unless you propose them for the global registry.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger aria-label="Category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <OptionItems options={reference.data?.label_categories} />
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="label-entity">Entity or campaign name (optional)</Label>
            <Input id="label-entity" value={entity} onChange={(e) => setEntity(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="label-confidence">Confidence (0–1)</Label>
            <Input id="label-confidence" type="number" min="0" max="1" step="0.05" value={confidence} onChange={(e) => setConfidence(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="label-evidence">Evidence (link or note)</Label>
            <Textarea id="label-evidence" value={evidence} onChange={(e) => setEvidence(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              Add label
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddToInvestigationDialog({
  open,
  onClose,
  chain,
  address,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  chain: string;
  address: string;
  onDone: () => void | Promise<void>;
}) {
  const reference = useCryptoReference();
  const investigations = useAsyncResource(
    () => cryptoForensicsService.investigations({ status: "open", limit: 100 }),
    `crypto-open-investigations:${open}`,
    { enabled: open, label: "investigations" },
  );
  const [target, setTarget] = useState("new");
  const [title, setTitle] = useState("");
  const [role, setRole] = useState("suspect");
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (target === "new") {
        await cryptoForensicsService.createInvestigation({ title: title || `Investigation of ${shortAddress(address)}`, addresses: [{ chain, address, role }] });
      } else {
        await cryptoForensicsService.addInvestigationAddress(target, { chain, address, role });
      }
      toast.success("Added to the investigation");
      onClose();
      await onDone();
    } catch (cause) {
      toast.error(describeError(cause, "Could not add the address"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add to an investigation</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Investigation</Label>
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger aria-label="Investigation">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="new">New investigation</SelectItem>
                {(investigations.data?.items ?? []).map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {target === "new" && (
            <div className="space-y-1.5">
              <Label htmlFor="inv-title">Title</Label>
              <Input id="inv-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Romance scam reported by customer 4411" />
            </div>
          )}
          <div className="space-y-1.5">
            <Label>Role of this address</Label>
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger aria-label="Role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <OptionItems options={reference.data?.investigation_address_roles} />
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              Add
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}


function FreezeRequestDialog({
  target,
  onClose,
  defaultTxHashes,
}: {
  target: TraceResult["endpoints"][number];
  onClose: () => void;
  defaultTxHashes: string[];
}) {
  const received = Object.entries(target.received)[0];
  const [kind, setKind] = useState("freeze");
  const [amount, setAmount] = useState(received ? received[1] : "");
  const [asset, setAsset] = useState(received ? received[0] : "");
  const [reason, setReason] = useState("");
  const [legal, setLegal] = useState("");
  const [txs, setTxs] = useState(defaultTxHashes.join(", "));
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await cryptoForensicsService.createFreezeRequest({
        chain: target.chain,
        address: target.address,
        kind,
        amount: amount || null,
        asset: asset || null,
        tx_hashes: txs.split(/[\s,]+/).filter(Boolean),
        reason,
        legal_reference: legal || null,
      });
      toast.success(`Request sent to ${target.operator?.entity_name}`);
      onClose();
    } catch (cause) {
      toast.error(describeError(cause, "Could not send the request"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4" data-testid="crypto-freeze-form">
          <DialogHeader>
            <DialogTitle>Request a freeze from {target.operator?.entity_name}</DialogTitle>
            <DialogDescription>
              They see your organisation&apos;s name, your reason and reference, and can answer with what they did.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Request</Label>
            <Select value={kind} onValueChange={setKind}>
              <SelectTrigger aria-label="Request type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="freeze">Freeze the funds</SelectItem>
                <SelectItem value="preserve">Preserve records</SelectItem>
                <SelectItem value="information">Request information</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="freeze-amount">Amount</Label>
              <Input id="freeze-amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="freeze-asset">Asset</Label>
              <Input id="freeze-asset" value={asset} onChange={(e) => setAsset(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="freeze-reason">Why</Label>
            <Textarea id="freeze-reason" value={reason} onChange={(e) => setReason(e.target.value)} required minLength={10} placeholder="e.g. Proceeds of a confirmed pig-butchering scam reported by our customer on 2 Nov" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="freeze-legal">Police, court or case reference</Label>
            <Input id="freeze-legal" value={legal} onChange={(e) => setLegal(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="freeze-txs">Transaction hashes</Label>
            <Input id="freeze-txs" className="font-mono" value={txs} onChange={(e) => setTxs(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              Send request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
