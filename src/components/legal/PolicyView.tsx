import { AlertTriangle } from "lucide-react";
import { LEGAL, type Policy } from "@/lib/legal/policies";

export function ReviewNotice() {
  if (LEGAL.reviewedAt) return null;
  return (
    <div className="mb-8 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="note">
      <AlertTriangle className="h-5 w-5 shrink-0" />
      <p>
        Draft pending legal review. It describes how the platform works today; the binding terms are in your signed agreement with{" "}
        {LEGAL.entity}.
      </p>
    </div>
  );
}

export function PolicyView({ policy }: { policy: Policy }) {
  return (
    <article data-testid={`policy-${policy.slug}`} className="space-y-8 text-zinc-700 font-inter">
      <ReviewNotice />
      <header className="space-y-2">
        <h1 className="text-3xl font-extrabold font-manrope text-neutral-900 tracking-tight">{policy.title}</h1>
        <p className="text-lg text-zinc-500">{policy.summary}</p>
      </header>
      {policy.sections.map((section) => (
        <section key={section.heading} className="space-y-3">
          <h2 className="text-xl font-bold font-manrope text-neutral-900">{section.heading}</h2>
          {section.body?.map((paragraph) => (
            <p key={paragraph.slice(0, 40)} className="leading-relaxed">
              {paragraph}
            </p>
          ))}
          {section.list && (
            <ul className="list-disc pl-6 space-y-1.5 leading-relaxed">
              {section.list.map((item) => (
                <li key={item.slice(0, 40)}>{item}</li>
              ))}
            </ul>
          )}
          {section.table && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr>
                    {section.table.head.map((h) => (
                      <th key={h} className="text-left border-b p-2 font-bold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {section.table.rows.map((row) => (
                    <tr key={row[0]}>
                      {row.map((cell, i) => (
                        <td key={i} className="border-b p-2 align-top">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}
    </article>
  );
}
