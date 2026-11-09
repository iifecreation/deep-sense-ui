"use client";

import { useState } from "react";
import { Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { LoadErrorCard } from "@/components/common/LoadErrorCard";
import { AddressLink, CARD_TITLE, ChainSelect, CryptoHeader, OptionItems, useCryptoReference } from "@/components/crypto/CryptoShared";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { cryptoForensicsService, humanize, type FreezeRequestRead, type ServiceAddressRead } from "@/services/crypto-forensics.service";
import { describeError } from "@/services/verification-flows.service";

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  acknowledged: "bg-indigo-50 text-indigo-700 border-indigo-200",
  frozen: "bg-emerald-50 text-emerald-700 border-emerald-200",
  not_found: "bg-slate-50 text-slate-600 border-slate-200",
  released: "bg-slate-50 text-slate-600 border-slate-200",
  declined: "bg-red-50 text-red-700 border-red-200",
};

/** Sign a DeepSense challenge with the wallet to prove the institution controls it. */
function OwnershipDialog({ address, onClose, onDone }: { address: ServiceAddressRead | null; onClose: () => void; onDone: () => Promise<void> }) {
  const [challenge, setChallenge] = useState<{ message: string; format: string; expires_at: string } | null>(null);
  const [signature, setSignature] = useState("");
  const [busy, setBusy] = useState(false);

  const start = async () => {
    if (!address) return;
    setBusy(true);
    try {
      setChallenge(await cryptoForensicsService.ownershipChallenge(address.id));
    } catch (cause) {
      toast.error(describeError(cause, "Could not create a challenge"));
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!address) return;
    setBusy(true);
    try {
      await cryptoForensicsService.proveOwnership(address.id, signature.trim());
      toast.success("Ownership proven: platform staff will see the signature when they review");
      setChallenge(null);
      setSignature("");
      await onDone();
      onClose();
    } catch (cause) {
      toast.error(describeError(cause, "The signature could not be verified"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={address !== null}
      onOpenChange={(open) => {
        if (!open) {
          setChallenge(null);
          setSignature("");
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-xl" data-testid="crypto-ownership-dialog">
        <DialogHeader>
          <DialogTitle>Prove you control this wallet</DialogTitle>
          <DialogDescription>
            Sign a one-time message with the wallet&apos;s key. Ethereum-family chains use <code>personal_sign</code> (MetaMask, Ledger,
            Fireblocks…); Bitcoin uses &quot;Sign message&quot; in Bitcoin Core, Electrum or Sparrow. No funds move.
          </DialogDescription>
        </DialogHeader>
        {!challenge ? (
          <Button onClick={start} disabled={busy} className="rounded-full w-fit">
            {busy && <Loader2 className="h-4 w-4 mr-1 animate-spin" />} Get message to sign
          </Button>
        ) : (
          <div className="space-y-3">
            <pre className="rounded-xl bg-neutral-950 text-neutral-100 text-xs p-3 whitespace-pre-wrap break-all" data-testid="crypto-ownership-message">
              {challenge.message}
            </pre>
            <p className="text-xs text-muted-foreground">
              Expires {new Date(challenge.expires_at).toLocaleTimeString()}. Paste the {challenge.format === "evm_personal_sign" ? "hex (0x…)" : "base64"} signature:
            </p>
            <Textarea aria-label="Signature" rows={3} className="font-mono text-xs" value={signature} onChange={(e) => setSignature(e.target.value)} />
          </div>
        )}
        <DialogFooter>
          {challenge && (
            <Button onClick={submit} disabled={busy || signature.trim().length < 40} className="rounded-full">
              {busy && <Loader2 className="h-4 w-4 mr-1 animate-spin" />} Verify signature
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StatusBadge({ status }: { status: string }) {
  return <Badge className={`rounded-full border text-[10px] uppercase ${STATUS_STYLES[status] ?? ""}`}>{humanize(status)}</Badge>;
}

function RespondBox({ request, onDone }: { request: FreezeRequestRead; onDone: () => Promise<void> }) {
  const [note, setNote] = useState("");
  const respond = async (status: string) => {
    try {
      await cryptoForensicsService.respondFreezeRequest(request.id, { status, note: note || null });
      toast.success(`Marked ${humanize(status)}`);
      await onDone();
    } catch (cause) {
      toast.error(describeError(cause, "Could not respond"));
    }
  };
  return (
    <div className="space-y-2">
      <Textarea aria-label="Response note" placeholder="Note for the requesting institution (e.g. amount frozen, account)" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        {request.status === "pending" && (
          <Button size="sm" variant="outline" onClick={() => respond("acknowledged")}>
            Acknowledge
          </Button>
        )}
        <Button size="sm" onClick={() => respond("frozen")}>
          Funds frozen
        </Button>
        <Button size="sm" variant="outline" onClick={() => respond("not_found")}>
          Funds not found
        </Button>
        {request.status === "frozen" && (
          <Button size="sm" variant="outline" onClick={() => respond("released")}>
            Released
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => respond("declined")}>
          Decline
        </Button>
      </div>
    </div>
  );
}

export default function CryptoFreezeRequestsPage() {
  const [proving, setProving] = useState<ServiceAddressRead | null>(null);
  const reference = useCryptoReference();
  const requests = useAsyncResource(() => cryptoForensicsService.freezeRequests(), "crypto-freeze-requests", { label: "freeze requests" });
  const addresses = useAsyncResource(() => cryptoForensicsService.serviceAddresses(), "crypto-service-addresses", { label: "service addresses" });
  const [chain, setChain] = useState("ethereum");
  const [address, setAddress] = useState("");
  const [entity, setEntity] = useState("");
  const [kind, setKind] = useState("deposit");

  const incoming = (requests.data ?? []).filter((r) => r.direction === "incoming");
  const outgoing = (requests.data ?? []).filter((r) => r.direction === "outgoing");
  const openStatuses = new Set(["pending", "acknowledged", "frozen"]);

  const declare = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await cryptoForensicsService.declareServiceAddress({ chain, address: address.trim(), kind, entity_name: entity });
      toast.success("Declared. Platform staff will verify it before requests are routed to you.");
      setAddress("");
      await addresses.refetch();
    } catch (cause) {
      toast.error(describeError(cause, "Could not declare the address (organisation admins only)"));
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <CryptoHeader
        title="Freeze requests"
        description="Ask a member exchange to freeze or preserve scam proceeds that reached its wallets, and answer requests about yours."
      />

      <Card className="rounded-3xl" data-testid="crypto-freeze-incoming">
        <CardHeader>
          <CardTitle className={CARD_TITLE}>Requests to you ({incoming.length})</CardTitle>
          <CardDescription>Requests about the service addresses you declared below.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {requests.isError && <LoadErrorCard error={requests.error} what="freeze requests" onRetry={requests.refetch} />}
          {incoming.length === 0 && <p className="text-sm text-muted-foreground">No requests.</p>}
          {incoming.map((r) => (
            <div key={r.id} className="rounded-2xl border p-4 space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={r.status} />
                <b className="uppercase text-xs">{humanize(r.kind)}</b>
                <span>from {r.requesting_organization}</span>
                <span className="text-muted-foreground">· {r.created_at ? new Date(r.created_at).toLocaleString() : ""}</span>
              </div>
              <p>
                Wallet <AddressLink chain={r.chain} address={r.address} /> {r.amount ? `· ${Number(r.amount).toLocaleString()} ${r.asset ?? ""}` : ""}
                {r.legal_reference ? ` · reference ${r.legal_reference}` : ""}
              </p>
              <p className="text-muted-foreground">{r.reason}</p>
              {r.tx_hashes.length > 0 && <p className="text-xs font-mono break-all text-muted-foreground">{r.tx_hashes.join(", ")}</p>}
              {r.response_note && <p className="text-xs">Your note: {r.response_note}</p>}
              {openStatuses.has(r.status) && <RespondBox request={r} onDone={requests.refetch} />}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="rounded-3xl" data-testid="crypto-freeze-outgoing">
        <CardHeader>
          <CardTitle className={CARD_TITLE}>Requests you sent ({outgoing.length})</CardTitle>
          <CardDescription>Send one from a wallet&apos;s fund-flow trace when funds reach a member institution.</CardDescription>
        </CardHeader>
        <CardContent>
          {outgoing.length === 0 && <p className="text-sm text-muted-foreground">None yet.</p>}
          {outgoing.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sent</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Wallet</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Their note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {outgoing.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-xs">{r.created_at ? new Date(r.created_at).toLocaleDateString() : ""}</TableCell>
                    <TableCell className="text-sm">{r.operator}</TableCell>
                    <TableCell>
                      <AddressLink chain={r.chain} address={r.address} />
                    </TableCell>
                    <TableCell className="text-xs">{r.amount ? `${Number(r.amount).toLocaleString()} ${r.asset ?? ""}` : "—"}</TableCell>
                    <TableCell>
                      <StatusBadge status={r.status} />
                    </TableCell>
                    <TableCell className="text-xs max-w-xs">{r.response_note ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-3xl" data-testid="crypto-service-addresses">
        <CardHeader>
          <CardTitle className={CARD_TITLE}>Addresses you operate</CardTitle>
          <CardDescription>
            Declare your deposit and hot wallets so other member institutions can reach you. Organisation admins only; requests
            are routed once platform staff verify a declaration.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={declare} className="grid gap-3 lg:grid-cols-6">
            <ChainSelect value={chain} onChange={setChain} />
            <Input aria-label="Service address" className="font-mono lg:col-span-2" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address" required />
            <Input aria-label="Name shown to requesters" value={entity} onChange={(e) => setEntity(e.target.value)} placeholder="Name shown to requesters" required minLength={2} />
            <Select value={kind} onValueChange={setKind}>
              <SelectTrigger aria-label="Kind">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <OptionItems options={reference.data?.service_address_kinds} />
              </SelectContent>
            </Select>
            <Button type="submit">Declare</Button>
          </form>
          {addresses.data && addresses.data.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Address</TableHead>
                  <TableHead>Kind</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {addresses.data.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <AddressLink chain={a.chain} address={a.address} />
                    </TableCell>
                    <TableCell className="text-xs">{humanize(a.kind)}</TableCell>
                    <TableCell className="text-sm">{a.entity_name}</TableCell>
                    <TableCell className="space-x-1 whitespace-nowrap">
                      {a.verified_at ? <Badge className="rounded-full bg-emerald-50 text-emerald-700 border-emerald-200">Verified</Badge> : <Badge variant="outline">Awaiting verification</Badge>}
                      {a.ownership_proven_at && (
                        <Badge variant="outline" className="rounded-full" title={`Signature verified ${new Date(a.ownership_proven_at).toLocaleString()}`}>
                          <ShieldCheck className="h-3 w-3 mr-1" /> Ownership proven
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {!a.ownership_proven_at && a.chain !== "tron" && (
                        <Button size="sm" variant="outline" onClick={() => setProving(a)} aria-label="Prove ownership">
                          <ShieldCheck className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Withdraw declaration"
                        onClick={async () => {
                          try {
                            await cryptoForensicsService.removeServiceAddress(a.id);
                            await addresses.refetch();
                          } catch (cause) {
                            toast.error(describeError(cause, "Could not withdraw"));
                          }
                        }}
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
      <OwnershipDialog address={proving} onClose={() => setProving(null)} onDone={() => addresses.refetch()} />
    </div>
  );
}
