"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";

interface Option {
  key: string;
  name: string;
}

interface Options {
  chains: Option[];
  typologies: Option[];
  contact_channels: string[];
}

interface TurnstileApi {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
const humanize = (v: string) => v.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
const FIELD = "w-full rounded-2xl border border-zinc-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500";

async function readError(response: Response): Promise<string> {
  try {
    const body = await response.json();
    return body?.message || "Something went wrong. Please try again.";
  } catch {
    return "Something went wrong. Please try again.";
  }
}

export default function ReportForm() {
  const [options, setOptions] = useState<Options | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [addresses, setAddresses] = useState([{ chain: "ethereum", address: "" }]);
  const [form, setForm] = useState({
    typology: "",
    tx: "",
    contact_channel: "",
    loss_amount: "",
    loss_currency: "USD",
    country: "",
    description: "",
    email: "",
    consent: false,
    website: "",
  });
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const widget = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/public/crypto-reports/options")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: Options) => {
        if (!active) return;
        setOptions(data);
        setForm((f) => ({ ...f, typology: f.typology || data.typologies[0]?.key || "" }));
      })
      .catch(() => active && setLoadError(true));
    return () => {
      active = false;
    };
  }, []);

  const renderWidget = useCallback(() => {
    if (!SITE_KEY || !widget.current || !window.turnstile || widgetId.current) return;
    widgetId.current = window.turnstile.render(widget.current, {
      sitekey: SITE_KEY,
      callback: (value: string) => setToken(value),
      "expired-callback": () => setToken(null),
      "error-callback": () => setToken(null),
    });
  }, []);

  useEffect(() => {
    renderWidget();
  }, [renderWidget, options]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (SITE_KEY && !token) {
      setError("Please complete the human check.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/v1/public/crypto-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          captcha_token: token,
          typology: form.typology,
          addresses: addresses.filter((a) => a.address.trim()).map((a) => ({ chain: a.chain, address: a.address.trim() })),
          tx_hashes: form.tx.split(/[\s,]+/).filter(Boolean).slice(0, 10),
          contact_channel: form.contact_channel || null,
          loss_amount: form.loss_amount || null,
          loss_currency: form.loss_amount ? form.loss_currency : null,
          country: form.country || null,
          description: form.description || null,
          email: form.email || null,
          consent: form.consent,
          website: form.website,
        }),
      });
      if (!response.ok) {
        setError(await readError(response));
        if (widgetId.current) window.turnstile?.reset(widgetId.current);
        setToken(null);
        return;
      }
      setReference((await response.json()).reference);
    } catch {
      setError("We couldn't send your report. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (reference) {
    return (
      <div className="p-10 rounded-[32px] border border-emerald-200 bg-emerald-50 space-y-3" data-testid="report-received">
        <CheckCircle2 className="h-8 w-8 text-emerald-600" />
        <h2 className="text-2xl font-black uppercase italic tracking-tight">Report received</h2>
        <p className="text-sm text-zinc-700">
          Your reference is <b className="font-mono">{reference}</b>. Our analysts review every report; wallets we confirm are flagged to banks,
          exchanges and payment firms that use DeepSense, which helps stop the next payment to the scammer.
        </p>
        <p className="text-sm text-zinc-700">
          Also report it to the police and to your bank or exchange straight away. We cannot recover funds or give legal advice.
        </p>
      </div>
    );
  }

  if (loadError) {
    return <p className="text-sm text-red-700">The report form is unavailable right now. Please try again later.</p>;
  }

  return (
    <form onSubmit={submit} className="space-y-6" data-testid="public-report-form">
      {SITE_KEY && (
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onLoad={renderWidget} />
      )}
      <div className="space-y-3">
        <p className="text-sm font-bold uppercase tracking-tight">Scammer&apos;s wallet address(es)</p>
        {addresses.map((item, index) => (
          <div key={index} className="flex flex-col sm:flex-row gap-2">
            <select
              aria-label={`Network ${index + 1}`}
              className={`${FIELD} sm:w-56`}
              value={item.chain}
              onChange={(e) => setAddresses(addresses.map((a, i) => (i === index ? { ...a, chain: e.target.value } : a)))}
            >
              {(options?.chains ?? []).map((c) => (
                <option key={c.key} value={c.key}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              aria-label={`Wallet address ${index + 1}`}
              className={`${FIELD} font-mono`}
              placeholder="0x… / bc1… / T…"
              value={item.address}
              onChange={(e) => setAddresses(addresses.map((a, i) => (i === index ? { ...a, address: e.target.value } : a)))}
              required={index === 0}
            />
            {addresses.length > 1 && (
              <button type="button" aria-label="Remove address" className="px-3 text-zinc-500" onClick={() => setAddresses(addresses.filter((_, i) => i !== index))}>
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
        {addresses.length < 5 && (
          <button type="button" className="text-sm text-violet-700 inline-flex items-center gap-1" onClick={() => setAddresses([...addresses, { chain: "ethereum", address: "" }])}>
            <Plus className="h-4 w-4" /> Add another address
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm">
          <span className="font-bold">What kind of scam?</span>
          <select className={FIELD} value={form.typology} onChange={(e) => setForm({ ...form, typology: e.target.value })} required aria-label="Scam type">
            {(options?.typologies ?? []).map((t) => (
              <option key={t.key} value={t.key}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="font-bold">How did they contact you?</span>
          <select className={FIELD} value={form.contact_channel} onChange={(e) => setForm({ ...form, contact_channel: e.target.value })} aria-label="Contact channel">
            <option value="">Prefer not to say</option>
            {(options?.contact_channels ?? []).map((c) => (
              <option key={c} value={c}>
                {humanize(c)}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="font-bold">Amount lost (optional)</span>
          <div className="flex gap-2">
            <input aria-label="Amount lost" type="number" min="0" step="0.01" className={FIELD} value={form.loss_amount} onChange={(e) => setForm({ ...form, loss_amount: e.target.value })} />
            <input aria-label="Currency" className={`${FIELD} w-24 uppercase`} maxLength={8} value={form.loss_currency} onChange={(e) => setForm({ ...form, loss_currency: e.target.value })} />
          </div>
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="font-bold">Country (2-letter code, optional)</span>
          <input aria-label="Country" className={`${FIELD} uppercase`} maxLength={2} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder="GB" />
        </label>
      </div>

      <label className="block space-y-1.5 text-sm">
        <span className="font-bold">Transaction IDs (optional)</span>
        <input aria-label="Transaction IDs" className={`${FIELD} font-mono`} value={form.tx} onChange={(e) => setForm({ ...form, tx: e.target.value })} placeholder="One or more transaction hashes" />
      </label>
      <label className="block space-y-1.5 text-sm">
        <span className="font-bold">What happened? (optional)</span>
        <textarea aria-label="What happened" rows={5} maxLength={4000} className={FIELD} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </label>
      <label className="block space-y-1.5 text-sm">
        <span className="font-bold">Your email (optional, only to contact you about this report)</span>
        <input aria-label="Email" type="email" className={FIELD} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </label>
      {/* Honeypot: hidden from people, filled in by bots. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />

      <label className="flex gap-3 items-start text-sm">
        <input type="checkbox" className="mt-1" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} required aria-label="Consent" />
        <span>
          I agree that DeepSense may store this report and contact me if I gave an email. My email and story are stored encrypted and seen only
          by DeepSense analysts. If they confirm the scam, only the wallet addresses are shared with member institutions to stop further payments.
        </span>
      </label>

      {SITE_KEY && <div ref={widget} />}
      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
      <button type="submit" disabled={busy || !options} className="rounded-full bg-neutral-900 text-white px-8 py-3 font-bold uppercase text-sm disabled:opacity-50 inline-flex items-center gap-2">
        {busy && <Loader2 className="h-4 w-4 animate-spin" />} Send report
      </button>
    </form>
  );
}
