import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PolicyView } from "@/components/legal/PolicyView";
import { POLICIES, POLICY_BY_SLUG } from "@/lib/legal/policies";

export function generateStaticParams() {
  return POLICIES.map((policy) => ({ slug: policy.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const policy = POLICY_BY_SLUG[(await params).slug];
  return policy ? { title: `${policy.title} | DeepSense`, description: policy.summary } : {};
}

export default async function LegalPolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const policy = POLICY_BY_SLUG[(await params).slug];
  if (!policy) notFound();
  return <PolicyView policy={policy} />;
}
