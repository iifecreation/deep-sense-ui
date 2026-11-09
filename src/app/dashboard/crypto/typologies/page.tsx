"use client";

import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { LoadErrorCard } from "@/components/common/LoadErrorCard";
import { CARD_TITLE, CryptoHeader } from "@/components/crypto/CryptoShared";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { cryptoForensicsService, humanize } from "@/services/crypto-forensics.service";

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">{title}</p>
      <ul className="list-disc pl-5 text-sm space-y-0.5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export default function CryptoTypologiesPage() {
  const typologies = useAsyncResource(() => cryptoForensicsService.typologies(), "crypto-typologies", { label: "typologies" });
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (typologies.data ?? []).filter(
      (t) => !q || t.name.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q) || t.key.includes(q),
    );
  }, [typologies.data, query]);

  return (
    <div className="space-y-6 pb-10">
      <CryptoHeader
        title="Scam typologies"
        description="How each crypto scam works, its warning signs, how it shows up on-chain, which detectors catch it and what to do."
      />
      <Input aria-label="Search typologies" placeholder="Search, e.g. drainer, ATM, mule" value={query} onChange={(e) => setQuery(e.target.value)} className="max-w-md" />
      {typologies.isError && <LoadErrorCard error={typologies.error} what="typologies" onRetry={typologies.refetch} />}
      <div className="grid gap-4 xl:grid-cols-2" data-testid="crypto-typologies">
        {shown.map((t) => (
          <Card key={t.key} className="rounded-3xl" id={t.key}>
            <CardHeader>
              <CardTitle className={CARD_TITLE}>{t.name}</CardTitle>
              <CardDescription>{t.summary}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <List title="Warning signs" items={t.behavioural_red_flags} />
              <List title="On-chain indicators" items={t.on_chain_indicators} />
              <List title="What to do" items={t.recommended_actions} />
              <div className="flex flex-wrap gap-1">
                {t.detectors.map((d) => (
                  <Badge key={d} variant="outline" className="rounded-full text-[10px]">
                    detector: {humanize(d)}
                  </Badge>
                ))}
              </div>
              {t.sar_key_term && (
                <p className="text-xs">
                  SAR key term: <code className="font-bold">{t.sar_key_term}</code>
                </p>
              )}
              {t.references.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {t.references.map((ref) => (
                    <a key={ref} href={ref} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-700 hover:underline inline-flex items-center gap-1">
                      <ExternalLink className="h-3 w-3" /> {new URL(ref).hostname.replace(/^www\./, "")}
                    </a>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
