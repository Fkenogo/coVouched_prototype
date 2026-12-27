import React, { useState } from 'react';
import { presentLabel } from '../i18n/passportRefine';
import { CheckCircle2, Clock, HelpCircle, ShieldAlert, XCircle } from 'lucide-react';
import {
  DemoState,
  getActiveVersion,
  Language,
  evaluationPermission,
  findAssignment,
  setEvaluationPermission,
  listCandidateEvaluationRequests,
  projectInvitedVerifier,
  resolveEffectiveEvidence,
  ContributionRole,
  ScopeField,
  confirmableFields,
  fieldLabel,
  roleLabel,
  rolesOf,
  hasOrgVerificationAuthority,
} from '../domain';
import { formatFullDate } from '../i18n/dictionary';
import { labelRequestStatus } from './evaluationLabels';
import { CertificateReviewQueue } from '../components/CertificateReviewQueue';

interface RequestsViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  apply: (fn: (s: DemoState) => DemoState) => void;
  onRespondInvitation: (
    invitationId: string,
    decision: 'confirmed' | 'declined' | 'clarification_requested',
    note?: string,
    selection?: { fields?: ScopeField[]; roles?: ContributionRole[]; affirmation?: 'supervisor' | 'client' | 'colleague' }
  ) => string | undefined;
  onExpireOrRevokeAttestation: (
    attestationId: string,
    action: 'expire' | 'revoke',
    reason?: string
  ) => void;
  onRespondEnquiry: (enquiryId: string, status: 'accepted' | 'declined' | 'ignored') => void;
  onRespondEvidenceRequest?: (requestId: string, decision: 'responded' | 'declined', responseText: string) => void;
  onRespondCandidateShare?: (shareId: string, decision: 'granted' | 'declined' | 'revoked', selection?: { recordIds: string[]; credentialIds: string[]; includeContribution?: boolean }) => void;
}

export const RequestsView: React.FC<RequestsViewProps> = ({
  state,
  lang,
  t,
  apply,
  onRespondInvitation,
  onExpireOrRevokeAttestation,
  onRespondEnquiry,
  onRespondEvidenceRequest,
  onRespondCandidateShare,
}) => {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [renamed, setRenamed] = useState<Record<string, boolean>>({});
  const [affirmations, setAffirmations] = useState<Record<string, 'supervisor' | 'client' | 'colleague'>>({});
  const [evResponses, setEvResponses] = useState<Record<string, string>>({});
  // What the holder ticks when answering a private request; nothing is ticked for them.
  const [chosen, setChosen] = useState<Record<string, string[]>>({});
  // A verifier unticks what they cannot vouch for.
  const [unticked, setUnticked] = useState<Record<string, string[]>>({});
  const [withContribution, setWithContribution] = useState<Record<string, boolean>>({});

  if (state.activePersona === 'visitor') {
    return (
      <div className="rounded-lg border border-[#D9E0E3] bg-white p-6">
        <h1 className="text-lg font-semibold text-[#101820]">{t('requests.title')}</h1>
        <p className="mt-1 text-sm text-[#52616B]">
          {lang === 'fr'
            ? 'Connectez-vous (ex. Mariam Niyonzima ou Aline Ndayizeye) pour consulter les demandes ciblées.'
            : 'Switch to a signed-in persona (such as Mariam Niyonzima or Aline Ndayizeye) to review scoped requests.'}
        </p>
      </div>
    );
  }

  const incomingInvites = state.invitations.filter(
    (i) => i.intendedVerifierId === state.activePersona
  );
  const outgoingInvites = state.invitations.filter((i) => i.invitedById === state.activePersona);
  const myRecords = state.workRecords.filter((r) => r.ownerId === state.activePersona);
  const incomingEnquiries = state.enquiries.filter((e) => e.toPersonId === state.activePersona);
  const outgoingEnquiries = state.enquiries.filter((e) => e.fromPersonId === state.activePersona);
  const evalRequests = listCandidateEvaluationRequests(state, state.activePersona);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-[#101820]">{t('requests.title')}</h1>

      <CertificateReviewQueue state={state} lang={lang} apply={apply} />

      {state.passports.some((p) => p.ownerId === state.activePersona && p.status === 'active') && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-2" data-testid="evaluation-permission">
          <h2 className="text-base font-semibold text-[#101820]">{lang === 'fr' ? 'Autorisation d’évaluation d’équipe' : 'Team evaluation permission'}</h2>
          <p className="text-xs text-[#52616B]">
            {lang === 'fr'
              ? 'Si vous l’activez, une institution acheteuse peut évaluer vos éléments publics lorsque vous êtes proposé dans une équipe, sans vous redemander. Cela est distinct de la visibilité de votre passeport : les éléments privés ne sont jamais inclus, et un passeport privé reste soumis à votre accord à chaque fois.'
              : 'When on, a procuring institution may evaluate your public records when you are proposed for a team, without asking you again. This is separate from your passport’s visibility: private records are never included, and a private passport always needs your agreement each time.'}
          </p>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={evaluationPermission(state, state.activePersona)?.status === 'active'}
              onChange={(e) => apply((s) => setEvaluationPermission(s, s.activePersona, e.target.checked).nextState)}
            />
            {lang === 'fr' ? 'J’autorise l’évaluation de mes éléments publics' : 'I permit evaluation of my public records'}
          </label>
        </section>
      )}

      {/* Scoped Verification Invitations Received */}
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-[#101820]">{t('requests.incomingInvites')}</h2>
          <p className="text-xs text-[#52616B]">{t('requests.scopeWarning')}</p>
        </div>

        {incomingInvites.length === 0 ? (
          <p className="text-xs text-[#52616B]">—</p>
        ) : (
          incomingInvites.map((inv) => {
            const scoped = projectInvitedVerifier(state, inv.id, state.activePersona);
            if (!scoped.authorized) return null;

            const canRespond =
              !scoped.isExpired &&
              (inv.status === 'pending' || inv.status === 'clarification_requested');

            return (
              <article
                key={inv.id}
                className="space-y-3 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#101820]">
                      {scoped.requesterName} · {inv.relationshipLabel}
                    </p>
                    <p className="text-xs text-[#52616B]">
                      {t(`term.${inv.sourceType === 'organisation' ? 'orgConfirmed' : inv.sourceType === 'peer' ? 'peerConfirmed' : 'supervisorConfirmed'}`)}{' '}
                      · v{scoped.targetVersion.versionNumber} · Expires{' '}
                      <span className="tabular-nums">{formatFullDate(inv.expiresAt, lang)}</span>
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      inv.status === 'confirmed'
                        ? 'text-[#35642B]'
                        : scoped.isExpired || inv.status === 'declined'
                          ? 'text-[#B42318]'
                          : 'text-[#8A4B00]'
                    }`}
                  >
                    {scoped.isExpired ? t('evidence.lifecycle.expired') : t(`req.status.${inv.status}`)}
                  </span>
                </div>

                {/* Strictly scoped facts only */}
                <div className="rounded border border-[#D9E0E3] bg-white p-3 text-xs space-y-1">
                  {scoped.scopedContent.roleTitle && (
                    <p>
                      <strong>{t('form.roleTitle')}:</strong> {scoped.scopedContent.roleTitle}
                    </p>
                  )}
                  {scoped.scopedContent.organisationName && (
                    <p>
                      <strong>{t('form.organisation')}:</strong>{' '}
                      {scoped.scopedContent.organisationName}
                    </p>
                  )}
                  {scoped.scopedContent.dates && (
                    <p>
                      <strong>Dates:</strong>{' '}
                      <span className="tabular-nums">{scoped.scopedContent.dates.replace(/ongoing$/, presentLabel(lang))}</span>
                    </p>
                  )}
                  {scoped.scopedContent.description && (
                    <p>
                      <strong>{t('form.description')}:</strong> {scoped.scopedContent.description}
                    </p>
                  )}
                  {scoped.scopedContent.engagementType && (
                    <p><strong>{fieldLabel('engagementType', lang)}:</strong> {t(`engagement.${scoped.scopedContent.engagementType}`)}</p>
                  )}
                  {scoped.scopedContent.skills && scoped.scopedContent.skills.length > 0 && (
                    <p><strong>{fieldLabel('skills', lang)}:</strong> {scoped.scopedContent.skills.join(' · ')}</p>
                  )}
                  {scoped.scopedContent.contributionRoles && (
                    <p><strong>{fieldLabel('contributionRoles', lang)}:</strong> {scoped.scopedContent.contributionRoles.map((r) => roleLabel(r, lang)).join(' · ')}</p>
                  )}
                  {scoped.scopedContent.contributionDescription && (
                    <p><strong>{fieldLabel('contributionDescription', lang)}:</strong> {scoped.scopedContent.contributionDescription}</p>
                  )}
                </div>

                {scoped.isExpired ? (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B42318]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('requests.expiredNotice')}</span>
                  </p>
                ) : canRespond ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={notes[inv.id] ?? ''}
                      onChange={(e) => setNotes((n) => ({ ...n, [inv.id]: e.target.value }))}
                      placeholder={t('requests.notePlaceholder')}
                      className="min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-xs"
                    />
                    <fieldset className="flex flex-wrap gap-3 text-xs" data-testid="confirm-fields">
                      <legend className="mb-1 font-medium text-[#101820]">
                        {lang === 'fr' ? 'Cochez uniquement ce que vous pouvez confirmer' : 'Tick only what you can confirm'}
                      </legend>
                      {confirmableFields(scoped.targetVersion, inv.scopeFields)
                        .flatMap((f) => (f === 'contributionRoles' ? rolesOf(scoped.targetVersion).map((r) => ({ key: `role:${r}`, label: roleLabel(r, lang) })) : [{ key: f as string, label: fieldLabel(f, lang) }]))
                        .map(({ key, label }) => (
                          <label key={key} className="inline-flex min-h-[32px] items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={!(unticked[inv.id] ?? []).includes(key)}
                              onChange={(e) =>
                                setUnticked((u) => ({ ...u, [inv.id]: e.target.checked ? (u[inv.id] ?? []).filter((x) => x !== key) : [...(u[inv.id] ?? []), key] }))
                              }
                            />
                            {label}
                          </label>
                        ))}
                    </fieldset>
                    {inv.sourceType === 'supervisor_client' && (
                      <fieldset className="flex flex-wrap gap-3 text-xs" data-testid="affirm-relationship">
                        <legend className="mb-1 font-medium text-[#101820]">
                          {lang === 'fr' ? 'Votre lien avec ce travail (obligatoire pour confirmer)' : 'Your relationship to this work (required to confirm)'}
                        </legend>
                        {([['supervisor', 'I supervised this person', 'J’ai supervisé cette personne'], ['client', 'I was the client', 'J’étais le client'], ['colleague', 'I was a colleague or peer', 'J’étais un collègue ou un pair']] as const).map(([value, en, fr]) => (
                          <label key={value} className="inline-flex min-h-[32px] items-center gap-1.5">
                            <input type="radio" name={`affirm-${inv.id}`} value={value} checked={affirmations[inv.id] === value} onChange={() => setAffirmations((a) => ({ ...a, [inv.id]: value }))} />
                            {lang === 'fr' ? fr : en}
                          </label>
                        ))}
                      </fieldset>
                    )}
                    {inv.sourceType !== 'organisation' && (
                      <p className="text-xs text-[#52616B]" data-testid="personal-capacity">
                        {lang === 'fr' ? 'Vous répondez à titre personnel : ce n’est pas une confirmation officielle de l’organisation, et aucun espace d’organisation n’est nécessaire. Pour une confirmation officielle, l’organisation doit être revendiquée et vous devez en être un représentant autorisé.' : 'You are answering in a personal capacity: this is not an official organisation confirmation, and no organisation workspace is needed. An official confirmation needs the organisation to be claimed and you to be its authorised representative.'}
                      </p>
                    )}
                    {inv.sourceType === 'organisation' && !hasOrgVerificationAuthority(state, scoped.targetVersion.organisationId, inv.intendedVerifierId) && (
                      <p role="alert" className="text-xs font-medium text-[#B42318]" data-testid="authority-lost">
                        {lang === 'fr' ? 'Vous n’avez pas d’habilitation active pour répondre au nom de cette organisation.' : 'You do not hold active authority to answer for this organisation.'}
                      </p>
                    )}
                    {renamed[inv.id] && (
                      <p role="alert" className="text-xs font-medium text-[#B42318]" data-testid="employer-name-changed">
                        {lang === 'fr' ? 'Non confirmé : le nom de l’employeur sur ce dossier ne correspond plus à votre organisation. La demande reste en attente. Vous pouvez demander une clarification ou refuser.' : 'Not confirmed: the employer name on this record no longer matches your organisation. The request is still pending. You can ask for clarification or decline.'}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const off = unticked[inv.id] ?? [];
                          const roles = rolesOf(scoped.targetVersion).filter((r) => !off.includes(`role:${r}`));
                          const fields = inv.scopeFields.filter((f) => (f === 'contributionRoles' ? roles.length > 0 : !off.includes(f)));
                          const refused = onRespondInvitation(inv.id, 'confirmed', notes[inv.id], { fields, roles, affirmation: affirmations[inv.id] });
                          setRenamed((r) => ({ ...r, [inv.id]: refused === 'error.recordNotSharedWithOrg' }));
                        }}
                        disabled={inv.sourceType === 'supervisor_client' && !affirmations[inv.id]}
                        className="disabled:opacity-40 inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[#35642B] px-3 py-1.5 text-xs font-medium text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('requests.confirm')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onRespondInvitation(inv.id, 'clarification_requested', notes[inv.id])
                        }
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-3 py-1.5 text-xs font-medium text-[#8A4B00]"
                      >
                        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('requests.clarify')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRespondInvitation(inv.id, 'declined', notes[inv.id])}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-1.5 text-xs font-medium text-[#B42318]"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('requests.decline')}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  inv.responseNote && (
                    <p className="text-xs italic text-[#52616B]">“{inv.responseNote}”</p>
                  )
                )}
              </article>
            );
          })
        )}
      </section>

      {/* Outgoing Invitations & Check K Lifecycle Controls */}
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
        <h2 className="text-base font-semibold text-[#101820]">{t('requests.outgoingInvites')}</h2>
        {outgoingInvites.length === 0 ? (
          <p className="text-xs text-[#52616B]">—</p>
        ) : (
          outgoingInvites.map((inv) => {
            const rec = state.workRecords.find((r) => r.id === inv.recordId);
            const ver = rec?.versions.find((v) => v.versionId === inv.versionId);
            return (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] pt-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#101820]">
                    {inv.intendedVerifierName} — {ver?.roleTitle} (v{ver?.versionNumber})
                  </p>
                  <p className="text-[#52616B]">
                    {inv.relationshipLabel} · Expires{' '}
                    <span className="tabular-nums">{formatFullDate(inv.expiresAt, lang)}</span>
                    {inv.responseNote && ` · "${inv.responseNote}"`}
                  </p>
                </div>
                <span className="font-semibold text-[#101820]">{t(`req.status.${inv.status}`)}</span>
              </div>
            );
          })
        )}

        {/* Check K: Attestation Expiry & Revocation Simulator for active persona's records */}
        {myRecords.some((r) =>
          state.attestations.some((a) => a.recordId === r.id && a.status === 'confirmed')
        ) && (
          <div className="mt-4 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101820]">
              <ShieldAlert className="h-4 w-4 text-[#8A4B00]" aria-hidden="true" />
              <span>
                {t('ws.demoSimSection')} · {t('requests.lifecycleTools')}
              </span>
            </p>
            {myRecords.map((rec) => {
              const eff = resolveEffectiveEvidence(
                rec,
                state.attestations,
                state.organisations,
                state.currentReferenceDate
              );
              return eff.resolvedAttestations
                .filter((ra) => ra.isCurrentlyValid)
                .map(({ attestation }) => (
                  <div
                    key={attestation.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] pt-2 text-xs"
                  >
                    <span>
                      {attestation.issuerOrgName ?? attestation.issuerName} ·{' '}
                      {attestation.scopeSummary}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onExpireOrRevokeAttestation(attestation.id, 'expire')}
                        className="min-h-[36px] rounded border border-[#F2D3A8] bg-[#FDF4E7] px-2.5 py-1 font-medium text-[#8A4B00]"
                      >
                        {t('requests.expireAttestation')}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onExpireOrRevokeAttestation(
                            attestation.id,
                            'revoke',
                            'Revoked during Check K review'
                          )
                        }
                        className="min-h-[36px] rounded border border-[#F5C2C0] bg-[#FEF2F2] px-2.5 py-1 font-medium text-[#B42318]"
                      >
                        {t('requests.revokeAttestation')}
                      </button>
                    </div>
                  </div>
                ));
            })}
          </div>
        )}
      </section>

      {/* Private Collaboration Enquiries */}
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
        <h2 className="text-base font-semibold text-[#101820]">{t('requests.enquiriesTitle')}</h2>
        {incomingEnquiries.length === 0 && outgoingEnquiries.length === 0 ? (
          <p className="text-xs text-[#52616B]">—</p>
        ) : (
          <div className="space-y-3">
            {incomingEnquiries.map((enq) => (
              <div key={enq.id} className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#101820]">
                    {t('requests.fromLabel')} {enq.fromName}
                    {enq.partnerOrgName ? ` · ${enq.partnerOrgName}` : ''} · {enq.purpose}
                  </span>
                  <span className="font-medium text-[#176480]">{t(`req.status.${enq.status}`)}</span>
                </div>
                {enq.partnerOrgName && (
                  <p className="text-[11px] text-[#52616B]">
                    {t('requests.partnerContextPrefix')}: {enq.partnerOrgName} ({t('partner.agencyBadge')})
                  </p>
                )}
                <p className="text-[#101820]">{enq.message}</p>
                {enq.status === 'pending' && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onRespondEnquiry(enq.id, 'accepted')}
                      className="min-h-[36px] rounded bg-[#35642B] px-3 py-1 font-medium text-white"
                    >
                      {t('requests.accept')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondEnquiry(enq.id, 'declined')}
                      className="min-h-[36px] rounded border border-[#F5C2C0] bg-white px-3 py-1 font-medium text-[#B42318]"
                    >
                      {t('requests.decline')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondEnquiry(enq.id, 'ignored')}
                      className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-3 py-1 font-medium text-[#52616B]"
                    >
                      {t('requests.ignore')}
                    </button>
                  </div>
                )}
              </div>
            ))}

            {outgoingEnquiries.map((enq) => (
              <div key={enq.id} className="border-t border-[#D9E0E3] pt-2 text-xs text-[#52616B]">
                <strong className="text-[#101820]">
                  {lang === 'fr' ? 'À' : 'To'} {enq.toName}
                </strong>{' '}
                · {enq.purpose} · <span>{t(`req.status.${enq.status}`)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Evaluation evidence requests & scoped share grants (no panel notes exposed) */}
      {(evalRequests.evidenceRequests.length > 0 || evalRequests.shares.length > 0) && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[#101820]">
              {lang === 'fr' ? 'Demandes liées aux évaluations' : 'Evaluation evidence & share requests'}
            </h2>
            <p className="text-xs text-[#52616B]">
              {lang === 'fr'
                ? 'Les notes confidentielles du panel et les offres concurrentes ne sont jamais visibles ici.'
                : 'Confidential panel notes and competitor bids are never exposed here.'}
            </p>
          </div>

          {evalRequests.evidenceRequests.map((req) => (
            <div key={req.id} className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-[#101820]">
                  {req.requestedByOrg} · {req.criterionLabel}
                </strong>
                <span className="font-medium text-[#176480]">{labelRequestStatus(lang, req.status)}</span>
              </div>
              <p className="text-[#101820]">{req.question}</p>
              {req.status === 'pending' && onRespondEvidenceRequest ? (
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={evResponses[req.id] ?? ''}
                    onChange={(e) => setEvResponses((prev) => ({ ...prev, [req.id]: e.target.value }))}
                    placeholder={lang === 'fr' ? 'Réponse factuelle…' : 'Factual response…'}
                    className="min-h-[38px] flex-1 rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => onRespondEvidenceRequest(req.id, 'responded', evResponses[req.id] ?? '')}
                    className="min-h-[38px] rounded bg-[#35642B] px-3 text-xs font-medium text-white"
                  >
                    {lang === 'fr' ? 'Répondre' : 'Respond'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRespondEvidenceRequest(req.id, 'declined', evResponses[req.id] ?? '')}
                    className="min-h-[38px] rounded border border-[#F5C2C0] bg-white px-3 text-xs font-medium text-[#B42318]"
                  >
                    {lang === 'fr' ? 'Refuser' : 'Decline'}
                  </button>
                </div>
              ) : (
                req.responseText && <p className="rounded bg-white p-2 text-[#52616B]">{req.responseText}</p>
              )}
            </div>
          ))}

          {evalRequests.shares.map((share) => (
            <div key={share.id} className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-[#101820]">{findAssignment(state, share.assignmentId)?.reference ?? share.assignmentId}</strong>
                <span className="font-medium text-[#176480]">{labelRequestStatus(lang, share.status)}</span>
              </div>
              <p className="text-[#101820]">{lang === 'fr' ? share.purposeFr : share.purposeEn}</p>
              {share.roleId && (
                <p>
                  <span className="text-[#52616B]">{lang === 'fr' ? 'Poste proposé :' : 'Proposed position:'}</span>{' '}
                  {findAssignment(state, share.assignmentId)?.rubricVersions.at(-1)?.roles.find((r) => r.id === share.roleId)?.[lang === 'fr' ? 'titleFr' : 'titleEn']}
                </p>
              )}
              {share.holderSelects && share.status === 'requested' && !state.workRecords.some((r) => r.ownerId === state.activePersona) && !state.credentials.some((c) => c.ownerId === state.activePersona) && (
                <p className="text-[#93370D]">{lang === 'fr' ? 'Votre passeport ne contient aucun élément à partager. Vous pouvez refuser.' : 'Your passport has nothing to share yet. You can decline.'}</p>
              )}
              {share.holderSelects && share.status === 'requested' && (
                <fieldset className="space-y-1">
                  <legend className="text-[11px] text-[#52616B]">{lang === 'fr' ? 'Choisissez ce que vous partagez pour cette évaluation :' : 'Choose what to share for this evaluation:'}</legend>
                  {[
                    ...state.workRecords.filter((r) => r.ownerId === state.activePersona).map((r) => ({ id: r.id, label: getActiveVersion(r).roleTitle, visibility: r.visibility })),
                    ...state.credentials.filter((c) => c.ownerId === state.activePersona).map((c) => ({ id: c.id, label: c.title, visibility: c.visibility })),
                  ].map((item) => (
                    <label key={item.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={(chosen[share.id] ?? []).includes(item.id)}
                        onChange={(e) => setChosen((prev) => ({ ...prev, [share.id]: e.target.checked ? [...(prev[share.id] ?? []), item.id] : (prev[share.id] ?? []).filter((x) => x !== item.id) }))}
                      />
                      {item.label} <span className="text-[#52616B]">({item.visibility === 'public' ? (lang === 'fr' ? 'public' : 'public') : lang === 'fr' ? 'privé' : 'private'})</span>
                    </label>
                  ))}
                </fieldset>
              )}
              {share.status === 'requested' && (
                <>
                  <p className="text-[11px] text-[#52616B]" data-testid="share-scope">
                    {lang === 'fr'
                      ? 'Votre réponse ne vaut que pour ce poste dans cette évaluation. Elle ne modifie pas une autorisation donnée pour un autre poste. Vous pourrez la retirer.'
                      : 'Your answer applies only to this position in this evaluation. It does not change permission you gave for another position. You can withdraw it later.'}
                  </p>
                  <label className="flex items-start gap-2 text-[11px]">
                    <input type="checkbox" checked={withContribution[share.id] ?? false} onChange={(e) => setWithContribution((w) => ({ ...w, [share.id]: e.target.checked }))} />
                    {lang === 'fr'
                      ? 'Inclure les rôles et la description de contribution des éléments non publics'
                      : 'Include contribution roles and descriptions on records that are not public'}
                  </label>
                </>
              )}
              <p className={share.holderSelects && share.status === 'requested' ? 'hidden' : 'text-[11px] text-[#52616B]'}>
                {lang === 'fr' ? 'Éléments demandés :' : 'Requested items:'}{' '}
                {[
                  ...share.recordIds.map((id) => {
                    const record = state.workRecords.find((r) => r.id === id);
                    return record ? getActiveVersion(record).roleTitle : id;
                  }),
                  ...(share.credentialIds ?? []).map((id) => state.credentials.find((c) => c.id === id)?.title ?? id),
                ].join(' · ')}
              </p>
              {share.status === 'granted' && onRespondCandidateShare && (
                <button
                  type="button"
                  onClick={() => onRespondCandidateShare(share.id, 'revoked')}
                  className="mt-2 min-h-[36px] rounded border border-[#B42318] bg-white px-3 text-[11px] font-medium text-[#B42318]"
                >
                  {lang === 'fr' ? 'Retirer le partage' : 'Withdraw sharing'}
                </button>
              )}
              {share.status === 'requested' && onRespondCandidateShare && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={share.holderSelects && !(chosen[share.id] ?? []).length}
                    onClick={() =>
                      onRespondCandidateShare(share.id, 'granted', {
                        recordIds: (chosen[share.id] ?? []).filter((id) => state.workRecords.some((r) => r.id === id)),
                        credentialIds: (chosen[share.id] ?? []).filter((id) => state.credentials.some((c) => c.id === id)),
                        includeContribution: withContribution[share.id] ?? false,
                      })
                    }
                    className="min-h-[36px] rounded bg-[#35642B] px-3 text-xs font-medium text-white disabled:opacity-50"
                  >
                    {lang === 'fr' ? 'Autoriser ce partage ciblé' : 'Grant scoped share'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRespondCandidateShare(share.id, 'declined')}
                    className="min-h-[36px] rounded border border-[#F5C2C0] bg-white px-3 text-xs font-medium text-[#B42318]"
                  >
                    {lang === 'fr' ? 'Refuser' : 'Decline'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
