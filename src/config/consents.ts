/** Versões dos textos de consentimento. Mudar o texto = mudar a versão. */
export const CONSENT_VERSIONS = {
  terms: "2026-12-v1",
  health_data: "2026-12-v1",
  ai_features: "2026-12-v1",
  marketing: "2026-12-v1",
  analytics: "2026-12-v1",
} as const;

export type ConsentKind = keyof typeof CONSENT_VERSIONS;

export interface ConsentRecord {
  granted: boolean;
  version: string;
  at: string; // ISO
}

export type ConsentMap = Partial<Record<ConsentKind, ConsentRecord>>;
