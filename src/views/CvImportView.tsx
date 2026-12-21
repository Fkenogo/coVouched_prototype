import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, RefreshCw, Trash2 } from 'lucide-react';
import {
  Country,
  EngagementType,
  Language,
  Organisation,
  WorkRecordInput,
  suggestMatchingOrganisations,
  validateWorkRecordInput,
} from '../domain';
import { SAMPLE_CVS, SampleCvSource, simulateCvExtraction } from '../services/cvExtraction';

interface CvImportViewProps {
  lang: Language;
  organisations: Organisation[];
  t: (k: string) => string;
  onSaveDraftRecords: (records: WorkRecordInput[], headline?: string) => void;
  onBackToPassport: () => void;
}

export const CvImportView: React.FC<CvImportViewProps> = ({
  lang,
  organisations,
  t,
  onSaveDraftRecords,
  onBackToPassport,
}) => {
  const [loading, setLoading] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [activeSample, setActiveSample] = useState<SampleCvSource | null>(null);
  const [drafts, setDrafts] = useState<SampleCvSource['extractedRecords']>([]);
  const [savedDone, setSavedDone] = useState(false);
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [issues, setIssues] = useState<Record<number, string>>({});

  const runExtraction = async (sampleId: SampleCvSource['id'], simulateFail = false) => {
    setLoading(true);
    setErrorKey(null);
    setSavedDone(false);
    setRemoved(new Set());
    setIssues({});
    const res = await simulateCvExtraction(sampleId, simulateFail);
    setLoading(false);
    if (!res.ok) {
      setErrorKey(res.errorKey);
      return;
    }
    setActiveSample(res.sample);
    setDrafts(res.sample.extractedRecords.map((r) => ({ ...r })));
  };

  const updateDraft = (
    idx: number,
    patch: Partial<SampleCvSource['extractedRecords'][number]>
  ) => {
    setDrafts((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const toInput = (d: SampleCvSource['extractedRecords'][number]): WorkRecordInput => ({
    engagementType: d.engagementType,
    organisationId: d.organisationId,
    organisationName: d.organisationName,
    roleTitle: d.roleTitle,
    startDate: d.startDate,
    endDate: d.isOngoing ? undefined : d.endDate,
    isOngoing: d.isOngoing,
    location: d.location,
    country: d.country,
    sector: d.sector,
    description: d.description,
    skills: d.skills,
    visibility: 'private',
  });

  const keptIndexes = drafts.map((_, i) => i).filter((i) => !removed.has(i));

  const handleSave = () => {
    if (savedDone || keptIndexes.length === 0) return;
    const found: Record<number, string> = {};
    for (const i of keptIndexes) {
      const err = validateWorkRecordInput(toInput(drafts[i]));
      if (err) found[i] = err;
    }
    setIssues(found);
    if (Object.keys(found).length > 0) return;
    onSaveDraftRecords(
      keptIndexes.map((i) => toInput(drafts[i])),
      activeSample?.extractedHeadline
    );
    setSavedDone(true);
  };

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-6 space-y-3">
        <h1 className="text-xl font-semibold text-[#101820]">{t('cv.title')}</h1>
        <p className="text-xs leading-relaxed text-[#52616B]">{t('cv.disclaimer')}</p>
        <p className="text-xs leading-relaxed text-[#52616B]">
          {lang === 'fr'
            ? 'Les CV d’exemple appartiennent à des personnes fictives, et non au compte connecté. Avec un vrai fichier, vous relirez de la même façon vos propres informations.'
            : 'The sample CVs belong to fictional people, not to the signed-in account. With a real file you would review your own details in the same way.'}
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => runExtraction('fr_jeanne', false)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded bg-[#176480] px-4 py-2 text-xs font-medium text-white hover:bg-[#125066]"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>{t('cv.chooseFrench')}</span>
          </button>
          <button
            type="button"
            onClick={() => runExtraction('en_regional', false)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded border border-[#D9E0E3] bg-white px-4 py-2 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8]"
          >
            <FileText className="h-4 w-4 text-[#176480]" aria-hidden="true" />
            <span>{t('cv.chooseEnglish')}</span>
          </button>
          <button
            type="button"
            onClick={() => runExtraction('fr_jeanne', true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-3.5 py-2 text-xs font-medium text-[#8A4B00]"
          >
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            <span>{t('cv.simulateError')}</span>
          </button>
        </div>

        {loading && (
          <p role="status" className="text-xs font-medium text-[#176480]">
            {lang === 'fr' ? 'Analyse simulée en cours...' : 'Running simulated extraction...'}
          </p>
        )}

        {errorKey && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#F5C2C0] bg-[#FEF2F2] p-3 text-xs text-[#B42318]"
          >
            <span>{t(errorKey)}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => runExtraction(activeSample?.id ?? 'fr_jeanne', false)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded border border-[#B42318] bg-white px-3 py-1 font-medium text-[#B42318]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('cv.retry')}</span>
              </button>
              <button
                type="button"
                onClick={onBackToPassport}
                className="min-h-[36px] rounded bg-[#176480] px-3 py-1 font-medium text-white"
              >
                {t('myPassport.startManual')}
              </button>
            </div>
          </div>
        )}
      </section>

      {savedDone && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#C5DEC0] bg-[#EEF5EC] p-4 text-sm text-[#35642B]"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>{t('cv.savedNotice')}</span>
          </span>
          <button
            type="button"
            onClick={onBackToPassport}
            className="min-h-[40px] rounded bg-[#35642B] px-3.5 py-1.5 text-xs font-medium text-white"
          >
            {lang === 'fr' ? 'Relire mon passeport brouillon' : 'Review my draft passport'}
          </button>
        </div>
      )}

      {activeSample && drafts.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Source text panel */}
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 lg:col-span-5">
            <h2 className="text-sm font-semibold text-[#101820]">{t('cv.sourcePanel')}</h2>
            <p className="mt-1 text-xs text-[#52616B]">{activeSample.fileName}</p>
            <pre className="mt-3 whitespace-pre-wrap rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 font-sans text-xs leading-relaxed text-[#101820]">
              {activeSample.rawText}
            </pre>
          </section>

          {/* Editable draft fields panel */}
          <section className="space-y-4 rounded-lg border border-[#D9E0E3] bg-white p-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#101820]">{t('cv.draftPanel')}</h2>
              <span className="text-xs font-medium text-[#52616B]">
                {t('term.private')} · {t('term.selfDeclared')}
              </span>
            </div>
            <p className="rounded border border-[#BCD8E5] bg-[#EEF6FA] px-3 py-2 text-xs text-[#125066]">
              {lang === 'fr'
                ? 'Relisez chaque élément, corrigez les points signalés, supprimez ce que vous ne voulez pas garder. Les brouillons sont enregistrés en privé : rien n’est public tant que vous n’avez pas activé votre passeport.'
                : 'Review each record, correct anything flagged and remove what you do not want to keep. Drafts are saved as private: nothing is public until you activate your passport.'}
            </p>

            {drafts.map((draft, idx) => {
              if (removed.has(idx)) return null;
              const orgMatches = suggestMatchingOrganisations(organisations, draft.organisationName);
              return (
                <div
                  key={idx}
                  className="space-y-3 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs text-[#52616B]">{draft.sourceExcerpt}</p>
                    <button
                      type="button"
                      disabled={savedDone}
                      onClick={() => setRemoved((prev) => new Set(prev).add(idx))}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded border border-[#D9E0E3] bg-white px-2 text-[11px] font-medium text-[#52616B] hover:text-[#B42318] disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {lang === 'fr' ? 'Retirer' : 'Remove'}
                    </button>
                  </div>
                  {issues[idx] && (
                    <p role="alert" className="rounded border border-[#F5C2C0] bg-[#FEF2F2] px-2.5 py-1.5 text-xs font-medium text-[#B42318]">
                      {t(issues[idx])}
                    </p>
                  )}
                  {(draft.missingNotesEn || draft.missingNotesFr) && (
                    <p className="rounded border border-[#F2D3A8] bg-[#FDF4E7] px-2.5 py-1.5 text-xs font-medium text-[#8A4B00]">
                      {t('cv.uncertainBadge')}:{' '}
                      {lang === 'fr' ? draft.missingNotesFr : draft.missingNotesEn}
                    </p>
                  )}

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <label className="text-xs">
                      <span className="font-medium text-[#101820]">{t('form.roleTitle')}</span>
                      <input
                        type="text"
                        value={draft.roleTitle}
                        onChange={(e) => updateDraft(idx, { roleTitle: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                      />
                    </label>
                    <label className="text-xs">
                      <span className="font-medium text-[#101820]">
                        {t('form.engagementType')}
                      </span>
                      <select
                        value={draft.engagementType}
                        onChange={(e) =>
                          updateDraft(idx, { engagementType: e.target.value as EngagementType })
                        }
                        className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                      >
                        {(['employment','contract','consultancy','freelance','project','internship','volunteer','learning'] as EngagementType[]).map((et) => (
                          <option key={et} value={et}>{t(`engagement.${et}`)}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="block text-xs">
                    <span className="font-medium text-[#101820]">
                      {t('form.organisation')}{' '}
                      {draft.uncertainFields.includes('organisationName') && (
                        <span className="text-[#8A4B00]">({t('cv.uncertainBadge')})</span>
                      )}
                    </span>
                    <input
                      type="text"
                      value={draft.organisationName}
                      onChange={(e) =>
                        updateDraft(idx, {
                          organisationName: e.target.value,
                          organisationId: undefined,
                        })
                      }
                      className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                    />
                  </label>

                  {orgMatches.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {orgMatches.map((org) => (
                        <button
                          key={org.id}
                          type="button"
                          onClick={() =>
                            updateDraft(idx, {
                              organisationId: org.id,
                              organisationName: org.name,
                            })
                          }
                          className="min-h-[32px] rounded border border-[#D9E0E3] bg-white px-2 text-[11px] font-medium text-[#176480]"
                        >
                          Match: {org.name}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <label className="text-xs">
                      <span className="font-medium text-[#101820]">
                        {t('form.startDate')}{' '}
                        {draft.uncertainFields.includes('startDate') && (
                          <span className="text-[#8A4B00]">*</span>
                        )}
                      </span>
                      <input
                        type="text"
                        value={draft.startDate}
                        onChange={(e) => updateDraft(idx, { startDate: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs tabular-nums"
                      />
                    </label>
                    <label className="text-xs">
                      <span className="font-medium text-[#101820]">
                        {t('form.endDate')}{' '}
                        {draft.uncertainFields.includes('endDate') && (
                          <span className="text-[#8A4B00]">*</span>
                        )}
                      </span>
                      <input
                        type="text"
                        disabled={draft.isOngoing}
                        value={draft.isOngoing ? '' : draft.endDate ?? ''}
                        onChange={(e) => updateDraft(idx, { endDate: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs tabular-nums disabled:bg-[#F1F4F6]"
                      />
                    </label>
                    <label className="text-xs">
                      <span className="font-medium text-[#101820]">{t('form.country')}</span>
                      <select
                        value={draft.country}
                        onChange={(e) =>
                          updateDraft(idx, { country: e.target.value as Country })
                        }
                        className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                      >
                        <option value="Burundi">Burundi</option>
                        <option value="Uganda">Uganda</option>
                        <option value="Kenya">Kenya</option>
                        <option value="Rwanda">Rwanda</option>
                      </select>
                    </label>
                  </div>
                </div>
              );
            })}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={onBackToPassport}
                className="min-h-[44px] rounded border border-[#D9E0E3] bg-white px-4 py-2 text-sm font-medium text-[#101820]"
              >
                {lang === 'fr' ? 'Retour au passeport' : 'Back to passport'}
              </button>
              <button
                type="button"
                disabled={savedDone || keptIndexes.length === 0}
                onClick={handleSave}
                className="min-h-[44px] rounded bg-[#176480] px-4 py-2 text-sm font-medium text-white hover:bg-[#125066] disabled:cursor-not-allowed disabled:bg-[#9DB4BF]"
              >
                {savedDone
                  ? lang === 'fr' ? 'Brouillons enregistrés' : 'Drafts saved'
                  : `${t('cv.savePrivateDrafts')} (${keptIndexes.length})`}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
