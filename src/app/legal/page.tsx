import Link from "next/link";
import { ReviewNotice } from "@/components/legal/PolicyView";
import { POLICIES } from "@/lib/legal/policies";

export default function LegalIndexPage() {
  return (
    <div data-testid="legal-index" className="space-y-6 font-inter text-zinc-700">
      <ReviewNotice />
      <h1 className="text-3xl font-extrabold font-manrope text-neutral-900">Legal &amp; trust</h1>
      <p className="text-lg text-zinc-500">Choose a policy. Each one describes how the platform works today.</p>
      <ul className="space-y-3">
        {POLICIES.map((policy) => (
          <li key={policy.slug}>
            <Link href={`/legal/${policy.slug}`} className="font-bold text-neutral-900 underline">
              {policy.title}
            </Link>: {policy.summary}
          </li>
        ))}
      </ul>
    </div>
  );
}
