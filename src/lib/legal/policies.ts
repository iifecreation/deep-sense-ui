/**
 * Legal and trust pages.
 *
 * Every statement here describes what the platform actually does (checked against the code: what is
 * encrypted, which cookies are set, which third parties are called, what customers can configure).
 * Commercial terms (liability, fees, service credits, governing law) live in each customer's signed
 * agreement and are deliberately not invented here.
 *
 * Company details come from environment variables so nothing is guessed. Until NEXT_PUBLIC_LEGAL_REVIEWED_AT
 * is set, every page shows a "pending legal review" notice.
 */

export const LEGAL = {
  entity: process.env.NEXT_PUBLIC_LEGAL_ENTITY_NAME || "DeepSense",
  legalEmail: process.env.NEXT_PUBLIC_LEGAL_CONTACT_EMAIL || "",
  privacyEmail: process.env.NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL || process.env.NEXT_PUBLIC_LEGAL_CONTACT_EMAIL || "",
  securityEmail: process.env.NEXT_PUBLIC_SECURITY_CONTACT_EMAIL || "",
  reviewedAt: process.env.NEXT_PUBLIC_LEGAL_REVIEWED_AT || "",
};

export interface PolicySection {
  heading: string;
  body?: string[];
  list?: string[];
  table?: { head: string[]; rows: string[][] };
}

export interface Policy {
  slug: string;
  title: string;
  summary: string;
  sections: PolicySection[];
}

const contact = (email: string, fallback: string) => (email ? email : fallback);
const PRIVACY = contact(LEGAL.privacyEmail, "the privacy contact named in your agreement or on our contact page");
const SECURITY = contact(LEGAL.securityEmail, "the security contact on our contact page");
const LEGAL_CONTACT = contact(LEGAL.legalEmail, "the legal contact named in your agreement or on our contact page");

export const POLICIES: Policy[] = [
  {
    slug: "terms",
    title: "Terms of Service",
    summary: "How organisations may use the DeepSense platform and APIs.",
    sections: [
      {
        heading: "Who these terms apply to",
        body: [
          `These terms cover use of the DeepSense dashboard, APIs, browser collector and documentation by organisations that have an agreement with ${LEGAL.entity}. If your organisation has signed an order form or master agreement, that agreement takes precedence where it differs from this page.`,
        ],
      },
      {
        heading: "Accounts and access",
        list: [
          "Each organisation is responsible for the users it invites and the roles it gives them.",
          "API keys are secret: keep them on your servers, scope them to the permissions they need and revoke any key that may have been exposed.",
          "Sandbox keys (ds_test_) and sandbox data are for testing only; never load real personal data into the sandbox.",
          "Browser collector site keys are public by design and can only report data from the origins you list.",
        ],
      },
      {
        heading: "Your data",
        body: [
          "You keep ownership of the data you send. We process it to provide the service you configure (scoring, screening, verification, investigations) and as described in the Privacy Policy and Data Processing Agreement.",
          "Decisions DeepSense returns (allow, review, block, risk scores) support your own decisions. You remain responsible for the actions you take, including any decision that has legal or similarly significant effects on a person.",
        ],
      },
      {
        heading: "Acceptable use",
        body: ["Use of the platform must follow the Acceptable Use Policy."],
      },
      {
        heading: "Changes and suspension",
        body: [
          "We may update the service. Breaking API changes follow the versioning policy in the developer documentation. We may suspend access that threatens the security or integrity of the platform or breaches these terms, and will tell you why unless the law prevents it.",
        ],
      },
      {
        heading: "Commercial terms",
        body: [
          "Fees, term, liability, warranties, service levels and governing law are set out in your signed agreement with " + LEGAL.entity + ".",
        ],
      },
      { heading: "Contact", body: [`Questions about these terms: ${LEGAL_CONTACT}.`] },
    ],
  },
  {
    slug: "privacy-policy",
    title: "Privacy Policy",
    summary: "What personal data DeepSense processes, why, and the rights people have.",
    sections: [
      {
        heading: "Two roles",
        body: [
          `When an organisation (our customer) sends us data about its own customers, applicants or counterparties, the organisation decides why and how that data is used and ${LEGAL.entity} processes it on its behalf as a processor. When we handle data for our own purposes (for example dashboard user accounts, sales enquiries, or reports submitted through our public scam-report form), ${LEGAL.entity} is the controller.`,
        ],
      },
      {
        heading: "Data we process for customers",
        list: [
          "Customer and account records the organisation sends (names, emails, phone numbers, its own customer ids).",
          "Transactions and payment events, and the scores, rules and decisions applied to them.",
          "Identity verification data: documents, selfies and video identification sessions, with the checks run on them.",
          "Sanctions, PEP and watch-list screening inputs and results.",
          "Device and browser signals from the browser collector and, with the visitor's consent, behavioural signals (typing rhythm, mouse movement, copy/paste). The collector never records what is typed.",
          "Crypto wallet addresses, on-chain transfers and victim reports, including the victim's story where the organisation records it.",
        ],
      },
      {
        heading: "Data we process for ourselves",
        list: [
          "Dashboard users: name, work email, role, sign-in events and audit logs of actions taken.",
          "Sales and demo enquiries submitted through our website.",
          "Public scam reports: the wallet addresses reported, the scam details and, if given, an email address. The email and the story are stored encrypted and seen only by our analysts; only wallet addresses we confirm are shared with member institutions.",
        ],
      },
      {
        heading: "How we protect it",
        list: [
          "Sensitive personal data (identity document details, victim and reporter stories, contact details in public reports) is encrypted in the database with keys held outside it.",
          "Each organisation's data is isolated from every other organisation's.",
          "Access is role-based, and reads of sensitive data are recorded in the audit log.",
          "See the Security & Compliance page for more.",
        ],
      },
      {
        heading: "Sharing",
        body: [
          "We use the service providers listed on the Subprocessors page. Between member institutions, only what each feature describes is shared (for example anonymous signals that another member investigates the same wallet, or wallet labels an institution chooses to propose). We do not sell personal data.",
        ],
      },
      {
        heading: "Retention",
        body: ["See Data Retention & Deletion. Customers configure retention for the data they send."],
      },
      {
        heading: "Your rights",
        body: [
          `If an organisation sent us your data, contact that organisation first: it controls the data and we will help it respond. For data we control, you can ask for access, correction, deletion, restriction or a copy, and object to processing, by contacting ${PRIVACY}. You can also complain to your data protection authority.`,
        ],
      },
    ],
  },
  {
    slug: "cookies",
    title: "Cookie Policy",
    summary: "The cookies and browser storage DeepSense uses. No advertising or analytics trackers.",
    sections: [
      {
        heading: "What we set",
        table: {
          head: ["Name", "Type", "Purpose", "Lifetime"],
          rows: [
            ["ds_access_token, ds_refresh_token", "Cookie, httpOnly, Secure, SameSite=Lax", "Keeps dashboard users signed in", "5 minutes / 24 hours"],
            ["ds_platform_access_token, ds_platform_refresh_token", "Cookie, httpOnly, Secure, SameSite=Lax", "Keeps platform administrators signed in", "5 minutes / 24 hours"],
            ["ds_identity_access_token, ds_identity_refresh_token", "Cookie, httpOnly, Secure, SameSite=Lax", "Single sign-on between DeepSense applications", "5 minutes / 24 hours"],
            ["deep_sense_runtime_environment", "Local storage", "Remembers whether you are viewing sandbox or production", "Until cleared"],
            ["deep_sense_2fa_challenge", "Local storage", "Holds a two-factor sign-in challenge while you complete it", "Until sign-in finishes"],
          ],
        },
      },
      {
        heading: "What we don't set",
        body: [
          "The DeepSense website and dashboard load no advertising, analytics or social-media trackers. All the items above are strictly necessary for the service, so they do not need consent banners under EU and UK rules.",
          "The browser collector that customers add to their own sites stores no cookies and reads no cookies, storage or form values. Customers decide whether to ask their visitors for consent to behavioural analytics before turning it on.",
          "Our public scam-report form uses Cloudflare Turnstile to block bots; Cloudflare may set its own strictly necessary cookie for that check.",
        ],
      },
    ],
  },
  {
    slug: "acceptable-use",
    title: "Acceptable Use Policy",
    summary: "What the platform may not be used for.",
    sections: [
      {
        heading: "You may not",
        list: [
          "Use DeepSense to discriminate unlawfully, or to make fully automated decisions with legal or similarly significant effects on people without the human review and notices the law requires.",
          "Send data you have no lawful basis to process, or special-category data the feature doesn't need.",
          "Probe, scan or load-test the platform without written permission (see Vulnerability Disclosure for security research).",
          "Share API keys, try to access another organisation's data, or work around rate limits, permissions or service gating.",
          "Submit false wallet labels, victim reports or freeze requests, or use the freeze-request network for anything other than genuine fraud or legal process.",
          "Resell or expose the service or its data to third parties outside your agreement.",
        ],
      },
      { heading: "Enforcement", body: ["We may suspend access that breaks this policy, as described in the Terms of Service."] },
    ],
  },
  {
    slug: "dpa",
    title: "Data Processing Agreement (DPA)",
    summary: "How DeepSense processes personal data on behalf of customers.",
    sections: [
      {
        heading: "Scope",
        body: [
          `Where ${LEGAL.entity} processes personal data on a customer's behalf, it does so only on the customer's documented instructions: the features the customer turns on, its configuration (rules, levels, retention) and its API calls. The signed DPA in your agreement is the binding version; this page summarises how the platform supports it.`,
        ],
      },
      {
        heading: "Platform commitments",
        list: [
          "Confidentiality: staff access to customer data is limited by role and recorded.",
          "Security: the measures on the Security & Compliance page.",
          "Subprocessors: listed on the Subprocessors page; customers are told before new ones are added.",
          "Assistance: tools to find, export and delete a person's data, and audit logs to support investigations and data subject requests.",
          "Deletion: data is deleted at the end of the configured retention period or on termination, except where the law requires us to keep it.",
          "Breaches: customers are notified without undue delay after we become aware of a personal data breach affecting their data.",
        ],
      },
      { heading: "Requesting the signed DPA", body: [`Contact ${LEGAL_CONTACT}.`] },
    ],
  },
  {
    slug: "security-compliance",
    title: "Security & Compliance",
    summary: "The technical and organisational measures built into the platform.",
    sections: [
      {
        heading: "Data protection",
        list: [
          "Encryption in transit (HTTPS, HSTS) and field-level encryption for sensitive personal data, with versioned keys held outside the database.",
          "Tenant isolation enforced on every query, with regression tests for cross-tenant access.",
          "Separate sandbox and production runtimes with separate databases; keys only work on their own runtime.",
        ],
      },
      {
        heading: "Access control",
        list: [
          "Role-based permissions for dashboard users and scoped API keys with optional IP allowlists and expiry.",
          "Short-lived signed access tokens (RS256) and httpOnly session cookies.",
          "An audit log of administrative actions and sensitive reads.",
        ],
      },
      {
        heading: "Application security",
        list: [
          "Rate limiting per user, key and IP, with Retry-After on throttled responses.",
          "Strict Content Security Policy and security headers on the web applications.",
          "Signed webhooks (HMAC-SHA256 with timestamps) and verified inbound callbacks.",
          "Outbound calls to third parties only to an approved host list.",
          "Production refuses to start with insecure or test configuration (for example sandbox providers or an unprotected public form).",
        ],
      },
      {
        heading: "Certifications",
        body: [
          "Ask us for our current certification and audit status. We only state certifications we hold, and list them here once issued.",
        ],
      },
      { heading: "Reporting a vulnerability", body: ["See Vulnerability Disclosure."] },
    ],
  },
  {
    slug: "ai-policy",
    title: "AI & Responsible Use Policy",
    summary: "How DeepSense uses automated scoring and how customers stay in control.",
    sections: [
      {
        heading: "What is automated",
        body: [
          "DeepSense scores transactions, sessions, wallets and identity evidence using rules the customer configures, detectors and statistical models. Every score comes with the reasons behind it (rule hits, signals and a score breakdown) so analysts and the people affected can understand it.",
        ],
      },
      {
        heading: "Human control",
        list: [
          "Customers choose which decisions are automatic and which go to review, and can test rule changes with simulations before enforcing them.",
          "Analyst feedback (confirmed fraud, false positives) is recorded and used to tune rules and thresholds.",
          "Customers remain responsible for decisions with legal or similarly significant effects on people, including the notices and human review the law requires.",
        ],
      },
      {
        heading: "Fairness and data minimisation",
        list: [
          "Models and rules should not use protected characteristics as inputs.",
          "Behavioural biometrics are collected only with the visitor's consent and never record what is typed.",
        ],
      },
    ],
  },
  {
    slug: "sla",
    title: "Service Level Agreement (SLA)",
    summary: "How availability and support commitments are defined.",
    sections: [
      {
        heading: "Where the commitments live",
        body: [
          "Availability targets, support response times and any service credits are set in each customer's signed agreement, because they depend on the plan and deployment. This page explains how they are measured.",
        ],
      },
      {
        heading: "How availability is measured",
        list: [
          "Availability is measured against the API's health and readiness endpoints and request success rates.",
          "Your agreement defines how planned maintenance is announced and whether it counts towards availability.",
          "Your agreement defines how incidents are communicated and when a post-incident summary is provided.",
        ],
      },
    ],
  },
  {
    slug: "subprocessors",
    title: "Subprocessors",
    summary: "Third parties DeepSense may use to provide the service, depending on the features a customer turns on.",
    sections: [
      {
        heading: "Service providers",
        body: ["Most integrations are optional: a provider is only used when the customer or our deployment turns the related feature on."],
        table: {
          head: ["Provider", "Purpose", "Data involved"],
          rows: [
            ["Daily.co", "Live video identification calls", "Video and audio of verification calls, participant names"],
            ["Cloudflare (Turnstile)", "Bot protection on the public scam-report form", "Browser signals for the human check, IP address"],
            ["Etherscan", "Ethereum-family blockchain data", "Public wallet addresses being screened"],
            ["TronGrid", "Tron blockchain data", "Public wallet addresses being screened"],
            ["Blockstream (Esplora)", "Bitcoin blockchain data", "Public wallet addresses being screened"],
            ["OpenSanctions and official list publishers (OFAC, UN, EU, UK)", "Sanctions and watch-list data", "None sent: lists are downloaded"],
            ["GDELT", "Adverse media search", "Names being screened"],
            ["Resend or the customer's SMTP provider", "Email notifications", "Recipient email and message content"],
            ["Twilio, Termii", "SMS and one-time passcodes", "Phone numbers and message content"],
            ["Stripe, Paystack", "Billing", "Billing contact and payment details (handled by the provider)"],
            ["Amazon Web Services Secrets Manager", "Storing service secrets", "No customer personal data"],
          ],
        },
      },
      {
        heading: "Hosting",
        body: ["Hosting and storage providers depend on the deployment and are named in your agreement."],
      },
      {
        heading: "Changes",
        body: [`Customers are told before a new subprocessor that handles their personal data is added. To be notified, contact ${LEGAL_CONTACT}.`],
      },
    ],
  },
  {
    slug: "regulatory-compliance",
    title: "Regulatory & Compliance",
    summary: "How the platform supports customers' regulatory obligations.",
    sections: [
      {
        heading: "What DeepSense provides",
        list: [
          "Sanctions, PEP and watch-list screening with an auditable match review trail.",
          "Identity verification (KYC/KYB) with versioned verification levels and reviewer audit.",
          "Transaction monitoring, case management and regulatory report drafting (for example SAR narratives with FinCEN key terms where they apply).",
          "Travel Rule messaging for virtual-asset transfers, with an optional hold for high-risk counterparties.",
          "Crypto wallet screening against OFAC-listed addresses and scam intelligence.",
        ],
      },
      {
        heading: "Responsibility",
        body: [
          "DeepSense supports compliance programmes; it does not replace them. Customers remain responsible for their own regulatory obligations, filings and decisions.",
        ],
      },
    ],
  },
  {
    slug: "data-retention",
    title: "Data Retention & Deletion",
    summary: "How long data is kept and how it is deleted.",
    sections: [
      {
        heading: "Customer-controlled retention",
        body: [
          "Each organisation can turn on retention and set how long the platform keeps its data, separately for transactions, cases, document checks, webhook deliveries, computed features, identity documents, and behavioural sessions, events and profiles. A daily job deletes data past its period. With retention off, or no period set for a type, that data is kept.",
          "Audit logs are kept for the period in the customer's agreement so actions stay traceable.",
        ],
      },
      {
        heading: "Deletion and anonymisation",
        list: [
          "Identity documents can be purged and verification sessions anonymised on request.",
          "Victim and reporter stories are stored encrypted and removed with the record they belong to.",
          "On termination, customer data is deleted after the period in the customer's agreement, except where the law requires us to keep it.",
        ],
      },
      {
        heading: "Legal holds",
        body: ["Data under a legal hold or needed for an active investigation is kept until the hold ends."],
      },
    ],
  },
  {
    slug: "law-enforcement",
    title: "Law Enforcement Requests",
    summary: "How DeepSense handles requests for data from authorities.",
    sections: [
      {
        heading: "Our approach",
        list: [
          "We require valid legal process appropriate to the jurisdiction, and check every request before acting on it.",
          "Customer data belongs to our customers: where the law allows, we direct authorities to the customer and tell the customer about the request.",
          "We disclose only the data the request legally requires.",
          "Emergency requests involving risk to life are reviewed promptly and may be answered before formal process, as the law permits.",
        ],
      },
      {
        heading: "Fraud cooperation between institutions",
        body: [
          "Member institutions can send each other freeze, preservation and information requests through the platform. These are between the institutions involved; DeepSense routes them and keeps an audit trail.",
        ],
      },
      { heading: "Contact", body: [`Send requests to ${LEGAL_CONTACT}.`] },
    ],
  },
  {
    slug: "vulnerability-disclosure",
    title: "Vulnerability Disclosure",
    summary: "How to report a security issue, and our commitments to researchers.",
    sections: [
      {
        heading: "How to report",
        body: [
          `Email ${SECURITY} with a description, the affected URL or endpoint, steps to reproduce and the impact you observed. Please don't include personal data you may have accessed beyond what is needed to show the issue.`,
        ],
      },
      {
        heading: "Rules",
        list: [
          "Test only against accounts and data you own; use the sandbox where possible.",
          "No denial-of-service, spam, social engineering or physical attacks.",
          "Stop and report as soon as you can access data that isn't yours, and don't keep or share it.",
          "Give us reasonable time to fix the issue before disclosing it.",
        ],
      },
      {
        heading: "Our commitments",
        list: [
          "We acknowledge reports and keep you updated until the issue is resolved.",
          "We won't pursue legal action against good-faith research that follows these rules.",
          "We credit researchers who want to be credited.",
        ],
      },
    ],
  },
  {
    slug: "intellectual-property",
    title: "Copyright & IP Policy",
    summary: "Ownership of the platform, customer data and brand.",
    sections: [
      {
        heading: "Ownership",
        list: [
          `${LEGAL.entity} owns the platform, its software, documentation and brand.`,
          "Customers own the data they send and the outputs generated for them, as set out in their agreement.",
          "Feedback you give may be used to improve the service without obligation.",
        ],
      },
      {
        heading: "Infringement notices",
        body: [`To report content you believe infringes your rights, contact ${LEGAL_CONTACT} with the details of the work and where it appears.`],
      },
    ],
  },
  {
    slug: "vendor-terms",
    title: "Procurement & Vendor Terms",
    summary: "What we expect from suppliers that handle DeepSense or customer data.",
    sections: [
      {
        heading: "Supplier expectations",
        list: [
          "Process data only to provide the contracted service, under a written agreement with data protection terms.",
          "Maintain security measures appropriate to the data, and notify us promptly of incidents.",
          "Flow equivalent obligations down to their own subprocessors.",
          "Support audits and deletion at the end of the engagement.",
        ],
      },
      { heading: "Contact", body: [`Supplier and procurement questions: ${LEGAL_CONTACT}.`] },
    ],
  },
];

export const POLICY_BY_SLUG: Record<string, Policy> = Object.fromEntries(POLICIES.map((p) => [p.slug, p]));
