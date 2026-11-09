"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { FileText, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { LoadErrorCard } from "@/components/common/LoadErrorCard";
import { AddressLink, CARD_TITLE, ChainSelect, CryptoHeader, OptionItems, useCryptoReference } from "@/components/crypto/CryptoShared";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { cryptoForensicsService, humanize } from "@/services/crypto-forensics.service";
import { describeError } from "@/services/verification-flows.service";

export default function CryptoInvestigationPage() {
  const reference = useCryptoReference();
  const { investigationId } = useParams<{ investigationId: string }>();
  const investigation = useAsyncResource(() => cryptoForensicsService.investigation(investigationId), `crypto-inv:${investigationId}`, {
    label: "investigation",
  });
  const overlap = useAsyncResource(
    () => cryptoForensicsService.deconfliction(investigationId),
    `crypto-inv-overlap:${investigationId}:${investigation.data?.addresses.length ?? 0}`,
    { label: "deconfliction" },
  );
  const typologies = useAsyncResource(() => cryptoForensicsService.typologies(), "crypto-typologies", { label: "typologies" });
  const [chain, setChain] = useState("ethereum");
  const [address, setAddress] = useState("");
  const [role, setRole] = useState("suspect");
  const [message, setMessage] = useState("");

  const inv = investigation.data;

  const act = async (action: () => Promise<unknown>, success: string, failure: string) => {
    try {
      await action();
      toast.success(success);
      await investigation.refetch();
      await overlap.refetch();
    } catch (cause) {
      toast.error(describeError(cause, failure));
    }
  };

  const overlapFor = (a: { chain: string; address: string }) =>
    overlap.data?.find((o) => o.chain === a.chain && o.address === a.address)?.other_organizations ?? 0;

  return (
    <div className="space-y-6 pb-10">
      <CryptoHeader title={inv?.title ?? "Investigation"} description="Wallets in this case and who else is looking at them." />
      {inv && (
        <div className="flex justify-end">
          <Button asChild variant="outline" className="rounded-full" data-testid="crypto-open-case-file">
            <Link href={`/dashboard/crypto/investigations/${inv.id}/case-file`}>
              <FileText className="h-4 w-4 mr-1" /> Case file
            </Link>
          </Button>
        </div>
      )}
      {investigation.isError && <LoadErrorCard error={investigation.error} what="this investigation" onRetry={investigation.refetch} />}
      {inv && (
        <>
          <Card className="rounded-3xl">
            <CardContent className="p-6 grid gap-4 md:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={inv.status} onValueChange={(status) => act(() => cryptoForensicsService.updateInvestigation(inv.id, { status }), "Status updated", "Could not update")}>
                  <SelectTrigger aria-label="Status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Scam type</Label>
                <Select
                  value={inv.typology ?? "none"}
                  onValueChange={(value) =>
                    act(() => cryptoForensicsService.updateInvestigation(inv.id, { typology: value === "none" ? null : value }), "Scam type set", "Could not update")
                  }
                >
                  <SelectTrigger aria-label="Scam type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Not classified</SelectItem>
                    {(typologies.data ?? []).map((t) => (
                      <SelectItem key={t.key} value={t.key}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Deconfliction</Label>
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={inv.deconfliction_enabled}
                    onCheckedChange={(checked) =>
                      act(() => cryptoForensicsService.updateInvestigation(inv.id, { deconfliction_enabled: checked }), "Updated", "Could not update")
                    }
                    aria-label="Deconfliction"
                  />
                  Let other organisations see that this wallet is under investigation
                </label>
              </div>
              {inv.summary && <p className="md:col-span-3 text-sm text-muted-foreground whitespace-pre-wrap">{inv.summary}</p>}
            </CardContent>
          </Card>

          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle className={CARD_TITLE}>Wallets</CardTitle>
              <CardDescription>
                <Users className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />
                &quot;Others investigating&quot; counts organisations with an open, opted-in investigation on the same wallet. Their names are
                only shared if they accept your request.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                className="flex flex-col gap-2 lg:flex-row"
                onSubmit={(event) => {
                  event.preventDefault();
                  void act(() => cryptoForensicsService.addInvestigationAddress(inv.id, { chain, address: address.trim(), role }), "Wallet added", "Could not add the wallet").then(() =>
                    setAddress(""),
                  );
                }}
              >
                <ChainSelect value={chain} onChange={setChain} />
                <Input aria-label="Wallet address" className="font-mono flex-1" value={address} onChange={(e) => setAddress(e.target.value)} required />
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger className="w-40" aria-label="Role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <OptionItems options={reference.data?.investigation_address_roles} />
                  </SelectContent>
                </Select>
                <Button type="submit">Add wallet</Button>
              </form>
              {inv.addresses.length === 0 && <p className="text-sm text-muted-foreground">No wallets yet.</p>}
              {inv.addresses.length > 0 && (
                <Table data-testid="crypto-investigation-addresses">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Wallet</TableHead>
                      <TableHead>Chain</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Others investigating</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inv.addresses.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <AddressLink chain={item.chain} address={item.address} />
                        </TableCell>
                        <TableCell className="text-xs">{humanize(item.chain)}</TableCell>
                        <TableCell className="text-xs">{humanize(item.role)}</TableCell>
                        <TableCell>
                          {overlapFor(item) > 0 ? (
                            <div className="flex items-center gap-2">
                              <Badge className="rounded-full bg-indigo-50 text-indigo-700 border-indigo-200">{overlapFor(item)} organisation(s)</Badge>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  act(
                                    () => cryptoForensicsService.requestContact(inv.id, { chain: item.chain, address: item.address, message: message || null }),
                                    "Contact request sent",
                                    "Could not send the request",
                                  )
                                }
                              >
                                Request contact
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">None</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label="Remove wallet"
                            onClick={() => act(() => cryptoForensicsService.removeInvestigationAddress(inv.id, item.id), "Wallet removed", "Could not remove")}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="contact-message">Message sent with contact requests (optional)</Label>
                <Textarea
                  id="contact-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="e.g. We are tracing a pig-butchering ring that cashes out through this wallet; please contact our FIU team."
                />
              </div>
            </CardContent>
          </Card>

          <CrossChainCard investigationId={inv.id} />
        </>
      )}
    </div>
  );
}

function CrossChainCard({ investigationId }: { investigationId: string }) {
  const links = useAsyncResource(() => cryptoForensicsService.crossChainLinks(investigationId), `crypto-links:${investigationId}`, {
    label: "cross-chain links",
  });
  const [form, setForm] = useState({ fromChain: "ethereum", from: "", fromTx: "", toChain: "bitcoin", to: "", bridge: "", asset: "", amount: "" });

  const add = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await cryptoForensicsService.addCrossChainLink({
        investigation_id: investigationId,
        from_chain: form.fromChain,
        from_address: form.from.trim(),
        from_tx_hash: form.fromTx || null,
        to_chain: form.toChain,
        to_address: form.to.trim(),
        bridge: form.bridge || null,
        asset: form.asset || null,
        amount: form.amount || null,
      });
      toast.success("Hop recorded: tracing now follows it onto the other chain");
      setForm({ ...form, from: "", fromTx: "", to: "", amount: "" });
      await links.refetch();
    } catch (cause) {
      toast.error(describeError(cause, "Could not record the hop"));
    }
  };

  return (
    <Card className="rounded-3xl" data-testid="crypto-cross-chain">
      <CardHeader>
        <CardTitle className={CARD_TITLE}>Cross-chain hops</CardTitle>
        <CardDescription>
          Record where funds left one chain through a bridge or swap and arrived on another. Fund tracing follows these hops.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={add} className="grid gap-3 lg:grid-cols-4">
          <ChainSelect value={form.fromChain} onChange={(v) => setForm({ ...form, fromChain: v })} />
          <Input aria-label="From address" className="font-mono lg:col-span-3" placeholder="Address funds left from" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} required />
          <ChainSelect value={form.toChain} onChange={(v) => setForm({ ...form, toChain: v })} />
          <Input aria-label="To address" className="font-mono lg:col-span-3" placeholder="Address funds arrived at" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} required />
          <Input aria-label="Bridge" placeholder="Bridge or swap (optional)" value={form.bridge} onChange={(e) => setForm({ ...form, bridge: e.target.value })} />
          <Input aria-label="Source transaction" className="font-mono" placeholder="Source tx hash" value={form.fromTx} onChange={(e) => setForm({ ...form, fromTx: e.target.value })} />
          <div className="flex gap-2">
            <Input aria-label="Amount" placeholder="Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <Input aria-label="Asset" placeholder="Asset" value={form.asset} onChange={(e) => setForm({ ...form, asset: e.target.value })} />
          </div>
          <Button type="submit">Record hop</Button>
        </form>
        {(links.data ?? []).length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>From</TableHead>
                <TableHead>To</TableHead>
                <TableHead>Bridge</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {(links.data ?? []).map((link) => (
                <TableRow key={link.id}>
                  <TableCell>
                    <AddressLink chain={link.from_chain} address={link.from_address} /> <span className="text-[10px] text-muted-foreground">{humanize(link.from_chain)}</span>
                  </TableCell>
                  <TableCell>
                    <AddressLink chain={link.to_chain} address={link.to_address} /> <span className="text-[10px] text-muted-foreground">{humanize(link.to_chain)}</span>
                  </TableCell>
                  <TableCell className="text-xs">{link.bridge ?? "—"}</TableCell>
                  <TableCell className="text-xs">{link.amount ? `${Number(link.amount).toLocaleString()} ${link.asset ?? ""}` : "—"}</TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="Remove hop"
                      onClick={async () => {
                        await cryptoForensicsService.removeCrossChainLink(link.id);
                        await links.refetch();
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
  );
}
