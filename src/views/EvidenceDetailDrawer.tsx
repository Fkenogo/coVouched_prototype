import React, { useEffect, useState } from 'react';
import { presentLabel } from '../i18n/passportRefine';
import { ArrowLeft, FileText, Lock, ShieldAlert, X } from 'lucide-react';
import {
  AssignmentRecord,
  BidSubmission,
  Clarification,
  DemoState,
  EvaluationReport,
  Language,
  Nominee,
  PersonaId,
  SourceReference,
  exportEvaluationReport,
  getActiveVersion,
  getAssignmentRole,
  lacksCandidateReading,
  projectPublicPassport,
} from '../domain';
import {
  labelClarificationScope,
  labelClarificationStatus,
  labelDeadlineStatus,
  labelDocType,
  labelEvidenceConfidence,
  labelExtractionStatus,
  labelReportStatus,
  labelSourceDocCategory,
} from './evaluationLabels';

export type DrawerTarget =
  | { kind: 'candidate'; submission: BidSubmission; nominee: Nominee }
  | { kind: 'evidence_item'; submission: BidSubmission; nominee: Nominee; filter: 'experience' | 'qualification' | 'registration' | 'all' }
  | { kind: 'tor_source'; sourceRef: SourceReference; criterionTitle: string }
  | { kind: 'submission'; submission: BidSubmission }
  | { kind: 'clarification'; clarification: Clarification }
  | { kind: 'report'; report: EvaluationReport };

interface EvidenceDetailDrawerProps {
  state: DemoState;
  actor: PersonaId;
  assignment: AssignmentRecord;
  target: DrawerTarget | null;
  lang: Language;
  onClose: () => void;
}

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);

export const EvidenceDetailDrawer: React.FC<EvidenceDetailDrawerProps> = ({
  state,
  actor,
  assignment,
  target,
  lang,
  onClose,
}) => {
  const [showLivePassport, setShowLivePassport] = useState(false);

  useEffect(() => {
    setShowLivePassport(false);
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  if (!target) return null;

  const role = getAssignmentRole(state, actor, assignment);
  const authorized = role !== null && !lacksCandidateReading(state, actor, assignment);

  const renderDenied = (reasonEn: string, reasonFr: string) => (
    <div className="rounded border border-[#F5C2C0] bg-[#FEF2F2] p-4 text-xs text-[#B42318] flex items-start gap-2">
      <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
      <p>{L(lang, reasonEn, reasonFr)}</p>
    </div>
  );

  const renderEmpty = (reasonEn: string, reasonFr: string) => (
    <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-4 text-xs text-[#52616B]">
      {L(lang, reasonEn, reasonFr)}
    </div>
  );

  let title = '';
  let body: React.ReactNode = null;

  if (!authorized) {
    title = L(lang, 'Access denied', 'Accès refusé');
    body = renderDenied(
      'You are not authorised to view evaluation references for this assignment.',
      'Vous n’êtes pas autorisé à consulter les références de cette mission.'
    );
  } else if (target.kind === 'candidate') {
    const { submission, nominee } = target;
    title = nominee.displayName;
    const snapshotItems = submission.snapshot.items.filter((i) =>
      i.key.startsWith(`${nominee.id}:`)
    );
    const passport = nominee.personId
      ? state.passports.find((p) => p.ownerId === nominee.personId)
      : undefined;
    const rawLiveProj =
      passport && passport.visibility === 'public' && passport.status === 'active'
        ? projectPublicPassport(state, passport.id, actor)
        : null;
    const liveProj = rawLiveProj && rawLiveProj.authorized ? rawLiveProj : null;

    body = (
      <div className="space-y-4 text-xs">
        <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-1">
          <p className="font-semibold text-[#101820]">
            {L(lang, 'Authorised submission snapshot', 'Instantané autorisé de la soumission')}
          </p>
          <p className="text-[#52616B]">
            {submission.submissionRef} (v{submission.versionNumber}) · {L(lang, 'Captured', 'Capturé le')} {submission.snapshot.capturedAt}
          </p>
          <p className="text-[#52616B]">
            {nominee.hasWorkPassport
              ? L(lang, 'Work Passport nominee (private fields excluded)', 'Candidat avec Work Passport (champs privés exclus)')
              : nominee.submittedDocs?.length
                ? L(lang, 'Non-passport nominee (alternative evidence)', 'Candidat sans passeport (preuve alternative)')
                : L(lang, 'Nominee without Work Passport evidence', 'Candidat sans preuve de Passeport de travail')}
          </p>
          {nominee.evidenceScopeNote && (
            <p className="text-[#176480]">{nominee.evidenceScopeNote}</p>
          )}
        </div>

        {liveProj && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowLivePassport(false)}
              className={`min-h-[36px] rounded border px-3 text-xs font-medium ${!showLivePassport ? 'border-[#176480] bg-[#176480] text-white' : 'border-[#D9E0E3] bg-white text-[#101820]'}`}
            >
              {L(lang, 'Submission snapshot', 'Instantané soumis')}
            </button>
            <button
              type="button"
              onClick={() => setShowLivePassport(true)}
              className={`min-h-[36px] rounded border px-3 text-xs font-medium ${showLivePassport ? 'border-[#176480] bg-[#176480] text-white' : 'border-[#D9E0E3] bg-white text-[#101820]'}`}
            >
              {L(lang, 'Live public passport', 'Passeport public actuel')}
            </button>
          </div>
        )}

        {!showLivePassport ? (
          snapshotItems.length === 0 ? (
            renderEmpty(
              'No Work Passport records, credentials or documents were captured in this submission snapshot.',
              'Aucune fiche, certification ni document n’a été capturé dans cet instantané.'
            )
          ) : (
            <div className="space-y-2">
              {snapshotItems.map((item) => (
                <div key={item.key} className="rounded border border-[#D9E0E3] bg-white p-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-[#101820]">{item.label}</strong>
                    <span className="rounded bg-[#EEF6FA] px-1.5 py-0.5 text-[10px] font-medium text-[#176480]">
                      {labelEvidenceConfidence(lang, item.verificationSource)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#52616B]">{item.scope}</p>
                  {item.fields.startDate && (
                    <p className="tabular-nums text-[#52616B]">
                      {item.fields.startDate} – {item.fields.isOngoing ? presentLabel(lang) : item.fields.endDate ?? '—'}
                    </p>
                  )}
                  {item.fields.validity && (
                    <p className="text-[#52616B]">
                      {L(lang, 'Validity:', 'Validité :')} <strong>{item.fields.validity}</strong>
                    </p>
                  )}
                  {item.fields.description && <p className="text-[#101820]">{item.fields.description}</p>}
                </div>
              ))}
            </div>
          )
        ) : liveProj ? (
          <div className="space-y-3">
            <div className="rounded border border-[#F2D3A8] bg-[#FDF4E7] p-2.5 text-[11px] text-[#8A4B00]">
              {L(
                lang,
                'Viewing live public Work Passport (separate from evaluation snapshot). Scoring always uses the captured submission snapshot unless a formal reassessment is opened.',
                'Consultation du passeport public actuel (séparé de l’instantané). La notation utilise toujours l’instantané soumis sauf réévaluation formelle.'
              )}
            </div>
            <div className="rounded border border-[#D9E0E3] bg-white p-3 space-y-1">
              <strong className="text-sm text-[#101820]">{liveProj.fullName}</strong>
              <p className="text-[#52616B]">{lang === 'fr' ? liveProj.headlineFr : liveProj.headlineEn}</p>
              <p className="text-[#52616B]">{liveProj.city}, {liveProj.country}</p>
            </div>
            {liveProj.records.map((rec) => {
              const v = rec.activeVersion;
              return (
                <div key={rec.recordId} className="rounded border border-[#D9E0E3] bg-white p-3 space-y-1">
                  <strong className="text-[#101820]">{v.roleTitle} — {v.organisationName}</strong>
                  <p className="tabular-nums text-[11px] text-[#52616B]">
                    {v.startDate} – {v.isOngoing ? presentLabel(lang) : v.endDate ?? '—'} · v{v.versionNumber}
                  </p>
                  <p className="text-[#52616B]">{v.description}</p>
                </div>
              );
            })}
          </div>
        ) : (
          renderEmpty(
            'Live public passport is unavailable (private or inactive). Only authorised submission evidence is shown.',
            'Le passeport public actuel est indisponible (privé ou inactif). Seules les preuves autorisées soumises sont affichées.'
          )
        )}
      </div>
    );
  } else if (target.kind === 'evidence_item') {
    const { submission, nominee, filter } = target;
    title =
      filter === 'experience'
        ? `${L(lang, 'Experience evidence', 'Preuves d’expérience')} — ${nominee.displayName}`
        : filter === 'qualification'
          ? `${L(lang, 'Qualification evidence', 'Preuves de qualification')} — ${nominee.displayName}`
          : filter === 'registration'
            ? `${L(lang, 'Registration & validity', 'Inscription et validité')} — ${nominee.displayName}`
            : `${L(lang, 'Submitted evidence', 'Preuves soumises')} — ${nominee.displayName}`;

    const items = submission.snapshot.items.filter((i) => {
      if (!i.key.startsWith(`${nominee.id}:`)) return false;
      if (filter === 'experience') return i.evidenceType === 'work_passport_record';
      if (filter === 'registration') return i.evidenceType === 'credential' || i.label.toLowerCase().includes('registration');
      if (filter === 'qualification') return i.evidenceType === 'submission_document' || i.evidenceType === 'credential';
      return true;
    });
    const docs = nominee.submittedDocs.filter((d) => {
      if (filter === 'qualification') return d.docType === 'certificate' || d.docType === 'cv';
      if (filter === 'registration') return d.docType === 'registration';
      return true;
    });

    body = (
      <div className="space-y-3 text-xs">
        <p className="text-[#52616B]">
          {L(lang, 'Source: captured snapshot from', 'Source : instantané capturé de')} <strong>{submission.submissionRef}</strong> ({submission.snapshot.capturedAt}).
        </p>
        {items.length === 0 && docs.length === 0
          ? renderEmpty(
              'No matching evidence was captured in this submission snapshot. This is recorded as an evidence gap.',
              'Aucune preuve correspondante n’a été capturée dans cet instantané. Ceci est consigné comme une lacune.'
            )
          : (
            <>
              {items.map((item) => (
                <div key={item.key} className="rounded border border-[#D9E0E3] bg-white p-3 space-y-1">
                  <div className="flex flex-wrap justify-between gap-2">
                    <strong className="text-[#101820]">{item.label}</strong>
                    <span className="rounded bg-[#EEF6FA] px-1.5 py-0.5 text-[10px] font-medium text-[#176480]">
                      {labelEvidenceConfidence(lang, item.verificationSource)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#52616B]">{item.scope}</p>
                  {item.fields.startDate && (
                    <p className="tabular-nums text-[#52616B]">
                      {item.fields.startDate} – {item.fields.isOngoing ? presentLabel(lang) : item.fields.endDate ?? '—'}
                    </p>
                  )}
                  {item.fields.validity && (
                    <p className={item.fields.validity === 'current' ? 'text-[#35642B] font-medium' : 'text-[#B42318] font-medium'}>
                      {L(lang, 'Credential validity:', 'Validité du titre :')} {item.fields.validity}
                    </p>
                  )}
                  {item.fields.description && <p className="text-[#101820]">{item.fields.description}</p>}
                </div>
              ))}
              {docs.map((doc) => (
                <div key={doc.id} className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-1">
                  <div className="flex flex-wrap justify-between gap-2">
                    <strong className="text-[#101820]">{doc.title}</strong>
                    <span className="text-[10px] text-[#52616B]">{labelDocType(lang, doc.docType)}</span>
                  </div>
                  <p className="text-[11px] text-[#52616B]">
                    {doc.fileName} · {labelEvidenceConfidence(lang, doc.verificationStatus)}
                  </p>
                  {(doc.noteEn || doc.noteFr) && (
                    <p className="text-[#101820]">{lang === 'fr' ? doc.noteFr ?? doc.noteEn : doc.noteEn ?? doc.noteFr}</p>
                  )}
                </div>
              ))}
            </>
          )}
      </div>
    );
  } else if (target.kind === 'tor_source') {
    const { sourceRef, criterionTitle } = target;
    title = `${L(lang, 'TOR source citation', 'Citation source du TDR')}`;
    const doc = (assignment.sourceDocuments ?? []).find(
      (d) => d.id === sourceRef.docId || (!sourceRef.docId && d.isSample && d.name === assignment.torSourceDoc)
    );
    body = (
      <div className="space-y-3 text-xs">
        <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-1">
          <strong className="text-[#101820]">{criterionTitle}</strong>
          <p className="text-[#52616B]">
            {sourceRef.section ?? L(lang, 'Section unspecified', 'Section non précisée')} · {sourceRef.page ?? L(lang, 'Page unknown', 'Page inconnue')}
          </p>
          {sourceRef.quote && (
            <blockquote className="mt-2 border-l-2 border-[#176480] pl-2.5 italic text-[#101820]">
              “{sourceRef.quote}”
            </blockquote>
          )}
        </div>
        {doc ? (
          <div className="rounded border border-[#D9E0E3] bg-white p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="inline-flex items-center gap-1.5 text-[#101820]">
                <FileText className="h-3.5 w-3.5 text-[#176480]" aria-hidden="true" />
                {doc.name} (v{doc.version})
              </strong>
              <span className="rounded bg-[#EEF6FA] px-1.5 py-0.5 text-[10px] font-medium text-[#176480]">
                {labelSourceDocCategory(lang, doc.category)} · {labelExtractionStatus(lang, doc.extractionStatus)}
              </span>
            </div>
            {doc.truncated && (
              <div className="rounded border border-[#F2D3A8] bg-[#FDF4E7] px-2.5 py-1.5 text-[11px] text-[#8A4B00]">
                {L(
                  lang,
                  'This document exceeded local extraction limits and its preview is truncated.',
                  'Ce document dépasse les limites locales d’extraction et son aperçu est tronqué.'
                )}
              </div>
            )}
            <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded bg-[#F8F8F8] p-2.5 text-[11px] text-[#101820]">
              {doc.extractedText || L(lang, 'No extracted text available for this file.', 'Aucun texte extrait disponible.')}
            </pre>
          </div>
        ) : (
          renderEmpty(
            `Source document reference: ${assignment.torSourceDoc}. Full document text is not attached to this assignment.`,
            `Référence source : ${assignment.torSourceDoc}. Le texte intégral du document n’est pas joint à cette mission.`
          )
        )}
      </div>
    );
  } else if (target.kind === 'submission') {
    const { submission } = target;
    title = `${submission.submissionRef} (v${submission.versionNumber})`;
    body = (
      <div className="space-y-3 text-xs">
        <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-1">
          <strong className="text-[#101820]">{lang === 'fr' ? submission.bidderNameFr : submission.bidderNameEn}</strong>
          <p className="text-[#52616B]">
            {labelDeadlineStatus(lang, submission.deadlineStatus)} · {submission.receivedAt} · {submission.snapshot.items.length} {L(lang, 'snapshot items', 'éléments capturés')}
          </p>
        </div>
        {submission.financial.sealed && (
          <div className="flex items-center gap-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3 text-[#8A4B00]">
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{L(lang, 'Financial envelope sealed and restricted.', 'Enveloppe financière scellée et restreinte.')}</span>
          </div>
        )}
        <div className="space-y-1.5">
          <strong className="text-[#101820]">{L(lang, 'Completeness checks', 'Contrôles de complétude')}</strong>
          {submission.completenessChecks.map((c) => (
            <div key={c.id} className="flex justify-between gap-2 rounded border border-[#D9E0E3] p-2">
              <span>{lang === 'fr' ? c.labelFr : c.labelEn}</span>
              <span className={c.complete ? 'font-medium text-[#35642B]' : 'font-medium text-[#B42318]'}>
                {c.complete ? L(lang, 'Complete', 'Complet') : L(lang, 'Missing', 'Manquant')}
              </span>
            </div>
          ))}
        </div>
        <div className="space-y-1.5">
          <strong className="text-[#101820]">{L(lang, 'Proposal summaries', 'Résumés de proposition')}</strong>
          <p className="rounded bg-[#F8F8F8] p-2 text-[#52616B]">{submission.proposal.methodologySummary}</p>
          <p className="rounded bg-[#F8F8F8] p-2 text-[#52616B]">{submission.proposal.workPlanSummary}</p>
          <p className="rounded bg-[#F8F8F8] p-2 text-[#52616B]">{submission.proposal.deliverablesSummary}</p>
        </div>
      </div>
    );
  } else if (target.kind === 'clarification') {
    const { clarification } = target;
    title = `${L(lang, 'Clarification', 'Demande de précision')} · ${labelClarificationScope(lang, clarification.scope)}`;
    body = (
      <div className="space-y-3 text-xs">
        <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-1">
          <div className="flex justify-between gap-2">
            <strong>{clarification.submissionId}</strong>
            <span className="text-[#176480]">{labelClarificationStatus(lang, clarification.status)}</span>
          </div>
          <p className="tabular-nums text-[11px] text-[#52616B]">{L(lang, 'Requested:', 'Demandée le :')} {clarification.requestedAt}</p>
          <p className="mt-1 text-[#101820]">{clarification.question}</p>
          <p className="text-[11px] text-[#52616B]">
            {lang === 'fr' ? clarification.ruleReasonFr : clarification.ruleReasonEn}
          </p>
        </div>
        {clarification.responseText ? (
          <div className="rounded border border-[#C5DEC0] bg-[#EEF5EC] p-3 space-y-1">
            <strong className="text-[#35642B]">{L(lang, 'Response', 'Réponse')} ({clarification.respondedAt ?? '—'})</strong>
            <p className="text-[#101820]">{clarification.responseText}</p>
          </div>
        ) : (
          renderEmpty('No response received yet.', 'Aucune réponse reçue pour le moment.')
        )}
      </div>
    );
  } else if (target.kind === 'report') {
    const { report } = target;
    title = `${L(lang, 'Report', 'Rapport')} v${report.versionNumber} (${labelReportStatus(lang, report.status)})`;
    const exp = report.status === 'draft' ? null : exportEvaluationReport(state, actor, report.id, 'markdown');
    body = (
      <div className="space-y-3 text-xs">
        <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-1">
          <p><strong>{L(lang, 'Rubric version:', 'Version de grille :')}</strong> v{report.rubricVersionNumber}</p>
          <p><strong>{L(lang, 'Created:', 'Créé le :')}</strong> {report.createdAt}</p>
          {report.approvedAt && <p><strong>{L(lang, 'Approved:', 'Approuvé le :')}</strong> {report.approvedAt}</p>}
          {report.supersededById && (
            <p className="text-[#8A4B00]">{L(lang, 'Superseded by:', 'Remplacé par :')} {report.supersededById}</p>
          )}
        </div>
        {exp?.ok && exp.content ? (
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-[11px] text-[#101820]">
            {exp.content}
          </pre>
        ) : (
          renderEmpty(
            'Draft report preview is restricted until approved or viewable in the Reports tab.',
            'L’export du rapport brouillon reste bloqué jusqu’à son approbation.'
          )
        )}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#101820]/40"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#D9E0E3] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[36px] items-center gap-1 rounded px-2 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {L(lang, 'Back', 'Retour')}
          </button>
          <h2 className="min-w-0 flex-1 truncate text-center text-sm font-semibold text-[#101820]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={L(lang, 'Close panel', 'Fermer le panneau')}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded text-[#52616B] hover:bg-[#F8F8F8]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{body}</div>
      </div>
    </div>
  );
};
