import React from 'react';
import { Language } from '../domain';
import { REFINE_COPY } from '../i18n/passportRefine';

/** Hidden or missing parts are left out, so no stray commas reveal that something is withheld. */
export const formatLocation = (city: string, country: string) => [city, country].filter(Boolean).join(', ');

/** Turns the search engine's reason codes into words. */
export function formatMatchReason(reason: string, lang: Language): string {
  const c = REFINE_COPY[lang];
  const i = reason.indexOf(':');
  const kind = (i < 0 ? reason : reason.slice(0, i)) as keyof typeof c.discover.matched;
  const value = i < 0 ? '' : reason.slice(i + 1);
  const label = c.discover.matched[kind];
  if (!label) return value || reason;
  if (kind === 'evidence') return `${label}: ${c.status[value as keyof typeof c.status] ?? value}`;
  return value ? `${label}: ${value}` : label;
}

/** A summary of visible records only. It never says the whole passport is verified. */
export const TrustSummaryLine: React.FC<{
  lang: Language;
  trust: { confirmed: number; selfDeclared: number };
  hasPublicClaims: boolean;
}> = ({ lang, trust, hasPublicClaims }) => {
  const c = REFINE_COPY[lang].discover;
  const text = !hasPublicClaims
    ? c.noClaims
    : trust.confirmed === 0
      ? c.allSelf
      : [c.confirmed(trust.confirmed), trust.selfDeclared ? c.selfDeclared(trust.selfDeclared) : ''].filter(Boolean).join(' · ');
  return (
    <p data-testid="trust-summary" className="inline-flex w-fit items-center rounded border border-[#D9E0E3] bg-[#F8F8F8] px-2 py-1 text-xs font-medium text-[#101820]">
      {text}
    </p>
  );
};
