import { del, get, patch, post } from '@/lib/api/client';
import type { CollectorSessionPage, CollectorSessionRead, SiteKeyRead } from '@/lib/api-client/api';

export type { CollectorSessionPage, CollectorSessionRead, SiteKeyRead };

const BASE = '/collector';
const enc = encodeURIComponent;

/** Browser collector: publishable site keys and the sessions the collector script reports. */
export const deviceCollectorService = {
  siteKeys: () => get<SiteKeyRead[]>(`${BASE}/site-keys`),
  createSiteKey: (name: string, allowedOrigins: string[]) =>
    post<SiteKeyRead>(`${BASE}/site-keys`, { name, allowed_origins: allowedOrigins }),
  updateSiteKey: (id: string, body: { name?: string; allowed_origins?: string[] }) =>
    patch<SiteKeyRead>(`${BASE}/site-keys/${enc(id)}`, body),
  revokeSiteKey: (id: string) => del<SiteKeyRead>(`${BASE}/site-keys/${enc(id)}`),
  sessions: (params: { limit?: number; offset?: number } = {}) =>
    get<CollectorSessionPage>(`${BASE}/sessions`, { params }),
  scoreSession: (id: string) => post<CollectorSessionRead>(`${BASE}/sessions/${enc(id)}/score`),
};
