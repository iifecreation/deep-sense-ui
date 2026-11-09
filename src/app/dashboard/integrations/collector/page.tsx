"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Ban, Check, Copy, Fingerprint, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { LoadErrorCard } from "@/components/common/LoadErrorCard";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { getRuntimeApiUrl } from "@/lib/runtime-environment";
import { deviceCollectorService, type CollectorSessionRead, type SiteKeyRead } from "@/services/device-collector.service";
import { describeError } from "@/services/verification-flows.service";

const humanize = (value: string) => value.replace(/_/g, " ");

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          toast.error("Copy failed: select the text and copy it manually");
        }
      }}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
    </Button>
  );
}

function snippet(key: SiteKeyRead, scriptUrl: string, apiBase: string) {
  return `<script src="${scriptUrl}"></script>
<script>
  DeepSense.init({
    siteKey: "${key.public_key}",
    apiBase: "${apiBase}",
    externalSessionId: "<your session or checkout id>",
    consent: true // only once the visitor has accepted behavioural analytics
  }).then(function (session) {
    // Send session.sessionId with your login or checkout request.
  });
</script>`;
}

function EnvironmentBadges({ session }: { session: CollectorSessionRead }) {
  const env = session.environment;
  const flags = [env.automation && "automation", env.emulator && "emulator", env.virtual_machine && "virtual machine"].filter(Boolean);
  if (!flags.length) return <span className="text-xs text-muted-foreground">None</span>;
  return (
    <div className="flex flex-wrap gap-1" title={env.reasons.map(humanize).join(", ")}>
      {flags.map((flag) => (
        <Badge key={String(flag)} className="rounded-full bg-red-50 text-red-700 border-red-200 text-[10px] uppercase">
          {String(flag)}
        </Badge>
      ))}
    </div>
  );
}

export default function DeviceCollectorPage() {
  const keys = useAsyncResource(() => deviceCollectorService.siteKeys(), "collector-site-keys", { label: "site keys" });
  const sessions = useAsyncResource(() => deviceCollectorService.sessions({ limit: 25 }), "collector-sessions", {
    label: "collector sessions",
  });
  const [name, setName] = useState("");
  const [origins, setOrigins] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const active = keys.data?.find((k) => k.status === "active") ?? null;
  const install = useMemo(() => {
    if (!active || typeof window === "undefined") return null;
    let apiBase = "";
    try {
      apiBase = `${getRuntimeApiUrl()}/api/v1`;
    } catch {
      apiBase = "<your DeepSense API URL>/api/v1";
    }
    return snippet(active, `${window.location.origin}/sdk/v1/collector.js`, apiBase);
  }, [active]);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    const list = origins
      .split(/[\s,]+/)
      .map((o) => o.trim())
      .filter(Boolean);
    setBusy("create");
    try {
      await deviceCollectorService.createSiteKey(name.trim(), list);
      toast.success("Site key created");
      setName("");
      setOrigins("");
      await keys.refetch();
    } catch (cause) {
      toast.error(describeError(cause, "Could not create the site key"));
    } finally {
      setBusy(null);
    }
  };

  const revoke = async (key: SiteKeyRead) => {
    setBusy(`revoke-${key.id}`);
    try {
      await deviceCollectorService.revokeSiteKey(key.id);
      toast.success("Site key revoked: pages using it stop reporting");
      await keys.refetch();
    } catch (cause) {
      toast.error(describeError(cause, "Could not revoke the site key"));
    } finally {
      setBusy(null);
    }
  };

  const score = async (session: CollectorSessionRead) => {
    setBusy(`score-${session.session_id}`);
    try {
      await deviceCollectorService.scoreSession(session.session_id);
      await sessions.refetch();
    } catch (cause) {
      toast.error(describeError(cause, "Could not score the session"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="space-y-2">
        <Link href="/dashboard/integrations" className="text-sm text-indigo-700 inline-flex items-center gap-1 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Integrations
        </Link>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Fingerprint className="h-7 w-7 text-indigo-500" /> Device &amp; behaviour collector
        </h1>
        <p className="text-sm text-muted-foreground max-w-3xl">
          Add the collector script to your login, sign-up and checkout pages. It fingerprints each device into your{" "}
          <Link href="/dashboard/devices" className="text-indigo-700 hover:underline">
            device registry
          </Link>
          , flags automation and emulators, and, with the visitor&apos;s consent, reports typing rhythm and mouse movement
          (never what is typed). Your server then scores the session before approving the login or payment.
        </p>
      </div>

      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle className="text-base font-bold">Create a site key</CardTitle>
          <CardDescription>
            Site keys are public: they can only report data, and only from the origins you list. Organisation admins only.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={create} className="grid gap-4 lg:grid-cols-3" data-testid="collector-key-form">
            <div className="space-y-1.5">
              <Label htmlFor="key-name">Name</Label>
              <Input id="key-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Web checkout" required minLength={2} />
            </div>
            <div className="space-y-1.5 lg:col-span-2">
              <Label htmlFor="key-origins">Allowed origins</Label>
              <Textarea
                id="key-origins"
                rows={2}
                value={origins}
                onChange={(e) => setOrigins(e.target.value)}
                placeholder={"https://shop.example.com\nhttps://www.example.com"}
                required
              />
            </div>
            <div className="lg:col-span-3">
              <Button type="submit" disabled={busy === "create"} className="rounded-full">
                {busy === "create" && <Loader2 className="h-4 w-4 mr-1 animate-spin" />} Create site key
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle className="text-base font-bold">Site keys</CardTitle>
        </CardHeader>
        <CardContent>
          {keys.isError && <LoadErrorCard error={keys.error} what="site keys" onRetry={keys.refetch} />}
          {keys.data?.length === 0 && <p className="text-sm text-muted-foreground">No site keys yet.</p>}
          {keys.data && keys.data.length > 0 && (
            <Table data-testid="collector-keys">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Site key</TableHead>
                  <TableHead>Origins</TableHead>
                  <TableHead>Last used</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {keys.data.map((key) => (
                  <TableRow key={key.id} className={key.status === "active" ? "" : "opacity-50"}>
                    <TableCell className="text-sm font-medium">{key.name}</TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      {key.public_key} <CopyButton text={key.public_key} label="Copy site key" />
                    </TableCell>
                    <TableCell className="text-xs">{key.allowed_origins.join(", ")}</TableCell>
                    <TableCell className="text-xs">{key.last_used_at ? new Date(key.last_used_at).toLocaleString() : "Never"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px] uppercase">
                        {key.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {key.status === "active" && (
                        <Button size="sm" variant="ghost" onClick={() => revoke(key)} disabled={busy !== null} aria-label="Revoke site key">
                          <Ban className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {install && (
        <Card className="rounded-3xl">
          <CardHeader>
            <CardTitle className="text-base font-bold">Install</CardTitle>
            <CardDescription>
              Paste this before <code>&lt;/body&gt;</code>. Set <code>consent: true</code> only after the visitor accepts behavioural
              analytics; without it only the device is reported. Then score the session from your server with{" "}
              <code>POST /collector/sessions/&#123;sessionId&#125;/score</code> and pass the returned <code>device_id</code> with the
              transaction.
            </CardDescription>
          </CardHeader>
          <CardContent className="relative">
            <pre className="rounded-2xl bg-neutral-950 text-neutral-100 text-xs p-4 overflow-x-auto" data-testid="collector-snippet">
              {install}
            </pre>
            <div className="absolute top-8 right-8">
              <CopyButton text={install} label="Copy install snippet" />
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="rounded-3xl">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold">Recent sessions</CardTitle>
            <CardDescription>Use this to confirm your pages are reporting.</CardDescription>
          </div>
          <Button size="sm" variant="outline" onClick={() => sessions.refetch()} aria-label="Refresh sessions">
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </CardHeader>
        <CardContent>
          {sessions.isError && <LoadErrorCard error={sessions.error} what="collector sessions" onRetry={sessions.refetch} />}
          {sessions.data?.items.length === 0 && <p className="text-sm text-muted-foreground">No sessions reported yet.</p>}
          {sessions.data && sessions.data.items.length > 0 && (
            <Table data-testid="collector-sessions">
              <TableHeader>
                <TableRow>
                  <TableHead>Started</TableHead>
                  <TableHead>Your session id</TableHead>
                  <TableHead>Device</TableHead>
                  <TableHead>Environment</TableHead>
                  <TableHead>Events</TableHead>
                  <TableHead>Behaviour</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.data.items.map((session) => (
                  <TableRow key={session.session_id}>
                    <TableCell className="text-xs whitespace-nowrap">{new Date(session.started_at).toLocaleString()}</TableCell>
                    <TableCell className="text-xs font-mono">{session.external_session_id ?? "—"}</TableCell>
                    <TableCell className="text-xs">
                      {session.device_id ? (
                        <Link href={`/dashboard/devices/${session.device_id}`} className="text-indigo-700 hover:underline font-mono">
                          {session.device_id.slice(0, 8)}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <EnvironmentBadges session={session} />
                    </TableCell>
                    <TableCell className="text-xs">{session.behavior_consent ? session.events_count : "No consent"}</TableCell>
                    <TableCell className="text-xs">
                      {session.behavior ? (
                        <span title={session.behavior.reason_codes.map(humanize).join(", ")}>
                          Risk {Math.round(session.behavior.risk_score * 100)} · bot {Math.round(session.behavior.bot_probability * 100)}%
                        </span>
                      ) : session.ended_at ? (
                        "—"
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => score(session)} disabled={busy !== null}>
                          {busy === `score-${session.session_id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Score now"}
                        </Button>
                      )}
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
