import React, { useState } from 'react';
import { certificatesSharedWith, DemoState, Language, mayConfirmAsIssuer, recordCertificateReview, SharedCertificate } from '../domain';
import { formatPartialDate, REFINE_COPY } from '../i18n/passportRefine';

const field = 'mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm text-[#101820]';

const Item: React.FC<{
  state: DemoState;
  lang: Language;
  shared: SharedCertificate;
  apply: (fn: (s: DemoState) => DemoState) => void;
}> = ({ state, lang, shared, apply }) => {
  const c = REFINE_COPY[lang].review;
  const { review, evidence, qualification: q } = shared;
  const [method, setMethod] = useState<'document_review' | 'issuer_confirmation'>('document_review');
  const [outcome, setOutcome] = useState<'confirmed' | 'not_confirmed'>('confirmed');
  const [scope, setScope] = useState('');
  const [error, setError] = useState(false);
  const dates = [q.startDate, q.endDate].filter(Boolean).map((d) => formatPartialDate(d, lang)).join(' – ');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordCertificateReview(state, state.activePersona, review.id, { method, outcome, scope });
    if (res.error) return setError(true);
    apply(() => res.nextState);
  };

  return (
    <article className="space-y-2 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3" data-testid="certificate-review-item">
      <div className="text-sm">
        <p className="font-semibold text-[#101820]">{q.title}</p>
        <p className="text-[#3A4953]">
          {[shared.ownerName, q.institutionName, q.field, dates].filter(Boolean).join(' · ')}
        </p>
        <p className="mt-1 break-all text-xs text-[#52616B]" data-testid="certificate-review-evidence">
          {[evidence.name, evidence.fileLabel, evidence.url].filter(Boolean).join(' · ')}
        </p>
      </div>
      {review.status === 'completed' ? (
        <p className="text-xs font-medium text-[#35642B]" role="status">
          {c.reviewed}: {review.method === 'issuer_confirmation' ? c.methodIssuer : c.methodDocument} ·{' '}
          {review.outcome === 'confirmed' ? c.confirmed : c.notConfirmedOpt}
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="grid gap-2 sm:grid-cols-2">
          <label className="text-xs font-medium text-[#101820]">
            {c.method}
            <select data-testid="review-method" value={method} onChange={(e) => setMethod(e.target.value as typeof method)} className={field}>
              <option value="document_review">{c.methodDocument}</option>
              {mayConfirmAsIssuer(state, state.activePersona, review.orgId) && <option value="issuer_confirmation">{c.methodIssuer}</option>}
            </select>
          </label>
          <label className="text-xs font-medium text-[#101820]">
            {c.outcome}
            <select data-testid="review-outcome" value={outcome} onChange={(e) => setOutcome(e.target.value as typeof outcome)} className={field}>
              <option value="confirmed">{c.confirmed}</option>
              <option value="not_confirmed">{c.notConfirmedOpt}</option>
            </select>
          </label>
          <label className="text-xs font-medium text-[#101820] sm:col-span-2">
            {c.scopeLabel}
            <input
              data-testid="review-scope"
              value={scope}
              placeholder={c.scopePh}
              aria-invalid={error || undefined}
              onChange={(e) => {
                setScope(e.target.value);
                setError(false);
              }}
              className={field}
            />
            {error && <span role="alert" className="mt-1 block text-[#B42318]">{c.needScope}</span>}
          </label>
          <button type="submit" data-testid="review-submit" className="min-h-[44px] rounded bg-[#176480] px-4 text-sm font-semibold text-white sm:w-fit">
            {c.record}
          </button>
        </form>
      )}
    </article>
  );
};

/** Only the items an owner explicitly shared with an organisation the viewer may review for. */
export const CertificateReviewQueue: React.FC<{
  state: DemoState;
  lang: Language;
  apply: (fn: (s: DemoState) => DemoState) => void;
}> = ({ state, lang, apply }) => {
  const items = certificatesSharedWith(state, state.activePersona);
  if (!items.length) return null;
  const c = REFINE_COPY[lang].review;
  return (
    <section className="space-y-3 rounded-lg border border-[#D9E0E3] bg-white p-4" data-testid="certificate-review-queue">
      <div>
        <h2 className="text-base font-semibold text-[#101820]">{c.queueTitle}</h2>
        <p className="text-xs text-[#52616B]">{c.queueNote}</p>
      </div>
      {items.map((shared) => (
        <Item key={shared.review.id} state={state} lang={lang} shared={shared} apply={apply} />
      ))}
    </section>
  );
};
