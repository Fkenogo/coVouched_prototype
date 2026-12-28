import { ContributionSummary, FieldScopeList } from '../components/Contribution';
import React, { useState } from 'react';
import { presentLabel } from '../i18n/passportRefine';
import { Download, ExternalLink, Link2, ShieldOff } from 'lucide-react';
import {
  DemoState,
  Language,
  projectOwnerPassport,
  projectShareRecipient,
  qualificationList,
} from '../domain';
import { awardedLine, studyPeriod } from '../i18n/studyPeriod';
import { STANDING } from './academic/labels';
import { EvidenceBadge } from '../components/EvidenceBadge';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { formatFullDate, formatMonthYear } from '../i18n/dictionary';

interface SharePrivacyViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  onCreateShareGrant: (
    label: string,
    recordIds: string[],
    includeRecommendations: boolean,
    expiresAt?: string,
    includeContribution?: boolean,
    credentialIds?: string[]
  ) => void;
  onRevokeShareGrant: (grantId: string) => void;
}

export const SharePrivacyView: React.FC<SharePrivacyViewProps> = ({
  state,
  lang,
  t,
  onCreateShareGrant,
  onRevokeShareGrant,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    state.activePersona === 'visitor'
      ? []
      : state.workRecords
          .filter((r) => r.ownerId === state.activePersona)
          .slice(0, 2)
          .map((r) => r.id)
  );
  const [qualificationIds, setQualificationIds] = useState<string[]>([]);
  const [label, setLabel] = useState('Consultancy capability pack');
  const [expiry, setExpiry] = useState('2027-04-01');
  const [includeRecs, setIncludeRecs] = useState(true);
  const [includeContribution, setIncludeContribution] = useState(false);
  const [showRecipientPreview, setShowRecipientPreview] = useState(false);
  const [activeTestToken, setActiveTestToken] = useState<string | null>(null);

  if (state.activePersona === 'visitor') {
    return (
      <div className="rounded-lg border border-[#D9E0E3] bg-white p-6">
        <h1 className="text-lg font-semibold text-[#101820]">{t('share.title')}</h1>
        <p className="mt-1 text-sm text-[#52616B]">
          {lang === 'fr'
            ? 'Sélectionnez Aline Ndayizeye pour tester le partage sélectif, le QR code et la révocation.'
            : 'Switch to Aline Ndayizeye to create scoped share links, preview recipient views, and test revocation.'}
        </p>
      </div>
    );
  }

  const ownerProj = projectOwnerPassport(state, state.activePersona);
  const myQualifications = qualificationList(state, state.activePersona);
  const myGrants = state.shareGrants.filter((g) => g.ownerId === state.activePersona);

  const toggleRecord = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleDownloadSnapshot = () => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      notice: t('share.staticSnapshotNote'),
      owner: ownerProj.person.fullName,
      records: ownerProj.records
        .filter((r) => selectedIds.includes(r.record.id))
        .map((r) => ({
          role: r.activeVersion.roleTitle,
          organisation: r.activeVersion.organisationName,
          dates: `${r.activeVersion.startDate} - ${r.activeVersion.isOngoing ? presentLabel(lang) : r.activeVersion.endDate}`,
          evidence: r.evidence.primaryCategory,
        })),
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `covouched-snapshot-${state.activePersona}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const testedGrant = activeTestToken ? projectShareRecipient(state, activeTestToken) : null;

  return (
    <div className="space-y-5">
      <h2 className="text-base font-semibold text-[#101820]">{t('share.title')}</h2>

      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#101820]">{t('term.shareSelected')}</h2>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[#52616B]">{t('share.selectRecords')}</p>
          {ownerProj.records.map(({ record, activeVersion, evidence }) => (
            <label
              key={record.id}
              className="flex min-h-[44px] items-center justify-between gap-2 rounded border border-[#D9E0E3] bg-[#F8F8F8] px-3 py-2 text-xs"
            >
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(record.id)}
                  onChange={() => toggleRecord(record.id)}
                  className="h-4 w-4 accent-[#176480]"
                />
                <span className="font-medium text-[#101820]">
                  {activeVersion.roleTitle} — {activeVersion.organisationName}
                </span>
              </span>
              <EvidenceBadge
                category={evidence.primaryCategory}
                needsReconfirm={evidence.needsRenewedConfirmation}
                t={t}
              />
            </label>
          ))}
        </div>

        {myQualifications.length > 0 && (
          <fieldset className="space-y-2" data-testid="share-qualifications">
            <legend className="text-xs font-medium text-[#52616B]">{lang === 'fr' ? 'Qualifications à partager (aucun fichier n’est inclus)' : 'Qualifications to share (no files are included)'}</legend>
            {myQualifications.map((q) => (
              <label key={q.id} className="flex min-h-[44px] items-center gap-2 rounded border border-[#D9E0E3] bg-[#F8F8F8] px-3 py-2 text-xs">
                <input type="checkbox" checked={qualificationIds.includes(q.id)} onChange={() => setQualificationIds((prev) => prev.includes(q.id) ? prev.filter((x) => x !== q.id) : [...prev, q.id])} className="h-4 w-4 accent-[#176480]" />
                <span className="font-medium text-[#101820]">{q.title} — {q.institutionName}</span>
              </label>
            ))}
          </fieldset>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="text-xs">
            <span className="font-medium text-[#101820]">{t('share.labelInput')}</span>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs"
            />
          </label>
          <label className="text-xs">
            <span className="font-medium text-[#101820]">{t('share.expiryInput')}</span>
            <input
              type="date"
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
              className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs tabular-nums"
            />
          </label>
        </div>

        <label className="inline-flex min-h-[40px] items-center gap-2 text-xs text-[#101820]">
          <input
            type="checkbox"
            checked={includeRecs}
            onChange={(e) => setIncludeRecs(e.target.checked)}
            className="h-4 w-4 accent-[#176480]"
          />
          <span>{t('share.includeRecs')}</span>
          </label>
          <label className="flex items-start gap-2 text-xs">
            <input type="checkbox" checked={includeContribution} onChange={(e) => setIncludeContribution(e.target.checked)} data-testid="share-contribution" />
            <span>{lang === 'fr' ? 'Inclure les rôles et la description de contribution des éléments privés sélectionnés' : 'Include contribution roles and descriptions on selected private records'}</span>
        </label>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowRecipientPreview((v) => !v)}
            className="min-h-[44px] rounded border border-[#D9E0E3] bg-white px-4 py-2 text-xs font-medium text-[#101820]"
          >
            {t('share.previewRecipient')}
          </button>
          <button
            type="button"
            disabled={selectedIds.length + qualificationIds.length === 0}
            onClick={() => onCreateShareGrant(label, selectedIds, includeRecs, expiry, includeContribution, qualificationIds)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-[#176480] px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
          >
            <Link2 className="h-4 w-4" aria-hidden="true" />
            <span>{t('share.createLink')}</span>
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleDownloadSnapshot}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[#D9E0E3] bg-white px-3.5 py-2 text-xs font-medium text-[#176480]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t('share.downloadSnapshot')}</span>
          </button>
        </div>

        <p className="text-xs text-[#52616B]">{t('share.staticSnapshotNote')}</p>
        <p className="text-xs text-[#52616B]" data-testid="pdf-planned">{lang === 'fr' ? 'Un PDF téléchargeable de votre sélection est prévu. Il n’est pas encore disponible dans ce prototype.' : 'A downloadable PDF of your selection is planned. It is not available in this prototype yet.'}</p>

        {showRecipientPreview && (
          <div className="rounded border border-[#176480] bg-[#EEF6FA] p-3.5 text-xs space-y-2">
            <p className="font-semibold text-[#176480]">
              {t('share.previewRecipient')}: {ownerProj.person.fullName}
            </p>
            <p className="text-[#52616B]">{t('passport.privateBoundaryNotice')}</p>
            {ownerProj.records
              .filter((r) => selectedIds.includes(r.record.id))
              .map(({ record, activeVersion }) => (
                <p key={record.id} className="text-[#101820]">
                  • {activeVersion.roleTitle} ({activeVersion.organisationName}) ·{' '}
                  {formatMonthYear(activeVersion.startDate, lang)}
                </p>
              ))}
            {myQualifications.filter((q) => qualificationIds.includes(q.id)).map((q) => <p key={q.id} className="text-[#101820]">• {q.title} ({q.institutionName})</p>)}
          </div>
        )}
      </section>

      {/* Existing Grants & Live Revocation */}
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
        <h2 className="text-base font-semibold text-[#101820]">{t('share.activeGrants')}</h2>
        {myGrants.map((grant) => (
          <div
            key={grant.id}
            className="flex flex-col gap-3 border-t border-[#D9E0E3] pt-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <QrCodeSvg value={`https://covouched.demo/share/${grant.token}`} size={76} />
              <div className="space-y-1 text-xs">
                <p className="text-sm font-semibold text-[#101820]">{grant.label}</p>
                <p className="tabular-nums text-[#52616B]">
                  /share/{grant.token} · {grant.recordIds.length + (grant.credentialIds?.length ?? 0)} {lang === 'fr' ? 'éléments' : 'items'}
                  {grant.expiresAt && ` · Expires ${formatFullDate(grant.expiresAt, lang)}`}
                </p>
                {grant.revoked && (
                  <p className="font-semibold text-[#B42318]">
                    {t('share.revoked')} ({formatFullDate(grant.revokedAt, lang)})
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTestToken(grant.token)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#176480]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('share.openSimulatedLink')}</span>
              </button>
              {!grant.revoked && (
                <button
                  type="button"
                  onClick={() => onRevokeShareGrant(grant.id)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-1.5 text-xs font-medium text-[#B42318]"
                >
                  <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('share.revoke')}</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </section>

      {/* Simulated Recipient Link Output */}
      {testedGrant && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-2">
          {!testedGrant.authorized ? (
            <div className="rounded border border-[#F5C2C0] bg-[#FEF2F2] p-3 text-sm text-[#B42318]">
              <p className="font-semibold">{t('share.accessDeniedTitle')}</p>
              <p className="mt-1 text-xs">
                {testedGrant.reasonCode === 'share_revoked'
                  ? t('share.accessDeniedRevoked')
                  : t('share.accessDeniedExpired')}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#101820]">
                {testedGrant.label} — {testedGrant.ownerName}
              </p>
              <p className="text-xs text-[#52616B]">{t('passport.privateBoundaryNotice')}</p>
              {testedGrant.qualifications.map((q) => <p key={q.id} className="border-t border-[#D9E0E3] pt-2 text-xs" data-testid="shared-qualification"><span className="font-semibold text-[#101820]">{q.title}</span> · {q.institutionName}{[studyPeriod(lang, { startDate: q.startDate, endDate: q.endDate, status: q.studyStatus }), awardedLine(lang, q.date)].filter(Boolean).map((d) => ` · ${d}`).join('')} · {STANDING[q.standing][0][lang === 'fr' ? 1 : 0]}{q.validity === 'revoked' ? (lang === 'fr' ? ' · Révoquée par l’émetteur' : ' · Revoked by the issuer') : q.validity === 'expired' ? (lang === 'fr' ? ' · Expirée' : ' · Expired') : ''}</p>)}
              {testedGrant.records.map((rec) => {
                const v = rec.activeVersion;
                return (
                  <div key={rec.recordId} className="border-t border-[#D9E0E3] pt-2 text-xs">
                    <span className="font-semibold text-[#101820]">{v.roleTitle}</span> ·{' '}
                    <span>{v.organisationName}</span>
                    <ContributionSummary lang={lang} value={v} />
                    <FieldScopeList lang={lang} statuses={rec.fields} />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
