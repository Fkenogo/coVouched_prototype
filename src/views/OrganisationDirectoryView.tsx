import React, { useState } from 'react';
import { Building2, Info } from 'lucide-react';
import { DemoState, Language, OrgClaimStatus, hasPartnerRelationship } from '../domain';

interface OrganisationDirectoryViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  onSubmitOrgClaim: (orgId: string, evidenceNote: string) => void;
}

export const OrganisationDirectoryView: React.FC<OrganisationDirectoryViewProps> = ({
  state,
  lang,
  t,
  onSubmitOrgClaim,
}) => {
  const nonPartnerOrgs = state.organisations.filter((o) => !hasPartnerRelationship(o));
  const [selectedOrgId, setSelectedOrgId] = useState<string>('org-lakeview');
  const [evidenceInput, setEvidenceInput] = useState(
    'Registration certificate #REG-2026 & director delegation letter (demo).'
  );

  const selectedOrg = nonPartnerOrgs.find((o) => o.id === selectedOrgId) ?? nonPartnerOrgs[0];
  const claimLabel = (status: OrgClaimStatus) => t(`org.claimStatus.${status}`);

  const claimBadgeClass = (status: OrgClaimStatus) => {
    switch (status) {
      case 'approved':
        return 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]';
      case 'declined':
        return 'border-[#F5C2C0] bg-[#FEF2F2] text-[#B42318]';
      case 'under_review':
      case 'requested':
        return 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]';
      default:
        return 'border-[#D9E0E3] bg-[#F1F4F6] text-[#52616B]';
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-6 space-y-2">
        <h1 className="text-xl font-semibold text-[#101820]">{t('org.directoryTitle')}</h1>
        <p className="inline-flex items-center gap-2 text-xs text-[#52616B]">
          <Info className="h-4 w-4 shrink-0 text-[#176480]" aria-hidden="true" />
          <span>{t('org.directoryNotice')}</span>
        </p>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="space-y-2 lg:col-span-5">
          {nonPartnerOrgs.map((org) => (
            <button
              key={org.id}
              type="button"
              onClick={() => setSelectedOrgId(org.id)}
              className={`w-full rounded-lg border p-3.5 text-left transition-colors ${
                selectedOrg.id === org.id
                  ? 'border-[#176480] bg-[#EEF6FA]'
                  : 'border-[#D9E0E3] bg-white hover:bg-[#F8F8F8]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#101820]">{org.name}</p>
                  <p className="text-xs text-[#52616B]">
                    {lang === 'fr' ? org.typeFr : org.typeEn} · {org.city}, {org.country}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded border px-2 py-0.5 text-[11px] font-medium ${claimBadgeClass(
                    org.claimStatus
                  )}`}
                >
                  {claimLabel(org.claimStatus)}
                </span>
              </div>
            </button>
          ))}
        </section>

        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-4 lg:col-span-7">
          <div className="flex items-start gap-2.5">
            <Building2 className="mt-0.5 h-5 w-5 text-[#176480]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#101820]">{selectedOrg.name}</h2>
              <p className="text-xs text-[#52616B]">
                {lang === 'fr' ? selectedOrg.typeFr : selectedOrg.typeEn} · {selectedOrg.city},{' '}
                {selectedOrg.country}
              </p>
            </div>
          </div>

          <p className="text-xs text-[#52616B]">
            {t('org.claimAuthorityStatus')}:{' '}
            <strong className="text-[#101820]">{claimLabel(selectedOrg.claimStatus)}</strong>
          </p>

          {selectedOrg.claimStatus === 'approved' && (
            <div className="rounded border border-[#C5DEC0] bg-[#EEF5EC] p-3 text-xs text-[#35642B]">
              {selectedOrg.claimEvidenceNote ??
                (lang === 'fr'
                  ? 'Revendication vérifiée. Les représentants délégués travaillent depuis l’Espace organisation.'
                  : 'Claim approved. Delegated representatives operate from the separate Organisation Workspace.')}
            </div>
          )}

          {selectedOrg.claimStatus === 'declined' && (
            <div className="rounded border border-[#F5C2C0] bg-[#FEF2F2] p-3 text-xs text-[#B42318]">
              <p className="font-semibold">{claimLabel('declined')}</p>
              <p className="mt-1">{selectedOrg.claimDeclineReason}</p>
            </div>
          )}

          {selectedOrg.claimStatus === 'under_review' && (
            <div className="rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3 text-xs text-[#8A4B00] space-y-1">
              <p className="font-semibold">{claimLabel('under_review')}</p>
              <p>{t('org.claimSubmittedNotice')}</p>
              {selectedOrg.claimEvidenceNote && (
                <p className="text-[#52616B]">{selectedOrg.claimEvidenceNote}</p>
              )}
            </div>
          )}

          {(selectedOrg.claimStatus === 'unclaimed' || selectedOrg.claimStatus === 'declined') && (
            <div className="space-y-2.5 border-t border-[#D9E0E3] pt-3">
              <label className="block text-xs">
                <span className="font-medium text-[#101820]">
                  {lang === 'fr'
                    ? 'Pièce justificative d’autorité (démo)'
                    : 'Supporting authority evidence (demo)'}
                </span>
                <input
                  type="text"
                  value={evidenceInput}
                  onChange={(e) => setEvidenceInput(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded border border-[#D9E0E3] px-3 text-xs"
                />
              </label>
              {state.activePersona === 'visitor' ? (
                <p className="text-xs text-[#8A4B00]">
                  {lang === 'fr'
                    ? 'Connectez-vous dans la barre démo pour soumettre une revendication d’organisation.'
                    : 'Select a signed-in persona in the demo bar to submit a claim or appeal.'}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => onSubmitOrgClaim(selectedOrg.id, evidenceInput)}
                  className="min-h-[44px] rounded bg-[#176480] px-4 py-2 text-xs font-medium text-white"
                >
                  {selectedOrg.claimStatus === 'declined'
                    ? t('org.appealButton')
                    : t('org.claimButton')}
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
