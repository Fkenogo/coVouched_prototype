import React, { useState } from 'react';
import { AlertTriangle, Building2, CheckCircle2, Lock, Send, ShieldAlert } from 'lucide-react';
import {
  Country,
  DemoState,
  EngagementType,
  Language,
  PersonaId,
  RepAuthorityStatus,
  projectOrganisationWorkspace,
} from '../domain';
import { EvidenceBadge } from '../components/EvidenceBadge';

interface OrganisationWorkspaceViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  onConfirmOrgRecord: (orgId: string, recordId: string) => void;
  onToggleRepAuthority: (
    orgId: string,
    repPersonId: Exclude<PersonaId, 'visitor'>,
    status: RepAuthorityStatus
  ) => void;
  onSubmitOrgClaim: (orgId: string, evidenceNote: string) => void;
  onIssueOrgOffer: (params: {
    orgId: string;
    recipientPersonId: Exclude<PersonaId, 'visitor'>;
    engagementType: EngagementType;
    roleTitle: string;
    startDate: string;
    endDate?: string;
    isOngoing: boolean;
    location: string;
    country: Country;
    sector: string;
    description: string;
    skills: string[];
  }) => void;
}

export const OrganisationWorkspaceView: React.FC<OrganisationWorkspaceViewProps> = ({
  state,
  lang,
  t,
  onConfirmOrgRecord,
  onToggleRepAuthority,
  onSubmitOrgClaim,
  onIssueOrgOffer,
}) => {
  const nonPartnerOrgs = state.organisations.filter((o) => !o.isPartnerWorkspace);
  const [selectedOrgId, setSelectedOrgId] = useState(nonPartnerOrgs[0]?.id ?? 'org-cedar');
  const [claimEvidence, setClaimEvidence] = useState(
    'Registration certificate #REG-2026 & director delegation letter (demo).'
  );
  const [issueRecipient, setIssueRecipient] = useState<Exclude<PersonaId, 'visitor'>>('grace');
  const [issueRole, setIssueRole] = useState('Communications Advisory Consultant');
  const [issueDatesStart, setIssueDatesStart] = useState('2025-04');
  const [issueDatesEnd, setIssueDatesEnd] = useState('2025-10');
  const [offerSentNotice, setOfferSentNotice] = useState(false);

  const selectedOrg = nonPartnerOrgs.find((o) => o.id === selectedOrgId) ?? nonPartnerOrgs[0];
  const projection = projectOrganisationWorkspace(state, selectedOrg.id, state.activePersona);

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-6 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-[#101820]">{t('org.title')}</h1>
            <p className="mt-1 text-xs text-[#52616B]">{t('org.claimExplanation')}</p>
          </div>
          <label className="text-xs">
            <span className="font-medium text-[#52616B]">{t('org.selectOrg')}</span>
            <select
              value={selectedOrg.id}
              onChange={(e) => {
                setSelectedOrgId(e.target.value);
                setOfferSentNotice(false);
              }}
              className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#101820] sm:w-64"
            >
              {nonPartnerOrgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({o.claimStatus})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[#D9E0E3] pt-3 text-xs text-[#52616B]">
          <Building2 className="h-4 w-4 text-[#176480]" aria-hidden="true" />
          <span className="font-semibold text-[#101820]">{selectedOrg.name}</span>
          <span aria-hidden="true">·</span>
          <span>{lang === 'fr' ? selectedOrg.typeFr : selectedOrg.typeEn}</span>
          <span aria-hidden="true">·</span>
          <span>
            {selectedOrg.city}, {selectedOrg.country}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-[#101820]">Status: {selectedOrg.claimStatus}</span>
        </div>
      </section>

      {/* Representative Authority Management (Check L) */}
      {selectedOrg.representatives.length > 0 && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#8A4B00]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#101820]">{t('org.authorityTitle')}</h2>
          </div>
          <p className="text-xs text-[#52616B]">{t('org.authorityEffectNotice')}</p>

          {selectedOrg.representatives.map((rep) => (
            <div
              key={rep.personId}
              className="flex flex-col gap-3 border-t border-[#D9E0E3] pt-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="text-xs">
                <p className="font-semibold text-[#101820]">
                  {rep.personName} · {rep.roleTitle}
                </p>
                <p className="text-[#52616B]">
                  {rep.scopeNote} · Authority:{' '}
                  <strong
                    className={
                      rep.authorityStatus === 'active' ? 'text-[#35642B]' : 'text-[#B42318]'
                    }
                  >
                    {rep.authorityStatus}
                  </strong>
                </p>
              </div>

              {state.activePersona === rep.personId && (
                <div className="flex flex-wrap gap-2">
                  {rep.authorityStatus === 'active' ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleRepAuthority(selectedOrg.id, rep.personId, 'suspended')
                        }
                        className="min-h-[38px] rounded border border-[#F2D3A8] bg-[#FDF4E7] px-3 py-1 text-xs font-medium text-[#8A4B00]"
                      >
                        {t('org.suspendRep')}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleRepAuthority(selectedOrg.id, rep.personId, 'revoked')
                        }
                        className="min-h-[38px] rounded border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-1 text-xs font-medium text-[#B42318]"
                      >
                        {t('org.revokeRep')}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleRepAuthority(selectedOrg.id, rep.personId, 'active')}
                      className="min-h-[38px] rounded bg-[#35642B] px-3 py-1 text-xs font-medium text-white"
                    >
                      {t('org.restoreRep')}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Claim / Appeal flows for unclaimed or declined orgs */}
      {(selectedOrg.claimStatus === 'unclaimed' ||
        selectedOrg.claimStatus === 'declined' ||
        selectedOrg.claimStatus === 'under_review') && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
          {selectedOrg.claimStatus === 'declined' && (
            <div className="rounded border border-[#F5C2C0] bg-[#FEF2F2] p-3 text-xs text-[#B42318]">
              <p className="font-semibold">Claim declined</p>
              <p className="mt-1">{selectedOrg.claimDeclineReason}</p>
            </div>
          )}

          {selectedOrg.claimStatus === 'under_review' ? (
            <div className="rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3 text-xs text-[#8A4B00]">
              <p className="font-semibold">Pending verification review</p>
              <p className="mt-1">{selectedOrg.claimEvidenceNote}</p>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-xs">
                <span className="font-medium text-[#101820]">
                  Supporting authority evidence (demo)
                </span>
                <input
                  type="text"
                  value={claimEvidence}
                  onChange={(e) => setClaimEvidence(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] px-3 text-xs"
                />
              </label>
              <button
                type="button"
                disabled={state.activePersona === 'visitor'}
                onClick={() => onSubmitOrgClaim(selectedOrg.id, claimEvidence)}
                className="min-h-[40px] rounded bg-[#176480] px-4 py-1.5 text-xs font-medium text-white disabled:opacity-50"
              >
                {selectedOrg.claimStatus === 'declined'
                  ? t('org.appealButton')
                  : t('org.claimButton')}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Authorised Scoped Queue OR Explicit Access Denied */}
      {!projection.authorized ? (
        <section className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] p-4">
          <div className="flex items-start gap-2.5 text-sm text-[#B42318]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">{t('org.deniedBanner')}</p>
              <p className="mt-1 text-xs">
                {lang === 'fr'
                  ? 'Essayez Samuel Kato sur Cedar Bridge Communications pour l’espace autorisé, ou testez l’accès refusé sur Horizon Skills Institute.'
                  : 'Switch to Samuel Kato on Cedar Bridge Communications for authorised access, or verify denied access on Horizon Skills Institute.'}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
            <h2 className="text-base font-semibold text-[#101820]">{t('org.queueTitle')}</h2>
            {projection.sharedRecordsForVerification.map(
              ({ record, ownerName, activeVersion, evidence }) => (
                <div
                  key={record.id}
                  className="flex flex-col gap-3 border-t border-[#D9E0E3] pt-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#101820]">
                      {ownerName} — {activeVersion.roleTitle}
                    </p>
                    <p className="text-xs text-[#52616B]">
                      <span className="tabular-nums">
                        {activeVersion.startDate} — {activeVersion.endDate ?? 'Ongoing'}
                      </span>{' '}
                      · v{activeVersion.versionNumber}
                    </p>
                    <EvidenceBadge
                      category={evidence.primaryCategory}
                      needsReconfirm={evidence.needsRenewedConfirmation}
                      t={t}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onConfirmOrgRecord(selectedOrg.id, record.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[#35642B] px-3.5 py-1.5 text-xs font-medium text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('org.confirmRecord')}</span>
                  </button>
                </div>
              )
            )}
          </section>

          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
            <h2 className="text-base font-semibold text-[#101820]">{t('org.issueOfferTitle')}</h2>
            {offerSentNotice && (
              <p className="rounded border border-[#C5DEC0] bg-[#EEF5EC] px-3 py-2 text-xs font-medium text-[#35642B]">
                Offer issued to {state.people[issueRecipient].fullName}. Switch to their My Passport
                to accept or decline.
              </p>
            )}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="text-xs">
                <span className="font-medium text-[#101820]">Individual</span>
                <select
                  value={issueRecipient}
                  onChange={(e) =>
                    setIssueRecipient(e.target.value as Exclude<PersonaId, 'visitor'>)
                  }
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                >
                  <option value="grace">Grace Mutesi</option>
                  <option value="kevin">Kevin Mwangi</option>
                  <option value="aline">Aline Ndayizeye</option>
                </select>
              </label>
              <label className="text-xs">
                <span className="font-medium text-[#101820]">{t('form.roleTitle')}</span>
                <input
                  type="text"
                  value={issueRole}
                  onChange={(e) => setIssueRole(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs"
                />
              </label>
              <label className="text-xs">
                <span className="font-medium text-[#101820]">{t('form.startDate')}</span>
                <input
                  type="text"
                  value={issueDatesStart}
                  onChange={(e) => setIssueDatesStart(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs tabular-nums"
                />
              </label>
              <label className="text-xs">
                <span className="font-medium text-[#101820]">{t('form.endDate')}</span>
                <input
                  type="text"
                  value={issueDatesEnd}
                  onChange={(e) => setIssueDatesEnd(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs tabular-nums"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => {
                onIssueOrgOffer({
                  orgId: selectedOrg.id,
                  recipientPersonId: issueRecipient,
                  engagementType: 'consultancy',
                  roleTitle: issueRole,
                  startDate: issueDatesStart,
                  endDate: issueDatesEnd,
                  isOngoing: false,
                  location: selectedOrg.city,
                  country: selectedOrg.country,
                  sector: 'Communications & Advisory',
                  description: `Issued by ${selectedOrg.name} for recipient acceptance.`,
                  skills: ['Stakeholder Communications'],
                });
                setOfferSentNotice(true);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[#176480] px-4 py-1.5 text-xs font-medium text-white"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('org.issueButton')}</span>
            </button>
          </section>
        </>
      )}
    </div>
  );
};
