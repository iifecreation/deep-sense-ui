import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/landing-page/Navbar";
import Footer from "@/components/landing-page/Footer";

export const metadata: Metadata = {
  title: "Crypto scam typologies: how they work and how to spot them | DeepSense",
  description:
    "A practical guide to 16 common crypto scams — pig butchering, drainers, address poisoning, crypto ATM scams and more — with warning signs, on-chain signals and what to do if you've been scammed.",
};

const SCAMS: { name: string; how: string; signs: string[]; onChain: string }[] = [
  {
    name: "Pig butchering",
    how: "A stranger builds a friendship or romance over weeks, then introduces a 'can't-lose' crypto investment on an app they control. Profits are invented; withdrawals need ever-larger 'fees'.",
    signs: ["Contact began with a 'wrong number' message", "Pressure to invest more before a deadline", "Taxes or fees demanded to unlock a balance"],
    onChain: "Payments to the same address that keep growing over weeks.",
  },
  {
    name: "Romance scam",
    how: "A partner met online is never available on video, then needs money urgently for a hospital bill, a flight or a legal problem.",
    signs: ["Excuses to avoid video calls", "Requests to keep the relationship secret", "First-ever crypto or crypto ATM purchase"],
    onChain: "Repeated transfers to a new address that also receives from many strangers.",
  },
  {
    name: "Fake investment platform",
    how: "A polished site or app promises guaranteed returns and lets you withdraw a little at first. Larger withdrawals are blocked, then the site disappears.",
    signs: ["Guaranteed or very high returns", "Withdrawals suddenly 'under review'", "No real company or product behind it"],
    onChain: "Deposit addresses that pay out early, then only collect, then empty into exchanges.",
  },
  {
    name: "Rug pull",
    how: "A new token or DeFi project attracts buyers, then its developers drain the liquidity or dump their coins and vanish.",
    signs: ["Anonymous team, no audit", "Hype on social media", "You can buy but not sell"],
    onChain: "Contracts where the owner can mint, blacklist, pause or change fees; liquidity removed soon after launch.",
  },
  {
    name: "Ponzi or pyramid scheme",
    how: "Early members are paid with newer members' money, usually with big rewards for recruiting, until new money dries up.",
    signs: ["Returns depend on recruiting", "No explanation of where profits come from"],
    onChain: "One address collecting from many and paying earlier depositors from later deposits.",
  },
  {
    name: "Advance-fee scam",
    how: "You're told you've won, inherited or are owed money — but must first pay processing fees, again and again.",
    signs: ["Formal, legal-sounding messages", "Pressure to act fast", "New fees after every payment"],
    onChain: "Several small payments to the same new address.",
  },
  {
    name: "Pump and dump",
    how: "Insiders hype a little-known token to push its price up, then sell into the buying they created.",
    signs: ["'Guaranteed' gains promoted on Telegram or by influencers", "Sudden, short price spikes"],
    onChain: "Promoter wallets selling large amounts right after a spike.",
  },
  {
    name: "Phishing",
    how: "Fake login pages, support agents, airdrops or QR codes trick you into giving up your seed phrase or signing away your funds.",
    signs: ["Lookalike website addresses", "Unexpected tokens linking to a 'claim' site", "Support contacting you first"],
    onChain: "A wallet emptied of several assets within minutes, into a collector shared with other victims.",
  },
  {
    name: "Wallet drainer",
    how: "You sign an 'approval' on a malicious site; later, the attacker moves your tokens without you sending anything.",
    signs: ["You connected your wallet to a minting, staking or airdrop site", "Funds left without a transaction you sent"],
    onChain: "An unlimited token approval followed by tokens pulled out by the approved spender.",
  },
  {
    name: "Address poisoning",
    how: "Attackers send a zero-value transfer from an address that starts and ends like one you use, hoping you'll copy it from your history.",
    signs: ["An unfamiliar zero-value transfer in your history", "A payee that matches only at the start and end"],
    onChain: "Zero or dust transfers from a lookalike address created shortly before.",
  },
  {
    name: "Cloud-mining scam",
    how: "You buy 'hash power' that doesn't exist; a dashboard shows growing earnings while you're pushed to upgrade or recruit.",
    signs: ["Passive income with no effort", "Upgrade tiers and recruitment bonuses"],
    onChain: "'Mining' payouts funded by new deposits, not block rewards.",
  },
  {
    name: "Tech or bank support scam",
    how: "A fake support agent says your account is compromised, takes over your computer and steers you into buying crypto to 'protect' your money.",
    signs: ["Pop-up warnings or cold calls", "Being asked to install remote-access software", "Told to withdraw cash for a crypto ATM"],
    onChain: "Kiosk purchases just under limits, many kiosks paying one address.",
  },
  {
    name: "Impersonation",
    how: "Scammers pose as your boss, a relative or a celebrity — sometimes with deepfake video or voice — asking for urgent crypto payments or promoting giveaways.",
    signs: ["Urgent requests from a new number", "'Send 1, get 2 back' giveaways"],
    onChain: "A giveaway address receiving many small payments in a burst.",
  },
  {
    name: "Extortion and sextortion",
    how: "An email claims to have hacked your camera or browsing history and demands crypto to keep it private.",
    signs: ["Threats with a tight deadline", "Your old password quoted as 'proof'"],
    onChain: "The same ransom address sent to many people.",
  },
  {
    name: "Money mule",
    how: "A 'job' asks you to receive crypto in your own wallet and forward it for a commission. You are laundering stolen money.",
    signs: ["Job offers to 'process payments'", "Being asked to use your own wallet or ID"],
    onChain: "Funds forwarded within minutes with almost nothing left behind.",
  },
  {
    name: "Crypto ATM scam",
    how: "Victims of support, romance or impersonation scams are told to feed cash into a crypto kiosk and scan a QR code for the scammer's wallet.",
    signs: ["Someone on the phone guiding you at a kiosk", "Being told to split deposits to stay under limits"],
    onChain: "Several kiosks in different places paying the same address.",
  },
];

const STEPS = [
  ["Stop all contact", "Don't reply, and don't send more money — no matter what you're promised."],
  ["Don't pay for 'recovery'", "Anyone who contacts you offering to get your crypto back for a fee is almost certainly running a second scam."],
  ["Write everything down", "Wallet addresses, transaction IDs, website links, app names, usernames and screenshots of messages."],
  ["Call your bank or exchange now", "The sooner they know, the better the chance of stopping or freezing funds at an exchange."],
  ["Revoke approvals and move funds", "If you signed anything on a website, revoke token approvals and move what's left to a new wallet with a new seed phrase."],
  ["Report it", "Report to the police and your national fraud reporting service (for example the FBI's IC3 in the US or Action Fraud in the UK)."],
];

const SOURCES = [
  ["FinCEN alert on pig-butchering scams (FIN-2023-Alert005)", "https://www.fincen.gov/sites/default/files/shared/FinCEN_Alert_Pig_Butchering_FINAL_508c.pdf"],
  ["FATF: Virtual Assets Red Flag Indicators of ML/TF", "https://www.fatf-gafi.org/content/fatf-gafi/en/publications/Methodsandtrends/Virtual-assets-red-flag-indicators.html"],
  ["FBI Internet Crime Complaint Center (IC3)", "https://www.ic3.gov/"],
  ["Blockchain Address Poisoning (arXiv 2501.16681)", "https://arxiv.org/abs/2501.16681"],
  ["How to Peel a Million: Validating and Expanding Bitcoin Clusters (USENIX Security 2022)", "https://www.usenix.org/conference/usenixsecurity22/presentation/kappos"],
];

export default function CryptoScamsGuidePage() {
  return (
    <div className="min-h-screen bg-white font-manrope text-neutral-900">
      <Navbar />
      <main className="pt-40 pb-32 px-6">
        <article className="max-w-[1100px] mx-auto">
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-violet-600 mb-4">Guide</p>
          <h1 className="text-5xl md:text-7xl font-black uppercase italic tracking-tighter leading-[1.05] mb-8">
            Crypto scams: how they work and how to spot them
          </h1>
          <p className="text-xl text-zinc-500 font-inter leading-relaxed max-w-3xl mb-6">
            Crypto transfers can&apos;t be reversed, so the best protection is recognising a scam before money moves. Most crypto
            scams rely on persuasion, not hacking: a scammer gains trust, creates urgency, and asks for a payment that feels
            reasonable at the time.
          </p>
          <p className="text-sm text-zinc-500 font-inter max-w-3xl mb-16">
            This guide covers 16 common scam types. For each one: how it works, the warning signs a person notices, and the patterns
            a blockchain investigator sees on-chain. Financial institutions use DeepSense to check those patterns before releasing a
            payment — <Link href="/solutions/crypto" className="text-violet-700 underline">see how</Link>.
          </p>

          <div className="grid gap-6 md:grid-cols-2">
            {SCAMS.map((scam) => (
              <section key={scam.name} className="p-8 rounded-[32px] border border-zinc-200">
                <h2 className="text-2xl font-bold uppercase tracking-tight mb-3">{scam.name}</h2>
                <p className="text-sm text-zinc-600 font-inter leading-relaxed mb-4">{scam.how}</p>
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">Warning signs</p>
                <ul className="list-disc pl-5 text-sm font-inter text-zinc-700 space-y-0.5 mb-4">
                  {scam.signs.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">What investigators see on-chain</p>
                <p className="text-sm font-inter text-zinc-700">{scam.onChain}</p>
              </section>
            ))}
          </div>

          <section className="mt-24 p-10 md:p-16 rounded-[48px] bg-neutral-900 text-white" id="scammed">
            <h2 className="text-4xl font-black uppercase italic tracking-tight mb-8">If you think you&apos;ve been scammed</h2>
            <ol className="grid gap-6 md:grid-cols-2">
              {STEPS.map(([title, body], index) => (
                <li key={title} className="flex gap-4">
                  <span className="w-9 h-9 rounded-full bg-brand-lime text-neutral-900 font-black flex items-center justify-center shrink-0">
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-bold uppercase tracking-tight">{title}</p>
                    <p className="text-sm text-zinc-400 font-inter">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link
              href="/report-crypto-scam"
              className="inline-flex mt-10 rounded-full bg-brand-lime text-neutral-900 px-8 py-3 font-black uppercase text-sm"
            >
              Report a scammer&apos;s wallet
            </Link>
            <p className="text-xs text-zinc-500 font-inter mt-8">
              This guide is general information, not legal or financial advice.
            </p>
          </section>

          <section className="mt-16">
            <h2 className="text-xl font-bold uppercase tracking-tight mb-4">Sources</h2>
            <ul className="space-y-2 text-sm font-inter">
              {SOURCES.map(([label, href]) => (
                <li key={href}>
                  <a href={href} target="_blank" rel="noopener noreferrer" className="text-violet-700 underline">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
}
