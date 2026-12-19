import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, KeyRound, Lock, Trash2, UploadCloud } from 'lucide-react';
import { DemoState, Language, VisibilityLevel, projectPartnerWorkspace } from '../domain';
import { formatFullDate } from '../i18n/dictionary';

interface PartnerWorkspaceViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  onStageBatch: (title: string, consentConfirmed: boolean, basisNote: string) => string | null;
  onResolveDuplicate: (draftId: string, resolution: 'resolved_merged' | 'resolved_separate') => void;
  onSendInvitation: (draftId: string) => string | null;
  onDeleteDraft: (draftId: string) => void;
  onClaimToken: (token: string, visibility: VisibilityLevel) => string | null;
}

export const PartnerWorkspaceView: React.FC<PartnerWorkspaceViewProps> = ({
  state,
  lang,
  t,
  onStageBatch,
  onResolveDuplicate,
  onSendInvitation,
  onDeleteDraft,
  onClaimToken,
}) => {
  const [batchTitle, setBatchTitle] = useState('Q1 Burundi Community Health Batch (Synthetic)');
  const [consentChecked, setConsentChecked] = useState(false);
  const [consentBasis, setConsentBasis] = useState('Simulated candidate notice & consent confirmed');
  const [partnerFeedback, setPartnerFeedback] = useState<string | null>(null);

  const [claimTokenInput, setClaimTokenInput] = useState('invite-jeanne-single-use-2026');
  const [claimVis, setClaimVis] = useState<VisibilityLevel>('public');
  const [claimFeedback, setClaimFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const partnerProjection = projectPartnerWorkspace(state, 'org-northfield', state.activePersona);

  const handleStage = () => {
    const err = onStageBatch(batchTitle, consentChecked, consentBasis);
    setPartnerFeedback(err ? t(err) : 'Synthetic batch staged as private inactive drafts.');
  };

  const handleSendInvite = (draftId: string) => {
    const err = onSendInvitation(draftId);
    setPartnerFeedback(err ? t(err) : 'Single-use invitation sent to intended individual.');
  };

  const handleClaim = (e: React.FormEvent) => {
    e.preventDefault();
    const err = onClaimToken(claimTokenInput.trim(), claimVis);
    if (err) {
      setClaimFeedback({ ok: false, msg: t(err) });
    } else {
      setClaimFeedback({
        ok: true,
        msg:
          lang === 'fr'
            ? 'Brouillon réclamé et passeport activé. Vous pouvez maintenant inviter des vérificateurs.'
            : 'Partner draft claimed and passport activated. You may now invite verifiers.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-[#101820]">{t('partner.title')}</h1>

      {/* Individual Claim Simulation (Journey I / Check N) */}
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[#176480]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#101820]">
            {t('partner.claimSectionTitle')}
          </h2>
        </div>
        <p className="text-xs text-[#52616B]">
          {lang === 'fr'
            ? 'Activez un jeton sous Jeanne Habimana pour réclamer son brouillon. Essayez un autre profil pour vérifier le rejet (mauvaise personne / réutilisation / expiré).'
            : 'Claim using Jeanne Habimana to activate her draft. Try another persona, an expired token (invite-kevin-expired-2025), or reuse the same token to verify safeguards.'}
        </p>

        <form onSubmit={handleClaim} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            type="text"
            value={claimTokenInput}
            onChange={(e) => setClaimTokenInput(e.target.value)}
            placeholder={t('partner.tokenPlaceholder')}
            className="min-h-[44px] rounded border border-[#D9E0E3] px-3 text-xs sm:col-span-2"
          />
          <select
            value={claimVis}
            onChange={(e) => setClaimVis(e.target.value as VisibilityLevel)}
            className="min-h-[44px] rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
          >
            <option value="public">{t('myPassport.activatePublic')}</option>
            <option value="private">{t('myPassport.activatePrivate')}</option>
          </select>
          <div className="sm:col-span-3">
            <button
              type="submit"
              className="min-h-[44px] rounded bg-[#176480] px-4 py-2 text-xs font-medium text-white"
            >
              {t('partner.claimButton')}
            </button>
          </div>
        </form>

        {claimFeedback && (
          <div
            role="status"
            className={`rounded border px-3 py-2 text-xs font-medium ${
              claimFeedback.ok
                ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
                : 'border-[#F5C2C0] bg-[#FEF2F2] text-[#B42318]'
            }`}
          >
            {claimFeedback.msg}
          </div>
        )}
      </section>

      {/* Partner Operator Workspace (Daniel Okello) */}
      {!partnerProjection.authorized ? (
        <section className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] p-4">
          <div className="flex items-start gap-2.5 text-xs text-[#B42318]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">{t('partner.denied')}</p>
              <p className="mt-1">
                {lang === 'fr'
                  ? 'Passez au profil Daniel Okello pour gérer les lots synthétiques de Northfield Talent Partners.'
                  : 'Switch to Daniel Okello to stage batches, resolve duplicates, and issue invitations for Northfield Talent Partners.'}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
            <h2 className="text-base font-semibold text-[#101820]">
              {t('partner.consentTitle')}
            </h2>
            {partnerFeedback && (
              <p
                role="status"
                className="rounded border border-[#D9E0E3] bg-[#F8F8F8] px-3 py-2 text-xs font-medium text-[#101820]"
              >
                {partnerFeedback}
              </p>
            )}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={batchTitle}
                onChange={(e) => setBatchTitle(e.target.value)}
                aria-label="Batch title"
                className="min-h-[40px] rounded border border-[#D9E0E3] px-3 text-xs"
              />
              <input
                type="text"
                value={consentBasis}
                onChange={(e) => setConsentBasis(e.target.value)}
                aria-label="Consent basis"
                className="min-h-[40px] rounded border border-[#D9E0E3] px-3 text-xs"
              />
            </div>
            <label className="flex min-h-[40px] items-center gap-2 text-xs text-[#101820]">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="h-4 w-4 accent-[#176480]"
              />
              <span>{t('partner.consentCheckbox')}</span>
            </label>
            <button
              type="button"
              onClick={handleStage}
              className="inline-flex min-h-[40px] items-center gap-2 rounded bg-[#176480] px-4 py-1.5 text-xs font-medium text-white"
            >
              <UploadCloud className="h-4 w-4" aria-hidden="true" />
              <span>{t('partner.stageBatch')}</span>
            </button>
          </section>

          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
            <h2 className="text-base font-semibold text-[#101820]">{t('partner.draftsTitle')}</h2>

            {partnerProjection.drafts.map((draft) => (
              <article
                key={draft.id}
                className="space-y-2.5 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#101820]">
                      {draft.intendedName} ({draft.intendedEmail})
                    </p>
                    <p className="text-[#52616B]">
                      {draft.sourceLabel} · {t('partner.retentionLabel')}:{' '}
                      <span className="tabular-nums">
                        {formatFullDate(draft.retentionExpiresAt, lang)}
                      </span>
                    </p>
                  </div>
                  <span className="font-semibold text-[#101820]">
                    {draft.deletedAt ? 'Deleted (retention)' : `Invite: ${draft.invitationStatus}`}
                  </span>
                </div>

                {draft.invitationToken && !draft.deletedAt && (
                  <p className="tabular-nums text-[#52616B]">
                    Single-use token: <strong className="text-[#101820]">{draft.invitationToken}</strong>
                  </p>
                )}

                {draft.duplicateStatus === 'unresolved_duplicate' && !draft.deletedAt && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-2.5 text-[#8A4B00]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                      <span>{t('partner.duplicateFlag')}</span>
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onResolveDuplicate(draft.id, 'resolved_merged')}
                        className="min-h-[34px] rounded bg-[#8A4B00] px-2.5 py-1 font-medium text-white"
                      >
                        {t('partner.mergeDuplicate')}
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveDuplicate(draft.id, 'resolved_separate')}
                        className="min-h-[34px] rounded border border-[#8A4B00] bg-white px-2.5 py-1 font-medium text-[#8A4B00]"
                      >
                        {t('partner.keepSeparate')}
                      </button>
                    </div>
                  </div>
                )}

                {!draft.deletedAt && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {draft.invitationStatus === 'not_sent' && (
                      <button
                        type="button"
                        onClick={() => handleSendInvite(draft.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded bg-[#176480] px-3 py-1 font-medium text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('partner.sendInvite')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteDraft(draft.id)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[#F5C2C0] bg-white px-3 py-1 font-medium text-[#B42318]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('partner.deleteDraft')}</span>
                    </button>
                  </div>
                )}
              </article>
            ))}
          </section>
        </>
      )}
    </div>
  );
};
