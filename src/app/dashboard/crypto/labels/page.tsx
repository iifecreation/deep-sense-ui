"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LoadErrorCard } from "@/components/common/LoadErrorCard";
import { AddressLink, CARD_TITLE, CryptoHeader, OptionItems, useCryptoReference } from "@/components/crypto/CryptoShared";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { cryptoForensicsService, humanize, type LabelRead } from "@/services/crypto-forensics.service";
import { describeError } from "@/services/verification-flows.service";

export default function CryptoLabelsPage() {
  const reference = useCryptoReference();
  const [category, setCategory] = useState("all");
  const labels = useAsyncResource(
    () => cryptoForensicsService.labels({ category: category === "all" ? undefined : category, limit: 200 }),
    `crypto-labels:${category}`,
    { label: "labels" },
  );

  const act = async (action: () => Promise<unknown>, success: string) => {
    try {
      await action();
      toast.success(success);
      await labels.refetch();
    } catch (cause) {
      toast.error(describeError(cause, "Could not update the label"));
    }
  };

  const shareState = (label: LabelRead) =>
    label.share_status === "none" ? null : (
      <Badge variant="outline" className="rounded-full text-[10px] uppercase">
        {label.share_status === "proposed" ? "Proposed to registry" : `Registry: ${label.share_status}`}
      </Badge>
    );

  return (
    <div className="space-y-6 pb-10">
      <CryptoHeader
        title="Address labels"
        description="What your organisation knows about wallets. Labels feed every screening; propose strong ones for the global registry."
      />
      <Card className="rounded-3xl">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className={CARD_TITLE}>Your labels</CardTitle>
            <CardDescription>Add labels from a wallet&apos;s page. Retired labels stop affecting scores.</CardDescription>
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-52" aria-label="Category filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              <OptionItems options={reference.data?.label_categories} />
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {labels.isError && <LoadErrorCard error={labels.error} what="labels" onRetry={labels.refetch} />}
          {labels.data?.items.length === 0 && <p className="text-sm text-muted-foreground">No labels yet.</p>}
          {labels.data && labels.data.items.length > 0 && (
            <Table data-testid="crypto-labels-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Wallet</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Confidence</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {labels.data.items.map((label) => (
                  <TableRow key={label.id} className={label.is_active ? "" : "opacity-50"}>
                    <TableCell>
                      <AddressLink chain={label.chain} address={label.address} />
                      <div className="text-[10px] text-muted-foreground">{humanize(label.chain)}</div>
                    </TableCell>
                    <TableCell className="text-sm">{humanize(label.category)}</TableCell>
                    <TableCell className="text-sm">{label.entity_name ?? "—"}</TableCell>
                    <TableCell className="text-xs">{humanize(label.source)}</TableCell>
                    <TableCell className="text-xs">{Math.round(label.confidence * 100)}%</TableCell>
                    <TableCell className="space-x-1">
                      {!label.is_active && <Badge variant="outline">Retired</Badge>}
                      {shareState(label)}
                    </TableCell>
                    <TableCell className="space-x-1 whitespace-nowrap">
                      {label.is_active && label.share_status === "none" && (
                        <Button size="sm" variant="outline" onClick={() => act(() => cryptoForensicsService.shareLabel(label.id), "Proposed for the global registry")}>
                          <Share2 className="h-3.5 w-3.5 mr-1" /> Share
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          act(
                            () => cryptoForensicsService.updateLabel(label.id, { is_active: !label.is_active }),
                            label.is_active ? "Label retired" : "Label restored",
                          )
                        }
                      >
                        {label.is_active ? "Retire" : "Restore"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
