import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import {
  DemoState,
  EngagementType,
  Language,
  PartnerDraftItem,
  PersonaId,
  VisibilityLevel,
  validatePartnerInvitationForCandidate,
} from '../domain';

interface ClaimPartnerInviteViewProps {
  state: DemoState;
  lang: Language;
  prefillToken?: string;
  t: (k: string) => string;
  onSelectPersona: (id: Exclude<PersonaId, 'visitor'>) => void;
  onCompleteClaim: (
    token: string,
    reviewedRecords: PartnerDraftItem['extractedRecords'],
    visibility: VisibilityLevel
  ) => string | null;
  onOpenMyPassport: () => void;
}

export const ClaimPartnerInviteView: React.FC<ClaimPartnerInviteViewProps> = ({
  state,
  prefillToken,
  t,
  onSelectPersona,
  onCompleteClaim,
  onOpenMyPassport,
}) => {
  const [tokenInput, setTokenInput] = useState(prefillToken ?? '');
  const [verifiedToken, setVerifiedToken] = useState<string | null>(null);
  const [draftForReview, setDraftForReview] = useState<PartnerDraftItem | null>(null);
  const [reviewedRecords, setReviewedRecords] = useState<PartnerDraftItem['extractedRecords']>([]);
  const [chosenVisibility, setChosenVisibility] = useState<VisibilityLevel>('public');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [activated, setActivated] = useState(false);

  useEffect(() => {
    if (prefillToken !== undefined && prefillToken !== '') {
      setTokenInput(prefillToken);
      setVerifiedToken(null);
      setDraftForReview(null);
      setFeedback(null);
      setActivated(false);
    }
  }, [prefillToken]);

  const handleCheckToken = (e: React.FormEvent) => {
    e.preventDefault();
    setActivated(false);
    const res = validatePartnerInvitationForCandidate(state, tokenInput, state.activePersona);
    if (!res.ok) {
      setVerifiedToken(null);
      setDraftForReview(null);
      setFeedback({ ok: false, msg: t(res.errorKey) });
      return;
    }

    // Load private draft for explicit candidate review — NEVER auto-publish or activate here
    setVerifiedToken(tokenInput.trim());
    setDraftForReview(res.draft);
    setReviewedRecords(res.draft.extractedRecords.map((r) => ({ ...r, skills: [...r.skills] })));
    setFeedback(null);
  };

  const updateReviewedField = (
    tempId: string,
    patch: Partial<PartnerDraftItem['extractedRecords'][number]>
  ) => {
    setReviewedRecords((prev) =>
      prev.map((rec) => (rec.tempId === tempId ? { ...rec, ...patch } : rec))
    );
  };

  const handleActivate = () => {
    if (!verifiedToken) return;
    const err = onCompleteClaim(verifiedToken, reviewedRecords, chosenVisibility);
    if (err) {
      setFeedback({ ok: false, msg: t(err) });
      return;
    }
    setActivated(true);
    setVerifiedToken(null);
    setDraftForReview(null);
    setFeedback({ ok: true, msg: t('claim.activatedSuccess') });
  };

  const partnerOrg = draftForReview
    ? state.organisations.find((o) => o.id === draftForReview.partnerOrgId)
    : null;

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#176480]" aria-hidden="true" />
          <h1 className="text-xl font-semibold text-[#101820]">{t('claim.title')}</h1>
        </div>
        <p className="text-xs leading-relaxed text-[#52616B]">{t('claim.noAutoPublishNotice')}</p>

        {state.activePersona === 'visitor' && (
          <div className="rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3 text-xs space-y-2">
            <p className="font-medium text-[#8A4B00]">{t('claim.signInHint')}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onSelectPersona('jeanne')}
                className="min-h-[38px] rounded bg-[#176480] px-3 py-1.5 font-medium text-white"
              >
                Jeanne Habimana (Burundi)
              </button>
              <button
                type="button"
                onClick={() => onSelectPersona('kevin')}
                className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-3 py-1.5 font-medium text-[#101820]"
              >
                Kevin Mwangi (Kenya)
              </button>
            </div>
          </div>
        )}
      </section>

      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-xs font-medium space-y-2 ${
            feedback.ok
              ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
              : 'border-[#F5C2C0] bg-[#FEF2F2] text-[#B42318]'
          }`}
        >
          <p>{feedback.msg}</p>
          {activated && (
            <button
              type="button"
              onClick={onOpenMyPassport}
              className="min-h-[38px] rounded bg-[#35642B] px-3.5 py-1.5 text-xs font-medium text-white"
            >
              {t('claim.openMyPassport')}
            </button>
          )}
        </div>
      )}

      {/* STEP 1: Verify Token */}
      {!draftForReview ? (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#101820]">{t('claim.step1')}</h2>

          <form onSubmit={handleCheckToken} className="flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder={t('partner.tokenPlaceholder')}
              aria-label={t('partner.tokenPlaceholder')}
              className="min-h-[44px] flex-1 rounded border border-[#D9E0E3] px-3 text-xs tabular-nums"
            />
            <button
              type="submit"
              className="min-h-[44px] rounded bg-[#176480] px-4 py-2 text-xs font-medium text-white"
            >
              {t('claim.verifyTokenBtn')}
            </button>
          </form>

          <p className="border-t border-[#D9E0E3] pt-3 text-[11px] text-[#52616B]">
            {t('demo.fillTokenHint')}
          </p>
        </section>
      ) : (
        /* STEP 2: Review, Correct & Explicitly Choose Visibility */
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D9E0E3] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#101820]">{t('claim.step2')}</h2>
              <p className="text-xs text-[#52616B]">
                {partnerOrg?.name} · {draftForReview.sourceLabel} · {draftForReview.intendedName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDraftForReview(null);
                setVerifiedToken(null);
                setFeedback(null);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-medium text-[#176480]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('claim.backToToken')}</span>
            </button>
          </div>

          <div className="space-y-3">
            {reviewedRecords.map((rec) => (
              <div
                key={rec.tempId}
                className="space-y-2.5 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#101820]">
                    {t(`engagement.${rec.engagementType}`)}
                  </span>
                  {rec.uncertainFields.length > 0 && (
                    <span className="inline-flex items-center gap-1 font-medium text-[#8A4B00]">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {t('cv.uncertainBadge')}: {rec.uncertainFields.join(', ')}
                      </span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label>
                    <span className="font-medium text-[#52616B]">{t('form.roleTitle')}</span>
                    <input
                      type="text"
                      value={rec.roleTitle}
                      onChange={(e) =>
                        updateReviewedField(rec.tempId, { roleTitle: e.target.value })
                      }
                      className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                    />
                  </label>

                  <label>
                    <span className="font-medium text-[#52616B]">{t('form.organisation')}</span>
                    <input
                      type="text"
                      value={rec.organisationName}
                      onChange={(e) =>
                        updateReviewedField(rec.tempId, { organisationName: e.target.value })
                      }
                      className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                    />
                  </label>

                  <label>
                    <span className="font-medium text-[#52616B]">{t('form.engagementType')}</span>
                    <select
                      value={rec.engagementType}
                      onChange={(e) =>
                        updateReviewedField(rec.tempId, {
                          engagementType: e.target.value as EngagementType,
                        })
                      }
                      className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                    >
                      <option value="employment">{t('engagement.employment')}</option>
                      <option value="contract">{t('engagement.contract')}</option>
                      <option value="consultancy">{t('engagement.consultancy')}</option>
                      <option value="volunteer">{t('engagement.volunteer')}</option>
                      <option value="project">{t('engagement.project')}</option>
                    </select>
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <label>
                      <span className="font-medium text-[#52616B]">{t('form.startDate')}</span>
                      <input
                        type="text"
                        value={rec.startDate}
                        onChange={(e) =>
                          updateReviewedField(rec.tempId, { startDate: e.target.value })
                        }
                        className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs tabular-nums"
                      />
                    </label>
                    <label>
                      <span className="font-medium text-[#52616B]">{t('form.endDate')}</span>
                      <input
                        type="text"
                        value={rec.endDate ?? ''}
                        onChange={(e) =>
                          updateReviewedField(rec.tempId, { endDate: e.target.value })
                        }
                        className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs tabular-nums"
                      />
                    </label>
                  </div>
                </div>

                <label className="block">
                  <span className="font-medium text-[#52616B]">{t('form.description')}</span>
                  <textarea
                    rows={2}
                    value={rec.description}
                    onChange={(e) =>
                      updateReviewedField(rec.tempId, { description: e.target.value })
                    }
                    className="mt-1 w-full rounded border border-[#D9E0E3] bg-white px-2.5 py-2 text-xs"
                  />
                </label>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-[#D9E0E3] pt-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#101820]">
              <ShieldCheck className="h-4 w-4 text-[#176480]" aria-hidden="true" />
              <span>{t('myPassport.visibilityLabel')}</span>
            </div>
            <p className="text-xs text-[#52616B]">{t('myPassport.publicDefaultNotice')}</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="flex min-h-[44px] items-center gap-2 rounded border border-[#D9E0E3] px-3 py-2 text-xs font-medium">
                <input
                  type="radio"
                  name="claimVis"
                  checked={chosenVisibility === 'public'}
                  onChange={() => setChosenVisibility('public')}
                />
                <span>{t('myPassport.activatePublic')}</span>
              </label>
              <label className="flex min-h-[44px] items-center gap-2 rounded border border-[#D9E0E3] px-3 py-2 text-xs font-medium">
                <input
                  type="radio"
                  name="claimVis"
                  checked={chosenVisibility === 'private'}
                  onChange={() => setChosenVisibility('private')}
                />
                <span>{t('myPassport.activatePrivate')}</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleActivate}
              className="inline-flex min-h-[44px] items-center gap-2 rounded bg-[#35642B] px-4 py-2 text-xs font-medium text-white"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{t('claim.activatePassportBtn')}</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
