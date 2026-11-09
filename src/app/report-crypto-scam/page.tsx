import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/landing-page/Navbar";
import Footer from "@/components/landing-page/Footer";
import ReportForm from "./ReportForm";

export const metadata: Metadata = {
  title: "Report a crypto scam | DeepSense",
  description:
    "Report a scammer's crypto wallet. Confirmed wallets are flagged to the banks, exchanges and payment firms that use DeepSense, so they can stop the next payment.",
};

export default function ReportCryptoScamPage() {
  return (
    <div className="min-h-screen bg-white font-manrope">
      <Navbar />
      <main className="pt-40 pb-24 px-6">
        <div className="max-w-3xl mx-auto space-y-10">
          <header className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-violet-700">Report a crypto scam</p>
            <h1 className="text-4xl md:text-5xl font-black uppercase italic tracking-tighter leading-none">Help stop the next payment.</h1>
            <p className="text-zinc-600 font-inter">
              Tell us the wallet address you were asked to pay. Our analysts review every report, and wallets they confirm are flagged to the
              banks, exchanges and payment firms that use DeepSense, so other people are warned before they send money.
            </p>
            <p className="text-sm text-zinc-500 font-inter">
              We cannot recover funds. Report the scam to the police and to your bank or exchange straight away, and be wary of anyone who
              contacts you offering to get your money back for a fee: that is a common follow-up scam.{" "}
              <Link href="/resources/crypto-scams" className="text-violet-700 underline">
                How these scams work
              </Link>
              .
            </p>
          </header>
          <ReportForm />
        </div>
      </main>
      <Footer />
    </div>
  );
}
