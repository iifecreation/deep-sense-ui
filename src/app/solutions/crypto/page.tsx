"use client";

import React from "react";
import Link from "next/link";
import {
  Ban,
  BookOpen,
  CheckCircle2,
  FileCode2,
  Handshake,
  Megaphone,
  Network,
  ScanSearch,
  ShieldAlert,
  Waypoints,
  Workflow,
} from "lucide-react";
import Navbar from "@/components/landing-page/Navbar";
import Footer from "@/components/landing-page/Footer";

const CAPABILITIES = [
  {
    title: "Explainable wallet screening",
    body: "Screen a destination before releasing a withdrawal. One call returns a 0–100 score, a recommended action (block, hold, review or allow) and an itemised list of every point, ready for your audit file.",
    icon: <ScanSearch />,
  },
  {
    title: "Sanctioned wallets, built in",
    body: "Addresses that OFAC lists as “Digital Currency Address” identifiers are flagged automatically from the sanctions lists DeepSense already keeps in sync.",
    icon: <Ban />,
  },
  {
    title: "Scam patterns on-chain",
    body: "Eleven documented detectors catch drainer approvals, address poisoning, growing pig-butchering deposits, mule pass-through, collection wallets, peel chains, Ponzi payouts and crypto-ATM structuring — each with its evidence.",
    icon: <ShieldAlert />,
  },
  {
    title: "Fund tracing",
    body: "Follow funds forward or backward hop by hop until they reach an exchange, bridge or mixer, and see exactly how much arrived at each cash-out point you can ask to freeze.",
    icon: <Waypoints />,
  },
  {
    title: "Token and contract checks",
    body: "Read a token's deployed code for the owner powers behind rug pulls and unsellable tokens: minting, blacklisting, pausing, fee changes, withdrawals and upgrades.",
    icon: <FileCode2 />,
  },
  {
    title: "Victim reports and labels",
    body: "Record what scammed customers tell you. Confirmed reports label the scammer's wallets for every future screening, and you choose what to share with other institutions.",
    icon: <Megaphone />,
  },
  {
    title: "Deconfliction",
    body: "See when other institutions are investigating the same wallet and ask to coordinate. Neither side learns who the other is until the request is accepted.",
    icon: <Handshake />,
  },
  {
    title: "Travel Rule integration",
    body: "Every Travel Rule transfer screens its counterparty wallet automatically, so a withdrawal to a known scam or sanctioned address is caught where it is created.",
    icon: <Workflow />,
  },
];

const TYPOLOGIES = [
  "Pig butchering",
  "Romance",
  "Fake investment platforms",
  "Rug pulls",
  "Ponzi schemes",
  "Advance fee",
  "Pump and dump",
  "Phishing",
  "Wallet drainers",
  "Address poisoning",
  "Cloud mining",
  "Tech and bank support",
  "Impersonation",
  "Extortion",
  "Money mules",
  "Crypto ATM scams",
];

const CHAINS = ["Bitcoin", "Ethereum", "BNB Smart Chain", "Polygon", "Arbitrum", "OP Mainnet", "Base", "Avalanche C-Chain", "Tron (labels and screening)"];

export default function CryptoSolutionPage() {
  return (
    <div className="min-h-screen bg-white font-manrope text-neutral-900">
      <Navbar />

      <main>
        <section className="pt-48 pb-24 px-8 overflow-hidden relative">
          <div className="absolute top-0 right-0 -z-10 w-[700px] h-[700px] bg-violet-50 rounded-full blur-[140px] opacity-60 translate-x-1/4 -translate-y-1/4" />
          <div className="max-w-[1440px] mx-auto text-center flex flex-col items-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-neutral-900 rounded-full text-brand-lime text-[11px] font-extrabold uppercase tracking-widest mb-8 shadow-2xl">
              <Network className="w-3.5 h-3.5" />
              <span>Crypto scam detection &amp; forensics</span>
            </div>
            <h1 className="text-6xl md:text-8xl font-black leading-[1.05] mb-8 tracking-tighter max-w-5xl uppercase italic">
              Stop the payment <br />
              <span className="text-violet-600">before it&apos;s gone.</span>
            </h1>
            <p className="text-xl md:text-2xl text-zinc-500 font-inter leading-relaxed max-w-4xl mb-12">
              Crypto transfers settle in seconds and can&apos;t be reversed. DeepSense screens the wallet your customer is about to pay,
              explains every risk signal, and gives your investigators the tools to trace funds and work with other institutions.
            </p>
            <div className="flex flex-col sm:flex-row gap-5 font-bold">
              <Link href="/request-demo" className="px-12 py-6 bg-neutral-900 text-white rounded-full shadow-2xl hover:scale-105 transition-all text-lg tracking-tighter uppercase">
                Request a demo
              </Link>
              <Link href="/resources/crypto-scams" className="px-12 py-6 bg-white border-2 border-neutral-200 text-neutral-900 rounded-full hover:bg-zinc-50 transition-all text-lg tracking-tighter uppercase">
                Crypto scam guide
              </Link>
            </div>
          </div>
        </section>

        <section className="py-24 bg-zinc-50 px-8 rounded-[64px] mx-4 border border-zinc-100">
          <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-4xl md:text-5xl font-bold mb-8 tracking-tight uppercase italic leading-[1.1]">Why crypto scams are different</h2>
              <div className="space-y-4">
                {[
                  "Transfers are irreversible: prevention has to happen before the payment.",
                  "Scams run across borders, apps and chains, often from organised compounds.",
                  "Most victims are groomed for weeks, so the warning signs are behavioural, not one transaction.",
                  "The same collection and cash-out wallets serve many scams — shared intelligence matters.",
                ].map((item) => (
                  <div key={item} className="flex gap-4 items-center">
                    <div className="w-1.5 h-10 bg-violet-600 rounded-full shrink-0" />
                    <span className="text-sm font-bold uppercase tracking-tight">{item}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="p-12 bg-neutral-900 text-white rounded-[48px] shadow-2xl">
              <h3 className="text-2xl font-bold uppercase italic tracking-tighter mb-6">What the regulators say</h3>
              <ul className="space-y-4 text-sm text-zinc-300 font-inter leading-relaxed">
                <li>
                  FinCEN&apos;s 2023 alert on “pig butchering” lists red flags for relationship investment scams and asks institutions
                  to use the key term <b className="text-white">FIN-2023-PIGBUTCHERING</b> in SARs.
                </li>
                <li>
                  FinCEN&apos;s 2025 notice on crypto kiosks flags deposits just under limits and many kiosks paying one address.
                </li>
                <li>FATF&apos;s virtual-asset red-flag indicators cover anonymity tools, rapid in-and-out flows and unexplained transaction patterns.</li>
                <li>The FBI&apos;s IC3 reported about $9.3 billion in crypto-related losses in 2024, with people over 60 hit hardest.</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="py-32 px-8">
          <div className="max-w-[1440px] mx-auto">
            <h2 className="text-5xl font-bold mb-6 tracking-tight uppercase italic text-center">What you get</h2>
            <p className="text-xl text-zinc-500 max-w-3xl mx-auto mb-20 text-center font-inter">
              One module, built into the same platform as your KYC, sanctions screening, cases and Travel Rule.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              {CAPABILITIES.map((item) => (
                <div key={item.title} className="p-10 bg-white border border-zinc-100 rounded-[40px] shadow-sm hover:shadow-xl transition-all">
                  <div className="w-12 h-12 bg-neutral-900 text-brand-lime rounded-2xl flex items-center justify-center mb-6">
                    {React.cloneElement(item.icon as React.ReactElement<{ className?: string }>, { className: "w-5 h-5" })}
                  </div>
                  <h3 className="text-xl font-bold mb-3 uppercase tracking-tighter leading-tight">{item.title}</h3>
                  <p className="text-zinc-500 font-inter leading-relaxed text-sm">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-24 px-8 bg-neutral-900 text-white mx-4 rounded-[64px]">
          <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16">
            <div>
              <h2 className="text-4xl font-bold uppercase italic tracking-tight mb-6">16 scam typologies</h2>
              <p className="text-zinc-400 font-inter mb-8">
                Every screening, report and investigation uses the same library: how each scam works, its warning signs, how it
                shows up on-chain and what to do about it.
              </p>
              <div className="flex flex-wrap gap-2">
                {TYPOLOGIES.map((t) => (
                  <span key={t} className="px-3 py-1 rounded-full border border-white/15 text-xs font-bold uppercase tracking-wide">
                    {t}
                  </span>
                ))}
              </div>
              <Link href="/resources/crypto-scams" className="inline-flex items-center gap-2 mt-8 text-brand-lime font-bold uppercase text-sm">
                <BookOpen className="w-4 h-4" /> Read the guide
              </Link>
            </div>
            <div>
              <h2 className="text-4xl font-bold uppercase italic tracking-tight mb-6">Chains</h2>
              <ul className="space-y-3">
                {CHAINS.map((c) => (
                  <li key={c} className="flex items-center gap-3 text-sm">
                    <CheckCircle2 className="w-5 h-5 text-brand-lime shrink-0" /> {c}
                  </li>
                ))}
              </ul>
              <p className="text-zinc-500 text-xs font-inter mt-6">
                On-chain data comes from Blockstream Esplora (Bitcoin) and Etherscan (EVM chains) using your own API keys. Without
                a data source, screening still uses labels, sanctions and victim reports.
              </p>
            </div>
          </div>
        </section>

        <section className="py-32 px-8">
          <div className="max-w-[1000px] mx-auto">
            <h2 className="text-4xl font-bold mb-10 uppercase italic text-center">Built for regulated institutions</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {[
                ["Explainable", "Every point in a score has a written reason and evidence: no black-box verdicts."],
                ["Private by default", "Your labels, reports and investigations stay yours. Sharing is opt-in and anonymised."],
                ["Audited", "Screenings, label changes, report views and contact requests are written to the audit log."],
                ["Personal data protected", "Victim narratives are encrypted and only shown to authorised staff, with each view logged."],
              ].map(([title, body]) => (
                <div key={title} className="p-8 rounded-[32px] border border-zinc-200">
                  <h3 className="font-bold uppercase tracking-tight mb-2">{title}</h3>
                  <p className="text-sm text-zinc-500 font-inter">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="pt-8 pb-40 px-8 flex flex-col items-center text-center">
          <div className="max-w-[1100px] w-full mx-auto bg-neutral-900 rounded-[64px] p-16 md:p-24 text-white">
            <h2 className="text-5xl md:text-6xl font-bold mb-8 tracking-tight leading-[1.1] uppercase italic">
              Protect customers <br />
              <span className="text-brand-lime">at the moment of payment.</span>
            </h2>
            <p className="text-zinc-400 text-lg mb-12 max-w-3xl mx-auto leading-relaxed font-inter">
              See wallet screening, scam detection and fund tracing on your own data.
            </p>
            <Link href="/request-demo" className="inline-block px-14 py-6 bg-white text-neutral-900 rounded-full hover:bg-violet-600 hover:text-white transition-all text-xl tracking-tighter uppercase font-bold">
              Request a demo
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
