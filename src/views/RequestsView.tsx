import React, { useState } from 'react';
import { CheckCircle2, Clock, HelpCircle, ShieldAlert, XCircle } from 'lucide-react';
import {
  DemoState,
  Language,
  projectInvitedVerifier,
  resolveEffectiveEvidence,
} from '../domain';
import { formatFullDate } from '../i18n/dictionary';

interface RequestsViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  onRespondInvitation: (
    invitationId: string,
    decision: 'confirmed' | 'declined' | 'clarification_requested',
    note?: string
  ) => void;
  onExpireOrRevokeAttestation: (
    attestationId: string,
    action: 'expire' | 'revoke',
    reason?: string
  ) => void;
  onRespondEnquiry: (enquiryId: string, status: 'accepted' | 'declined' | 'ignored') => void;
}

export const RequestsView: React.FC<RequestsViewProps> = ({
  state,
  lang,
  t,
  onRespondInvitation,
  onExpireOrRevokeAttestation,
  onRespondEnquiry,
}) => {
  const [notes, setNotes] = useState<Record<string, string>>({});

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

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-[#101820]">{t('requests.title')}</h1>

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
                      <span className="tabular-nums">{scoped.scopedContent.dates}</span>
                    </p>
                  )}
                  {scoped.scopedContent.description && (
                    <p>
                      <strong>{t('form.description')}:</strong> {scoped.scopedContent.description}
                    </p>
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
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onRespondInvitation(inv.id, 'confirmed', notes[inv.id])}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[#35642B] px-3 py-1.5 text-xs font-medium text-white"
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
    </div>
  );
};
