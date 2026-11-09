import { del, get, patch, post, put } from '@/lib/api/client';
import type {
  ChainRead,
  CryptoReferenceRead,
  CrossChainLinkRead,
  CryptoPolicyRead,
  FreezeRequestRead,
  ServiceAddressChallengeRead,
  ServiceAddressRead,
  WatchCheckResult,
  WatchPage,
  WatchRead,
  ContactRequestRead,
  DeconflictionRead,
  InvestigationPage,
  InvestigationRead,
  LabelPage,
  LabelRead,
  ScreeningPage,
  ScreeningRead,
  ScamReportRead,
  ScreeningSummary,
  TypologyRead,
} from '@/lib/api-client/api';

export type {
  ChainRead,
  CryptoReferenceRead,
  CrossChainLinkRead,
  CryptoPolicyRead,
  FreezeRequestRead,
  ServiceAddressRead,
  WatchRead,
  ContactRequestRead,
  DeconflictionRead,
  InvestigationRead,
  LabelRead,
  ScamReportRead,
  ScreeningSummary,
  TypologyRead,
};

export type RiskBand = 'low' | 'medium' | 'high' | 'severe';

export interface LabelHit {
  category: string;
  source: string;
  confidence: number;
  entity_name: string | null;
  typology: string | null;
  scope: 'organization' | 'global' | 'sanctions';
  label_id: string | null;
  evidence: { kind: string; value: string }[];
}

export interface DetectorSignal {
  code: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  score: number;
  title: string;
  explanation: string;
  evidence: Record<string, unknown> & { tx_hashes?: string[] };
}

export interface ScreeningResult {
  chain: string;
  address: string;
  risk_score: number;
  risk_band: RiskBand;
  recommended_action: 'block' | 'hold' | 'review' | 'allow';
  recommended_action_text: string;
  is_known_service: boolean;
  labels: LabelHit[];
  victim_reports: { own_reports: number; network_reports: number; network_organizations: number; typologies: string[] };
  exposure: {
    address: string;
    direction: 'sent_to' | 'received_from';
    categories: string[];
    entity_names: string[];
    amounts: Record<string, string>;
    transfers: number;
  }[];
  signals: DetectorSignal[];
  typologies: string[];
  score_breakdown: { component: string; points: number; reason: string }[];
  transfers_analysed: number;
  chain_data: string;
  screened_at: string;
}

export type Screening = Omit<ScreeningRead, 'result'> & { result: ScreeningResult };

export interface TraceNode {
  key: string;
  chain: string;
  address: string;
  hop: number;
  root: boolean;
  terminal: boolean;
  risk: number;
  labels: { category: string; entity_name: string | null; source: string }[];
  operator: { service_address_id: string; entity_name: string; kind: string; accepts_freeze_requests: boolean } | null;
}

export interface TraceEdge {
  from_key: string;
  to_key: string;
  from_chain: string;
  to_chain: string;
  kind: 'transfer' | 'bridge';
  from: string;
  to: string;
  asset: string;
  amount: string;
  transfers: number;
  first_seen: string | null;
  last_seen: string | null;
  tx_hashes: string[];
}

export interface TraceResult {
  chain: string;
  root: string;
  direction: 'forward' | 'backward' | 'both';
  depth: number;
  nodes: TraceNode[];
  edges: TraceEdge[];
  endpoints: { chain: string; address: string; hop: number; labels: TraceNode['labels']; operator: TraceNode['operator']; received: Record<string, string> }[];
  truncated: boolean;
  provider_calls: number;
  notes: string[];
}

export interface AddressProfile {
  chain: string;
  address: string;
  labels: LabelHit[];
  victim_reports: ScreeningResult['victim_reports'];
  latest_screening: ScreeningResult | null;
  transfer_count: number;
  sent_count: number;
  received_count: number;
  first_seen: string | null;
  last_seen: string | null;
  counterparties: number;
  investigations: { id: string; title: string; status: string }[];
  recent_transfers: {
    tx_hash: string;
    kind: string;
    from: string;
    to: string;
    asset: string;
    amount: string;
    method: string | null;
    block_time: string;
  }[];
}

export interface ContractCheck {
  chain: string;
  address: string;
  is_contract: boolean;
  has_owner_role?: boolean;
  risk_band: 'low' | 'medium' | 'high' | 'unknown';
  flags: { function: string; selector: string; group: string; severity: string; explanation: string }[];
  summary: string;
  typologies: string[];
}

export interface CryptoOverview {
  screenings_30d: Record<RiskBand, number>;
  reports_by_typology: Record<string, number>;
  open_investigations: number;
  pending_contact_requests: number;
  chain_data_provider: string;
}

export interface ScamReportInput {
  typology: string;
  reporter_type?: string;
  contact_channel?: string | null;
  victim_reference?: string | null;
  loss_amount?: string | null;
  loss_currency?: string | null;
  incident_at?: string | null;
  urls?: string[];
  narrative?: string | null;
  shared_with_network?: boolean;
  addresses: { chain: string; address: string; role?: string; tx_hashes?: string[] }[];
}

const enc = encodeURIComponent;
const BASE = '/crypto';

// Form option lists (chains, categories, purposes, ...) come from GET /crypto/reference. One request
// is shared by every component on the page; a failed request is forgotten so the next call retries.
let referenceRequest: Promise<CryptoReferenceRead> | null = null;
function loadReference(): Promise<CryptoReferenceRead> {
  if (!referenceRequest) {
    referenceRequest = get<CryptoReferenceRead>(`${BASE}/reference`).catch((error: unknown) => {
      referenceRequest = null;
      throw error;
    });
  }
  return referenceRequest;
}

export const cryptoForensicsService = {
  overview: () => get<CryptoOverview>(`${BASE}/overview`),
  reference: loadReference,
  typologies: () => get<TypologyRead[]>(`${BASE}/typologies`),

  screen: (chain: string, address: string, purpose = 'manual', reference?: string) =>
    post<Screening>(`${BASE}/screen`, { chain, address, purpose, reference: reference || null }),
  screenings: (params: { chain?: string; address?: string; risk_band?: string; limit?: number; offset?: number } = {}) =>
    get<ScreeningPage>(`${BASE}/screenings`, { params }),
  screening: (id: string) => get<Screening>(`${BASE}/screenings/${enc(id)}`),

  profile: (chain: string, address: string) => get<AddressProfile>(`${BASE}/addresses/${enc(chain)}/${enc(address)}`),
  refresh: (chain: string, address: string) =>
    post<{ provider: string; fetched: number; new: number }>(`${BASE}/addresses/${enc(chain)}/${enc(address)}/refresh`, {}),
  trace: (chain: string, address: string, params: { direction?: string; depth?: number; fetch?: boolean } = {}) =>
    get<TraceResult>(`${BASE}/addresses/${enc(chain)}/${enc(address)}/trace`, { params }),
  checkContract: (chain: string, address: string) => post<ContractCheck>(`${BASE}/contracts/check`, { chain, address }),

  labels: (params: { chain?: string; category?: string; limit?: number; offset?: number } = {}) =>
    get<LabelPage>(`${BASE}/labels`, { params }),
  createLabel: (body: {
    chain: string;
    address: string;
    category: string;
    typology?: string | null;
    entity_name?: string | null;
    confidence?: number;
    evidence?: { kind: string; value: string }[];
    notes?: string | null;
  }) => post<LabelRead>(`${BASE}/labels`, body),
  updateLabel: (id: string, body: Partial<Pick<LabelRead, 'category' | 'typology' | 'entity_name' | 'confidence' | 'notes' | 'is_active'>>) =>
    patch<LabelRead>(`${BASE}/labels/${enc(id)}`, body),
  shareLabel: (id: string) => post<LabelRead>(`${BASE}/labels/${enc(id)}/share`, {}),

  reports: (params: { status?: string; typology?: string; limit?: number; offset?: number } = {}) =>
    get<{ items: ScamReportRead[]; total: number; limit: number; offset: number }>(`${BASE}/reports`, { params }),
  report: (id: string, includePii = false) =>
    get<ScamReportRead>(`${BASE}/reports/${enc(id)}`, { params: { include_pii: includePii } }),
  createReport: (body: ScamReportInput) => post<ScamReportRead>(`${BASE}/reports`, body),
  updateReport: (id: string, body: { status?: string; shared_with_network?: boolean; label_addresses?: boolean }) =>
    patch<ScamReportRead>(`${BASE}/reports/${enc(id)}`, body),

  investigations: (params: { status?: string; limit?: number; offset?: number } = {}) =>
    get<InvestigationPage>(`${BASE}/investigations`, { params }),
  investigation: (id: string) => get<InvestigationRead>(`${BASE}/investigations/${enc(id)}`),
  createInvestigation: (body: {
    title: string;
    typology?: string | null;
    summary?: string | null;
    deconfliction_enabled?: boolean;
    addresses?: { chain: string; address: string; role?: string; note?: string | null }[];
  }) => post<InvestigationRead>(`${BASE}/investigations`, body),
  updateInvestigation: (
    id: string,
    body: { title?: string; status?: string; typology?: string | null; summary?: string | null; deconfliction_enabled?: boolean },
  ) => patch<InvestigationRead>(`${BASE}/investigations/${enc(id)}`, body),
  addInvestigationAddress: (id: string, body: { chain: string; address: string; role?: string; note?: string | null }) =>
    post<InvestigationRead>(`${BASE}/investigations/${enc(id)}/addresses`, body),
  removeInvestigationAddress: (id: string, addressId: string) =>
    del<InvestigationRead>(`${BASE}/investigations/${enc(id)}/addresses/${enc(addressId)}`),
  deconfliction: (id: string) => get<DeconflictionRead[]>(`${BASE}/investigations/${enc(id)}/deconfliction`),
  requestContact: (id: string, body: { chain: string; address: string; message?: string | null }) =>
    post<{ organizations_contacted: number }>(`${BASE}/investigations/${enc(id)}/contact-requests`, body),
  contactRequests: () => get<ContactRequestRead[]>(`${BASE}/contact-requests`),
  respondContactRequest: (id: string, accept: boolean) =>
    post<ContactRequestRead[]>(`${BASE}/contact-requests/${enc(id)}/respond`, { accept }),

  screenBatch: (items: { chain: string; address: string; reference?: string | null }[]) =>
    post<ScreeningSummary[]>(`${BASE}/screen/batch`, { items: items.map((i) => ({ ...i, purpose: 'batch' })) }),

  policy: () => get<CryptoPolicyRead>(`${BASE}/policy`),
  updatePolicy: (body: { travel_rule_hold_band?: 'high' | 'severe' | null; monitoring_refresh_chain_data?: boolean }) =>
    put<CryptoPolicyRead>(`${BASE}/policy`, body),

  watchlist: (params: { status?: string; limit?: number; offset?: number } = {}) => get<WatchPage>(`${BASE}/watchlist`, { params }),
  addWatch: (body: { chain: string; address: string; purpose?: string; reference?: string | null; alert_on_band?: string }) =>
    post<WatchRead>(`${BASE}/watchlist`, body),
  updateWatch: (id: string, body: { status?: string; alert_on_band?: string; reference?: string | null }) =>
    patch<WatchRead>(`${BASE}/watchlist/${enc(id)}`, body),
  removeWatch: (id: string) => del<void>(`${BASE}/watchlist/${enc(id)}`),
  checkWatch: (id: string) => post<WatchCheckResult>(`${BASE}/watchlist/${enc(id)}/check`, {}),

  serviceAddresses: () => get<ServiceAddressRead[]>(`${BASE}/service-addresses`),
  declareServiceAddress: (body: { chain: string; address: string; kind: string; entity_name: string }) =>
    post<ServiceAddressRead>(`${BASE}/service-addresses`, body),
  removeServiceAddress: (id: string) => del<void>(`${BASE}/service-addresses/${enc(id)}`),
  ownershipChallenge: (id: string) =>
    post<ServiceAddressChallengeRead>(`${BASE}/service-addresses/${enc(id)}/ownership/challenge`),
  proveOwnership: (id: string, signature: string) =>
    post<ServiceAddressRead>(`${BASE}/service-addresses/${enc(id)}/ownership`, { signature }),
  freezeRequests: () => get<FreezeRequestRead[]>(`${BASE}/freeze-requests`),
  createFreezeRequest: (body: {
    chain: string;
    address: string;
    kind: string;
    amount?: string | null;
    asset?: string | null;
    tx_hashes?: string[];
    reason: string;
    legal_reference?: string | null;
    investigation_id?: string | null;
  }) => post<FreezeRequestRead>(`${BASE}/freeze-requests`, body),
  respondFreezeRequest: (id: string, body: { status: string; note?: string | null }) =>
    post<FreezeRequestRead>(`${BASE}/freeze-requests/${enc(id)}/respond`, body),

  crossChainLinks: (investigationId?: string) =>
    get<CrossChainLinkRead[]>(`${BASE}/cross-chain-links`, { params: investigationId ? { investigation_id: investigationId } : {} }),
  addCrossChainLink: (body: {
    from_chain: string;
    from_address: string;
    from_tx_hash?: string | null;
    to_chain: string;
    to_address: string;
    to_tx_hash?: string | null;
    bridge?: string | null;
    asset?: string | null;
    amount?: string | null;
    note?: string | null;
    investigation_id?: string | null;
  }) => post<CrossChainLinkRead>(`${BASE}/cross-chain-links`, body),
  removeCrossChainLink: (id: string) => del<void>(`${BASE}/cross-chain-links/${enc(id)}`),
  caseFile: (investigationId: string) => get<CaseFile>(`${BASE}/investigations/${enc(investigationId)}/case-file`),
};

export interface CaseFile {
  generated_at: string;
  investigation: { id: string; title: string; status: string; summary: string | null; case_id: string | null; opened_at: string | null };
  typology: { key: string; name: string; sar_key_term: string | null; references: string[] } | null;
  suggested_typologies: string[];
  wallets: {
    chain: string;
    address: string;
    role: string;
    note: string | null;
    screening: {
      screened_at: string | null;
      risk_score: number;
      risk_band: RiskBand;
      typologies: string[];
      labels: LabelHit[];
      signals: Pick<DetectorSignal, 'code' | 'severity' | 'title' | 'explanation' | 'evidence'>[];
      score_breakdown: ScreeningResult['score_breakdown'];
    } | null;
    cash_out_points: TraceResult['endpoints'];
  }[];
  cross_chain_links: { from: string; to: string; bridge: string | null; asset: string | null; amount: string | null; from_tx_hash: string | null; to_tx_hash: string | null }[];
  victim_reports: { id: string; typology: string; status: string; contact_channel: string | null; loss_amount: string | null; loss_currency: string | null; incident_at: string | null; victim_reference: string | null }[];
  reported_losses: Record<string, string>;
  funds_reaching_cash_out_points: Record<string, string>;
  freeze_requests: FreezeRequestRead[];
  deconfliction: DeconflictionRead[];
  draft_narrative: string;
}

export const humanize = (value: string | null | undefined): string =>
  value ? value.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) : '—';

export const shortAddress = (address: string): string =>
  address.length > 18 ? `${address.slice(0, 10)}…${address.slice(-6)}` : address;

export const BAND_STYLES: Record<string, string> = {
  low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  high: 'bg-orange-50 text-orange-700 border-orange-200',
  severe: 'bg-red-50 text-red-700 border-red-200',
  unknown: 'bg-slate-50 text-slate-600 border-slate-200',
};

export const SEVERITY_STYLES: Record<string, string> = {
  low: 'bg-slate-50 text-slate-700 border-slate-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  high: 'bg-orange-50 text-orange-700 border-orange-200',
  critical: 'bg-red-50 text-red-700 border-red-200',
};
