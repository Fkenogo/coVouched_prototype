import React, { useState } from 'react';
import { Lock, Paperclip } from 'lucide-react';
import {
  addEvidence,
  certificateReviewOrganisations,
  DemoState,
  DraftEvidence,
  EVIDENCE_KINDS,
  EvidenceInput,
  EvidenceKind,
  evidenceFor,
  FieldErrors,
  Language,
  qualificationTrust,
  removeEvidence,
  replaceEvidence,
  requestCertificateReview,
  SAMPLE_EVIDENCE_FILES,
  withdrawCertificateReview,
} from '../domain';
import { CREATION_COPY } from '../i18n/passportCreation';
import { REFINE_COPY } from '../i18n/passportRefine';
import { ReviewLine } from './TrustChip';

const input = 'mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm text-[#101820]';
const ghost = 'inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8]';

/** Evidence attached to exactly one record or qualification. Owner-only. */
export const EvidenceBlock: React.FC<{
  state: DemoState;
  lang: Language;
  apply: (fn: (s: DemoState) => DemoState) => void;
  linkedType: DraftEvidence['linkedType'];
  linkedId: string;
}> = ({ state, lang, apply, linkedType, linkedId }) => {
  const r = REFINE_COPY[lang];
  const c = CREATION_COPY[lang];
  const certificate = linkedType === 'qualification';
  const items = evidenceFor(state, linkedType, linkedId);
  const reviewOrgs = certificate ? certificateReviewOrganisations(state, state.passportDraft?.qualifications.find((q) => q.id === linkedId)?.institutionId) : [];
  const reviews = state.passportDraft?.certificateReviews ?? [];
  const blank = (): EvidenceInput => ({ kind: certificate ? 'certificate' : 'reference_letter', name: '', fileLabel: '', url: '', linkedType, linkedId });
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<EvidenceInput>(blank);
  const [errors, setErrors] = useState<FieldErrors>({});
  const uid = `ev-${linkedId}`;
  const msg = (k: string) =>
    errors[k] ? (errors[k] === 'fileOrUrlRequired' ? r.ev.fileOrUrl : (c.errors as Record<string, string>)[errors[k]]) : null;
  const err = (k: string) => (msg(k) ? <span role="alert" className="mt-1 block text-xs font-medium text-[#B42318]">{msg(k)}</span> : null);

  const open = (item?: DraftEvidence) => {
    setErrors({});
    setForm(item ? { kind: item.kind, name: item.name, fileLabel: item.fileLabel ?? '', url: item.url ?? '', linkedType, linkedId } : blank());
    setEditing(item ? item.id : 'new');
  };

  const save = () => {
    const res = editing === 'new' ? addEvidence(state, form) : replaceEvidence(state, editing as string, form);
    if (res.errors) return setErrors(res.errors);
    apply(() => res.nextState);
    setEditing(null);
  };

  return (
    <div className="mt-3 rounded-lg border border-dashed border-[#D9E0E3] bg-white p-3" data-testid={`evidence-block-${linkedType}`}>
      <p className="flex items-center gap-1.5 text-xs font-semibold text-[#52616B]">
        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
        {r.ev.title}
      </p>
      {items.length === 0 && editing === null && <p className="mt-1 text-xs text-[#52616B]">{r.ev.none}</p>}
      <ul className="mt-1 space-y-2">
        {items.map((item) => {
          const mine = reviews.filter((x) => x.evidenceId === item.id && x.status !== 'withdrawn');
          return (
            <li key={item.id} data-testid="evidence-item" className="border-t border-[#EEF1F3] pt-2 first:border-t-0 first:pt-0">
              <p className="flex items-start gap-1.5 text-sm font-medium text-[#101820]">
                <Paperclip className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#176480]" aria-hidden="true" />
                <span className="break-all">
                  {item.name}
                  <span className="block text-xs font-normal text-[#52616B]">
                    {[c.ev.kinds[item.kind], item.fileLabel, item.url].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </p>
              <div className="mt-1 flex flex-wrap gap-2">
                <button type="button" onClick={() => open(item)} className={ghost} data-testid="evidence-replace">{r.ev.replace}</button>
                <button type="button" onClick={() => apply((s) => removeEvidence(s, item.id))} className={ghost} data-testid="evidence-remove">{r.ev.remove}</button>
              </div>
              {certificate && item.kind === 'certificate' && (
                <div className="mt-1 text-xs text-[#52616B]">
                  {mine.map((review) =>
                    review.status === 'pending' ? (
                      <p key={review.id} className="flex flex-wrap items-center gap-2" data-testid="review-pending">
                        <span>{r.review.pending(state.organisations.find((o) => o.id === review.orgId)?.name ?? '')}</span>
                        <button type="button" onClick={() => apply((s) => withdrawCertificateReview(s, review.id))} className={ghost}>{r.review.withdraw}</button>
                      </p>
                    ) : (
                      <div key={review.id} className="flex flex-wrap items-center gap-2" data-testid="review-completed">
                        <button type="button" onClick={() => apply((s) => withdrawCertificateReview(s, review.id))} className={ghost}>{r.review.removeResult(state.organisations.find((o) => o.id === review.orgId)?.name ?? '')}</button>
                      </div>
                    )
                  )}
                  {mine.length === 0 && reviewOrgs.length === 0 && (
                    <p data-testid="no-review-route">
                      {lang === 'fr'
                        ? 'Seul l’établissement qui a délivré la qualification peut l’examiner, et il ne le fait pas encore sur coVouched.'
                        : 'Only the institution that awarded this qualification can review it, and it does not do so on coVouched yet.'}
                    </p>
                  )}
                  {mine.length === 0 &&
                    reviewOrgs.map((o) => (
                      <div key={o.id}>
                        <button type="button" className={ghost} data-testid="share-for-review" onClick={() => apply((s) => requestCertificateReview(s, item.id, o.id).nextState)}>
                          {r.review.share}: {o.name}
                        </button>
                        <p className="mt-1">{r.review.shareNote}</p>
                      </div>
                    ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {certificate && <ReviewLine lang={lang} review={qualificationTrust(state, linkedId).review} />}

      {editing === null ? (
        <button type="button" onClick={() => open()} className={`${ghost} mt-2`} data-testid="evidence-add">
          {certificate ? r.ev.addCert : r.ev.add}
        </button>
      ) : (
        <div className="mt-2 space-y-2 rounded-lg bg-[#F8F8F8] p-3" data-testid="evidence-form">
          {!certificate && (
            <label className="block text-sm" htmlFor={`${uid}-kind`}>
              <span className="font-medium">{r.ev.kind}</span>
              <select id={`${uid}-kind`} data-testid="evidence-kind" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as EvidenceKind })} className={input}>
                {EVIDENCE_KINDS.map((k) => <option key={k} value={k}>{c.ev.kinds[k]}</option>)}
              </select>
            </label>
          )}
          <label className="block text-sm">
            <span className="font-medium">{r.ev.name}</span>
            <input data-testid="evidence-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} />
            {err('name')}
          </label>
          {form.kind !== 'portfolio_link' && (
            <label className="block text-sm">
              <span className="font-medium">{r.ev.file}</span>
              <select data-testid="evidence-file" value={form.fileLabel} onChange={(e) => setForm({ ...form, fileLabel: e.target.value })} className={input}>
                <option value="">{r.ev.chooseFile}</option>
                {SAMPLE_EVIDENCE_FILES.map((f) => <option key={f.id} value={f.label}>{f.label}</option>)}
              </select>
              {err('fileLabel')}
            </label>
          )}
          {(form.kind === 'portfolio_link' || form.kind === 'certificate') && (
            <label className="block text-sm">
              <span className="font-medium">{form.kind === 'certificate' ? r.ev.certUrl : r.ev.url}</span>
              <input data-testid="evidence-url" type="url" inputMode="url" placeholder="https://example.org/certificate" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className={input} />
              {err('url')}
            </label>
          )}
          {certificate && <p className="text-xs text-[#52616B]">{r.ev.certNote}</p>}
          <p className="text-xs text-[#52616B]">{r.ev.privacy}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={save} className="min-h-[44px] rounded-lg bg-[#176480] px-4 text-sm font-semibold text-white" data-testid="evidence-save">{r.ev.save}</button>
            <button type="button" onClick={() => setEditing(null)} className={ghost}>{r.ev.cancel}</button>
          </div>
        </div>
      )}
    </div>
  );
};
