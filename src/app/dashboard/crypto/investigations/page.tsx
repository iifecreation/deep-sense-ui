"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { LoadErrorCard } from "@/components/common/LoadErrorCard";
import { AddressLink, CARD_TITLE, CryptoHeader } from "@/components/crypto/CryptoShared";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { cryptoForensicsService, humanize } from "@/services/crypto-forensics.service";
import { describeError } from "@/services/verification-flows.service";

export default function CryptoInvestigationsPage() {
  const investigations = useAsyncResource(() => cryptoForensicsService.investigations({ limit: 100 }), "crypto-investigations", {
    label: "investigations",
  });
  const requests = useAsyncResource(() => cryptoForensicsService.contactRequests(), "crypto-contact-requests", {
    label: "contact requests",
  });
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await cryptoForensicsService.createInvestigation({ title, summary: summary || null });
      toast.success("Investigation opened");
      setCreating(false);
      setTitle("");
      setSummary("");
      await investigations.refetch();
    } catch (cause) {
      toast.error(describeError(cause, "Could not open the investigation"));
    }
  };

  const respond = async (id: string, accept: boolean) => {
    try {
      await cryptoForensicsService.respondContactRequest(id, accept);
      toast.success(accept ? "Accepted: both organisations can now see each other" : "Declined");
      await requests.refetch();
    } catch (cause) {
      toast.error(describeError(cause, "Could not respond"));
    }
  };

  const incoming = (requests.data ?? []).filter((r) => r.direction === "incoming");
  const outgoing = (requests.data ?? []).filter((r) => r.direction === "outgoing");

  return (
    <div className="space-y-6 pb-10">
      <CryptoHeader
        title="Investigations"
        description="Group the wallets in a case, see whether other organisations are investigating them, and coordinate."
      />
      <Card className="rounded-3xl">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className={CARD_TITLE}>Investigations</CardTitle>
          <Button onClick={() => setCreating(true)} className="rounded-full" data-testid="crypto-new-investigation">
            <Plus className="h-4 w-4 mr-1" /> New investigation
          </Button>
        </CardHeader>
        <CardContent>
          {investigations.isError && <LoadErrorCard error={investigations.error} what="investigations" onRetry={investigations.refetch} />}
          {investigations.data?.items.length === 0 && <p className="text-sm text-muted-foreground">No investigations yet.</p>}
          {investigations.data && investigations.data.items.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Scam type</TableHead>
                  <TableHead>Wallets</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {investigations.data.items.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell>
                      <Link href={`/dashboard/crypto/investigations/${inv.id}`} className="font-semibold text-indigo-700 hover:underline">
                        {inv.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm">{humanize(inv.typology)}</TableCell>
                    <TableCell className="text-sm">{inv.addresses.length}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="rounded-full text-[10px] uppercase">
                        {inv.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">{new Date(inv.updated_at).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-3xl" data-testid="crypto-contact-requests">
        <CardHeader>
          <CardTitle className={CARD_TITLE}>Deconfliction requests</CardTitle>
          <CardDescription>
            Another organisation investigating the same wallet can ask to get in touch. Neither side sees the other&apos;s name
            until the request is accepted.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {requests.isError && <LoadErrorCard error={requests.error} what="contact requests" onRetry={requests.refetch} />}
          {requests.data && requests.data.length === 0 && <p className="text-sm text-muted-foreground">No requests.</p>}
          {incoming.map((req) => (
            <div key={req.id} className="rounded-2xl border p-3 space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="rounded-full text-[10px] uppercase">
                  Incoming · {req.status}
                </Badge>
                <AddressLink chain={req.chain} address={req.address} />
                {req.counterpart_organization && <span>· {req.counterpart_organization}</span>}
              </div>
              {req.message && <p className="text-muted-foreground">“{req.message}”</p>}
              {req.status === "pending" && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => respond(req.id, true)}>
                    Accept
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => respond(req.id, false)}>
                    Decline
                  </Button>
                </div>
              )}
            </div>
          ))}
          {outgoing.map((req) => (
            <div key={req.id} className="rounded-2xl border p-3 text-sm flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="rounded-full text-[10px] uppercase">
                Sent · {req.status}
              </Badge>
              <AddressLink chain={req.chain} address={req.address} />
              {req.counterpart_organization && <span>· {req.counterpart_organization}</span>}
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <form onSubmit={create} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Open an investigation</DialogTitle>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="inv-title">Title</Label>
              <Input id="inv-title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-summary">Summary</Label>
              <Textarea id="inv-summary" value={summary} onChange={(e) => setSummary(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreating(false)}>
                Cancel
              </Button>
              <Button type="submit">Open</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
