import React from "react";
import { FileSearch, Fingerprint, ShieldCheck, Workflow } from "lucide-react";

// What fraud teams get on day one. Customer names and quotes are only shown here with written permission.
const POINTS = [
  {
    icon: ShieldCheck,
    title: "Explainable decisions",
    body: "Every allow, review or block comes with the rules and signals behind it, so analysts and auditors can see why.",
  },
  {
    icon: Fingerprint,
    title: "Device and behaviour signals",
    body: "A browser collector fingerprints devices, flags bots and emulators, and, with consent, scores typing and mouse behaviour.",
  },
  {
    icon: Workflow,
    title: "From alert to report",
    body: "Alerts, cases, investigations and regulatory report drafts in one place, with a full audit trail.",
  },
  {
    icon: FileSearch,
    title: "Test before you enforce",
    body: "A sandbox runtime and rule simulations let you measure a change on past traffic before it touches customers.",
  },
];

export default function TrustedBy() {
  return (
    <section className="py-24 px-6 md:px-24 bg-white border-y border-gray-100 overflow-hidden">
      <div className="max-w-[1440px] mx-auto flex flex-col items-center">
        <div className="flex flex-col gap-6 mb-16 text-center max-w-[800px]">
          <span className="text-zinc-500 font-inter text-[13px] font-bold uppercase tracking-[0.2em]">Built for fraud teams</span>
          <h2 className="text-4xl md:text-5xl font-bold font-manrope text-neutral-900 tracking-tight">
            What your team gets <span className="text-neutral-900/40">on day one</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-[1100px]">
          {POINTS.map(({ icon: Icon, title, body }) => (
            <div key={title} className="p-10 rounded-[40px] bg-zinc-50 border border-zinc-100 flex flex-col gap-4">
              <Icon className="w-9 h-9 text-brand-lime" />
              <h3 className="text-xl font-bold font-manrope text-neutral-900">{title}</h3>
              <p className="text-base font-inter text-zinc-600 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
