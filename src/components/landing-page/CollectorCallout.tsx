import Link from "next/link";

/** How to start collecting device and behaviour signals today (matches /sdk/v1/collector.js). */
export default function CollectorCallout() {
  return (
    <section className="py-24 px-6 md:px-12 lg:px-24 bg-neutral-900 text-white" data-testid="collector-callout">
      <div className="max-w-[1100px] mx-auto grid gap-12 lg:grid-cols-2 items-center">
        <div className="space-y-5">
          <span className="text-brand-lime text-[11px] font-bold uppercase tracking-widest">Start in minutes</span>
          <h2 className="text-3xl md:text-5xl font-black uppercase italic tracking-tight">Add one script to your pages.</h2>
          <p className="text-zinc-400 font-inter leading-relaxed">
            The DeepSense collector fingerprints each device into your registry, flags bots, emulators and virtual machines and, with the
            visitor&apos;s consent, measures typing rhythm and mouse movement. It never records what is typed. Your server scores the session at
            login or checkout and passes the device on with the transaction.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/request-demo" className="px-6 py-3 bg-brand-lime text-neutral-900 rounded-full font-bold text-sm">
              Request a demo
            </Link>
            <Link href="/login" className="px-6 py-3 border border-white/20 rounded-full font-bold text-sm">
              Get a site key
            </Link>
          </div>
        </div>
        <pre className="rounded-3xl bg-black/60 border border-white/10 p-6 text-xs text-zinc-200 overflow-x-auto">
{`<script src="/sdk/v1/collector.js"></script>
<script>
  DeepSense.init({
    siteKey: "dspk_…",
    apiBase: "https://<your API host>/api/v1",
    consent: true
  }).then(function (s) {
    // send s.sessionId with your login or checkout
  });
</script>`}
        </pre>
      </div>
    </section>
  );
}
