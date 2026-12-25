import React from 'react';
import { CONFIRMED_STATUSES, Language, ReviewSummary, TrustStatus } from '../domain';
import { formatPartialDate, REFINE_COPY } from '../i18n/passportRefine';

export const TrustChip: React.FC<{ lang: Language; status: TrustStatus }> = ({ lang, status }) => {
  const tone = CONFIRMED_STATUSES.includes(status)
    ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
    : status === 'self_declared'
      ? 'border-[#D9E0E3] bg-[#F1F4F6] text-[#52616B]'
      : 'border-[#BCD8E5] bg-[#EEF6FA] text-[#125066]';
  return (
    <span data-testid="trust-chip" data-status={status} className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${tone}`}>
      {REFINE_COPY[lang].status[status]}
    </span>
  );
};

/** Who checked what, and how far that goes. */
export const ReviewLine: React.FC<{ lang: Language; review?: ReviewSummary }> = ({ lang, review }) => {
  if (!review) return null;
  const c = REFINE_COPY[lang].review;
  const date = formatPartialDate(review.reviewedAt, lang);
  const text =
    review.outcome === 'not_confirmed'
      ? c.notConfirmed(review.orgName, date)
      : review.method === 'issuer_confirmation'
        ? c.byIssuer(review.orgName, date)
        : c.byDocument(review.orgName, date);
  return (
    <p className="mt-1 text-xs text-[#52616B]" data-testid="review-line">
      {text} {c.scope}: {review.scope}
    </p>
  );
};
