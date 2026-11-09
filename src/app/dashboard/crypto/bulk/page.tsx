"use client";

import { useState } from "react";
import { Download, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { AddressLink, CARD_TITLE, CryptoHeader, RiskBadge, useCryptoReference } from "@/components/crypto/CryptoShared";
import { cryptoForensicsService, humanize } from "@/services/crypto-forensics.service";
import { describeError } from "@/services/verification-flows.service";

const MAX_ROWS = 1000;
const BATCH = 50;

interface Row {
  line: number;
  chain: string;
  address: string;
  reference: string;
}

interface Result extends Row {
  status: "screened" | "error";
  risk_band?: string;
  risk_score?: number;
  typologies?: string[];
  error?: string;
}

// Same format rules as the API (app/services/crypto_forensics/chains.py), so a malformed row
// is reported here instead of failing the batch it is sent in.
const EVM = /^0x[0-9a-fA-F]{40}$/;
const BTC_BASE58 = /^[13][1-9A-HJ-NP-Za-km-z]{25,34}$/;
const BTC_BECH32 = /^bc1[02-9ac-hj-np-z]{11,71}$/;
const TRON = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;

/** `family` is the chain's address family from GET /crypto/reference: "utxo", "tron" or "evm". */
function isValidAddress(family: string, address: string): boolean {
  if (family === "utxo") return BTC_BASE58.test(address) || BTC_BECH32.test(address.toLowerCase());
  if (family === "tron") return TRON.test(address);
  return EVM.test(address);
}

/** Parses "chain,address[,reference]" lines; a header row and blank lines are skipped. */
function parseRows(text: string, families: Map<string, string>): { rows: Row[]; invalid: Result[]; problems: string[] } {
  const rows: Row[] = [];
  const invalid: Result[] = [];
  const problems: string[] = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (!line) return;
    const cells = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    if (index === 0 && cells.some((c) => c.toLowerCase() === "address")) return;
    const [chain = "", address = "", reference = ""] = cells;
    const family = families.get(chain.toLowerCase());
    if (!family) {
      problems.push(`Line ${index + 1}: unknown chain "${chain}"`);
      return;
    }
    const row = { line: index + 1, chain: chain.toLowerCase(), address, reference };
    if (!isValidAddress(family, address)) {
      invalid.push({ ...row, status: "error", error: `Not a valid ${humanize(row.chain)} address` });
      return;
    }
    rows.push(row);
  });
  return { rows: rows.slice(0, MAX_ROWS), invalid: invalid.slice(0, MAX_ROWS), problems };
}

function toCsv(results: Result[]): string {
  const escape = (v: string | number | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = ["chain", "address", "reference", "status", "risk_band", "risk_score", "typologies", "error"];
  return [
    header.join(","),
    ...results.map((r) =>
      [r.chain, r.address, r.reference, r.status, r.risk_band, r.risk_score, (r.typologies ?? []).join(" "), r.error].map(escape).join(","),
    ),
  ].join("\n");
}

export default function CryptoBulkScreeningPage() {
  const reference = useCryptoReference();
  const [text, setText] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);

  const loadFile = async (file: File) => setText(await file.text());

  const run = async () => {
    if (!reference.data) {
      toast.error("Supported chains could not be loaded. Reload the page and try again.");
      return;
    }
    const families = new Map(reference.data.chains.map((c) => [c.key, c.family]));
    const { rows, invalid, problems } = parseRows(text, families);
    problems.slice(0, 5).forEach((p) => toast.warning(p));
    if (!rows.length) {
      setResults(invalid);
      toast.error(invalid.length ? "No valid addresses to screen" : "No valid rows. Use: chain,address,reference");
      return;
    }
    setRunning(true);
    setResults([...invalid]);
    setProgress(0);
    const done: Result[] = [...invalid];
    for (let start = 0; start < rows.length; start += BATCH) {
      const chunk = rows.slice(start, start + BATCH);
      try {
        const screened = await cryptoForensicsService.screenBatch(chunk.map((r) => ({ chain: r.chain, address: r.address, reference: r.reference || null })));
        chunk.forEach((row, i) =>
          done.push({ ...row, status: "screened", risk_band: screened[i]?.risk_band, risk_score: screened[i]?.risk_score, typologies: screened[i]?.typologies ?? [] }),
        );
      } catch (cause) {
        // A failed batch (for example one address the API still rejects): retry row by row so the rest get screened.
        for (const row of chunk) {
          try {
            const [one] = await cryptoForensicsService.screenBatch([{ chain: row.chain, address: row.address, reference: row.reference || null }]);
            done.push({ ...row, status: "screened", risk_band: one.risk_band, risk_score: one.risk_score, typologies: one.typologies ?? [] });
          } catch (rowCause) {
            done.push({ ...row, status: "error", error: describeError(rowCause, describeError(cause, "Screening failed")) });
          }
        }
      }
      setResults([...done]);
      setProgress(Math.round((Math.min(start + BATCH, rows.length) / rows.length) * 100));
    }
    setRunning(false);
    toast.success(`Screened ${done.filter((r) => r.status === "screened").length} of ${rows.length + invalid.length} wallets`);
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(results)], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `crypto-screening-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const risky = results.filter((r) => r.risk_band === "high" || r.risk_band === "severe").length;

  return (
    <div className="space-y-6 pb-10">
      <CryptoHeader title="Bulk screening" description={`Screen up to ${MAX_ROWS} wallets at once, for example your customers' withdrawal addresses.`} />
      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle className={CARD_TITLE}>Wallets to screen</CardTitle>
          <CardDescription>
            One wallet per line: <code>chain,address,reference</code>. Chains: {reference.data ? reference.data.chains.map((c) => c.key).join(", ") : "loading…"}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            aria-label="Wallets CSV"
            rows={8}
            className="font-mono text-xs"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"chain,address,reference\nethereum,0x…,cust-1001\nbitcoin,bc1q…,cust-1002"}
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex">
              <input type="file" accept=".csv,text/csv,text/plain" className="hidden" onChange={(e) => e.target.files?.[0] && loadFile(e.target.files[0])} aria-label="Upload CSV" />
              <span className="inline-flex items-center rounded-full border px-4 py-2 text-sm cursor-pointer hover:bg-neutral-50">
                <Upload className="h-4 w-4 mr-1" /> Load CSV file
              </span>
            </label>
            <Button onClick={run} disabled={running || !text.trim() || !reference.data} className="rounded-full" data-testid="crypto-bulk-run">
              {running ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : null}
              Screen wallets
            </Button>
            {results.length > 0 && !running && (
              <Button variant="outline" onClick={download} className="rounded-full">
                <Download className="h-4 w-4 mr-1" /> Download results
              </Button>
            )}
          </div>
          {running && <Progress value={progress} />}
        </CardContent>
      </Card>

      {results.length > 0 && (
        <Card className="rounded-3xl">
          <CardHeader>
            <CardTitle className={CARD_TITLE}>Results</CardTitle>
            <CardDescription>
              {results.length} wallet(s) · {risky} high or severe risk
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table data-testid="crypto-bulk-results">
              <TableHeader>
                <TableRow>
                  <TableHead>Line</TableHead>
                  <TableHead>Wallet</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Risk</TableHead>
                  <TableHead>Typologies</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...results]
                  .sort((a, b) => (b.risk_score ?? -1) - (a.risk_score ?? -1))
                  .map((r) => (
                    <TableRow key={`${r.line}-${r.address}`}>
                      <TableCell className="text-xs">{r.line}</TableCell>
                      <TableCell>
                        <AddressLink chain={r.chain} address={r.address} />
                      </TableCell>
                      <TableCell className="text-xs">{r.reference || "—"}</TableCell>
                      <TableCell>
                        {r.status === "screened" && r.risk_band ? <RiskBadge band={r.risk_band} score={r.risk_score} /> : <span className="text-xs text-red-600">{r.error}</span>}
                      </TableCell>
                      <TableCell className="text-xs">{(r.typologies ?? []).map(humanize).join(", ") || "—"}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
