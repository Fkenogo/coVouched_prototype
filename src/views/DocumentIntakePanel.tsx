import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  FilePlus2,
  FileText,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AssignmentRecord,
  CriterionCategory,
  CriterionScoringRule,
  DemoState,
  Language,
  PersonaId,
  SourceDocumentCategory,
  addManualDocumentText,
  addProposedRequirement,
  applyInstrumentDraftToRubric,
  attachSourceDocument,
  extractTextFromBytes,
  generateInstrumentFromDocuments,
  hasInstitutionalPermission,
  removeProposedRequirement,
  updateProposedRequirement,
  updateProposedRoleWeight,
  validateInstrumentDraft,
} from '../domain';
import {
  labelAmbiguityFlag,
  labelCriterionCategory,
  labelExtractionStatus,
  labelRequirementReviewStatus,
  labelScoringRule,
  labelSourceDocCategory,
} from './evaluationLabels';
import type { DrawerTarget } from './EvidenceDetailDrawer';

interface DocumentIntakePanelProps {
  state: DemoState;
  actor: PersonaId;
  assignment: AssignmentRecord;
  lang: Language;
  onUpdateState: (next: DemoState) => void;
  onNotify: (msg: string) => void;
  onOpenDrawer: (target: DrawerTarget) => void;
}

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);

export const DocumentIntakePanel: React.FC<DocumentIntakePanelProps> = ({
  state,
  actor,
  assignment,
  lang,
  onUpdateState,
  onNotify,
  onOpenDrawer,
}) => {
  const [category, setCategory] = useState<SourceDocumentCategory>('tor');
  const [manualName, setManualName] = useState('');
  const [manualText, setManualText] = useState('');
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [validationMessages, setValidationMessages] = useState<string[]>([]);
  const [amendReason, setAmendReason] = useState('');
  const [amendAuthority, setAmendAuthority] = useState('');

  // Add manual proposed requirement
  const [newRoleTitle, setNewRoleTitle] = useState('Key Expert 1: Team Leader');
  const [newRoleWeight, setNewRoleWeight] = useState('4');
  const [newReqTitle, setNewReqTitle] = useState('');
  const [newReqMandatory, setNewReqMandatory] = useState<'yes' | 'no'>('no');
  const [newReqWeight, setNewReqWeight] = useState('25');
  const [newReqMax, setNewReqMax] = useState('25');
  const [newReqEvidence, setNewReqEvidence] = useState('');

  const docs = assignment.sourceDocuments ?? [];
  const draft = assignment.instrumentDraft;
  // Terms of reference and rubric drafts are separate permissions. The domain checks the same ones.
  const canManageTor = hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'tor.manage');
  const canEditRubric = hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'rubric.edit');
  const validation = draft
    ? validateInstrumentDraft(draft, assignment.evaluationMethod)
    : null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const extracted = await extractTextFromBytes(file.name, bytes);
    const res = attachSourceDocument(state, actor, assignment.id, {
      name: file.name,
      category,
      format: extracted.format,
      sizeBytes: bytes.byteLength,
      extractionStatus: extracted.status,
      extractionNoteEn: extracted.noteEn,
      extractionNoteFr: extracted.noteFr,
      extractedText: extracted.extractedText,
      sections: extracted.sections,
      truncated: extracted.truncated,
    });
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    const docId = (res.data as { documentId?: string } | undefined)?.documentId;
    if (docId && extracted.extractedText.trim()) {
      setSelectedDocIds((prev) => Array.from(new Set([...prev, docId])));
    }
    onUpdateState(res.nextState);
    onNotify(
      extracted.status === 'extracted' || extracted.status === 'partial'
        ? L(lang, `Uploaded & extracted locally: ${file.name}`, `Téléversé et extrait localement : ${file.name}`)
        : L(lang, `Uploaded with warning: ${file.name}`, `Téléversé avec avertissement : ${file.name}`)
    );
  };

  const toggleDoc = (id: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded border border-[#D9E0E3] bg-[#EEF6FA] p-3 text-xs text-[#176480]">
        <strong>{L(lang, 'Local-only synthetic processing', 'Traitement local synthétique uniquement')}</strong>
        <p className="mt-0.5 text-[#101820]">
          {L(
            lang,
            'PDF, DOCX, TXT, MD and CSV files are parsed directly in your browser (2 MB max; stored in localStorage for this demo only). No document is sent to external AI services or servers. XLSX spreadsheets must be exported as CSV or entered manually.',
            'Les fichiers PDF, DOCX, TXT, MD et CSV sont analysés localement dans votre navigateur (2 Mo max ; stockés uniquement dans localStorage). Aucun document n’est envoyé à un serveur ou une IA externe. Les fichiers XLSX doivent être exportés en CSV ou saisis manuellement.'
          )}
        </p>
      </div>

      {errorMsg && (
        <div role="alert" className="rounded border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B42318]">
          {errorMsg}
        </div>
      )}

      {/* Upload & manual entry */}
      {!canManageTor && (
        <p role="status" data-testid="tor-manage-readonly" className="rounded border border-[#D9E0E3] bg-[#F8F8F8] px-3 py-2 text-xs text-[#52616B]">
          {L(
            lang,
            'Read-only: uploading terms of reference and source documents requires the Manage terms of reference permission.',
            'Lecture seule : le téléversement des termes de référence et des documents sources exige la permission Gérer les termes de référence.'
          )}
        </p>
      )}
      <fieldset disabled={!canManageTor} className="min-w-0 space-y-4 disabled:opacity-60">
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#101820]">
            <Upload className="h-4 w-4 text-[#176480]" aria-hidden="true" />
            {L(lang, 'Upload source document', 'Téléverser un document source')}
          </h2>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as SourceDocumentCategory)}
            className="min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
            aria-label={L(lang, 'Document category', 'Catégorie du document')}
          >
            <option value="tor">{labelSourceDocCategory(lang, 'tor')}</option>
            <option value="procurement_instructions">{labelSourceDocCategory(lang, 'procurement_instructions')}</option>
            <option value="evaluation_schedule">{labelSourceDocCategory(lang, 'evaluation_schedule')}</option>
            <option value="amendment">{labelSourceDocCategory(lang, 'amendment')}</option>
            <option value="other">{labelSourceDocCategory(lang, 'other')}</option>
          </select>
          <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded border border-dashed border-[#176480] bg-[#F8F8F8] px-3 py-2 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]">
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            <span>{L(lang, 'Choose PDF, DOCX, TXT or CSV', 'Choisir PDF, DOCX, TXT ou CSV')}</span>
            <input
              type="file"
              accept=".pdf,.docx,.txt,.md,.csv,.xlsx,.xls"
              onChange={(e) => void handleFileUpload(e)}
              className="sr-only"
            />
          </label>
        </section>

        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-2.5">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#101820]">
            <FileText className="h-4 w-4 text-[#176480]" aria-hidden="true" />
            {L(lang, 'Manual entry (scanned / unsupported fallback)', 'Saisie manuelle (secours document numérisé)')}
          </h2>
          <input
            type="text"
            value={manualName}
            onChange={(e) => setManualName(e.target.value)}
            placeholder={L(lang, 'Document label (e.g. TOR_Scanned_Excerpt.txt)', 'Libellé du document')}
            className="min-h-[38px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs"
          />
          <textarea
            rows={3}
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder={L(lang, 'Paste TOR excerpts, roles, thresholds, weights…', 'Collez les extraits du TDR, rôles, seuils, poids…')}
            className="w-full rounded border border-[#D9E0E3] p-2 text-xs"
          />
          <button
            type="button"
            onClick={() => {
              const res = addManualDocumentText(state, actor, assignment.id, {
                name: manualName,
                category,
                text: manualText,
              });
              if (res.error) {
                setErrorMsg(res.error);
                return;
              }
              const docId = (res.data as { documentId?: string } | undefined)?.documentId;
              if (docId) setSelectedDocIds((prev) => Array.from(new Set([...prev, docId])));
              setManualName('');
              setManualText('');
              setErrorMsg(null);
              onUpdateState(res.nextState);
              onNotify(L(lang, 'Manual document saved locally.', 'Document manuel enregistré localement.'));
            }}
            className="min-h-[38px] w-full rounded border border-[#176480] bg-white px-3 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
          >
            {L(lang, 'Save manual document', 'Enregistrer le document')}
          </button>
        </section>
      </div>
      </fieldset>

      {/* Attached documents list */}
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#101820]">
            {L(lang, 'Attached source documents', 'Documents sources joints')} ({docs.length})
          </h2>
          {canEditRubric && (
            <button
              type="button"
              disabled={selectedDocIds.length === 0}
              onClick={() => {
                const res = generateInstrumentFromDocuments(state, actor, assignment.id, selectedDocIds);
                if (res.error) {
                  setErrorMsg(res.error);
                  return;
                }
                setValidationMessages([]);
                setErrorMsg(null);
                onUpdateState(res.nextState);
                onNotify(
                  L(
                    lang,
                    `Generated ${(res.data as { itemCount?: number })?.itemCount ?? 0} proposed requirement(s) for human review.`,
                    `${(res.data as { itemCount?: number })?.itemCount ?? 0} exigence(s) proposée(s) générée(s) pour revue humaine.`
                  )
                );
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded bg-[#176480] px-3 text-xs font-medium text-white disabled:opacity-40"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {L(lang, 'Generate proposed instrument', 'Générer l’instrument proposé')}
            </button>
          )}
        </div>

        {docs.length === 0 ? (
          <p className="text-xs text-[#52616B]">
            {L(lang, 'No documents attached yet. Upload a PDF, DOCX, TXT or CSV file above, or enter excerpts manually.', 'Aucun document joint. Téléversez un fichier PDF, DOCX, TXT ou CSV ci-dessus.')}
          </p>
        ) : (
          <div className="space-y-2">
            {docs.map((doc) => {
              const checked = selectedDocIds.includes(doc.id);
              const bad = ['empty', 'unsupported', 'failed', 'scanned_or_unreadable'].includes(doc.extractionStatus);
              return (
                <div key={doc.id} className="rounded border border-[#D9E0E3] p-3 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!canEditRubric || !doc.extractedText.trim()}
                        onChange={() => toggleDoc(doc.id)}
                        className="mt-0.5"
                      />
                      <span>
                        <strong className="text-[#101820]">{doc.name}</strong>{' '}
                        <span className="text-[#52616B]">v{doc.version} · {doc.format.toUpperCase()} · {Math.max(1, Math.round(doc.sizeBytes / 1024))} KB</span>
                      </span>
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-[#F8F8F8] px-1.5 py-0.5 text-[10px] font-medium text-[#52616B]">
                        {labelSourceDocCategory(lang, doc.category)}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          bad ? 'bg-[#FDF4E7] text-[#8A4B00]' : 'bg-[#EEF5EC] text-[#35642B]'
                        }`}
                      >
                        {labelExtractionStatus(lang, doc.extractionStatus)}
                      </span>
                      {doc.truncated && (
                        <span className="rounded bg-[#FDF4E7] px-1.5 py-0.5 text-[10px] font-medium text-[#8A4B00]">
                          {L(lang, 'Truncated', 'Tronqué')}
                        </span>
                      )}
                      {doc.isPublishedChange && (
                        <span className="rounded bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] font-medium text-[#B42318]">
                          {L(lang, 'Review required', 'Revue requise')}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onOpenDrawer({
                            kind: 'tor_source',
                            criterionTitle: doc.name,
                            sourceRef: { docId: doc.id, section: labelSourceDocCategory(lang, doc.category) },
                          })
                        }
                        className="min-h-[30px] rounded border border-[#D9E0E3] bg-white px-2 text-[11px] font-medium text-[#176480]"
                      >
                        {L(lang, 'Preview', 'Aperçu')}
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#52616B]">
                    {lang === 'fr' ? doc.extractionNoteFr : doc.extractionNoteEn}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {!draft && !canEditRubric && (
        <p role="status" data-testid="rubric-edit-readonly" className="rounded border border-[#D9E0E3] bg-[#F8F8F8] px-3 py-2 text-xs text-[#52616B]">
          {L(
            lang,
            'Read-only: generating, editing or applying a proposed rubric requires the Edit rubrics permission.',
            'Lecture seule : générer, modifier ou appliquer une grille proposée exige la permission Modifier les grilles.'
          )}
        </p>
      )}

      {/* Editable Generated Instrument Review */}
      {draft && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#101820]">
                {L(lang, 'Proposed evaluation instrument (human review required)', 'Instrument d’évaluation proposé (revue humaine requise)')}
              </h2>
              <p className="text-[11px] text-[#52616B]">
                {L(
                  lang,
                  'Missing weights, thresholds or mandatory flags are never invented. Review, edit, accept or reject every item before applying to the rubric.',
                  'Les poids, seuils ou caractères obligatoires manquants ne sont jamais inventés. Vérifiez chaque élément avant application à la grille.'
                )}
              </p>
            </div>
            {draft.detectedStagesNoteEn && (
              <span className="rounded bg-[#FDF4E7] px-2 py-1 text-[11px] font-medium text-[#8A4B00]">
                {lang === 'fr' ? draft.detectedStagesNoteFr : draft.detectedStagesNoteEn}
              </span>
            )}
          </div>

          {validation && !validation.valid && (
            <div className="rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3 text-xs text-[#8A4B00] space-y-1">
              <strong className="flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                {L(lang, 'Validation issues to resolve before applying', 'Points de validation à résoudre')}
              </strong>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {validation.issues.map((issue, i) => (
                  <li key={i}>{lang === 'fr' ? issue.messageFr : issue.messageEn}</li>
                ))}
              </ul>
            </div>
          )}

          {validationMessages.length > 0 && (
            <div role="alert" className="rounded border border-[#F5C2C0] bg-[#FEF2F2] p-2.5 text-xs text-[#B42318]">
              {validationMessages.join(' · ')}
            </div>
          )}

          {!canEditRubric && (
            <p role="status" data-testid="rubric-edit-readonly" className="rounded border border-[#D9E0E3] bg-[#F8F8F8] px-3 py-2 text-xs text-[#52616B]">
              {L(
                lang,
                'Read-only: generating, editing or applying a proposed rubric requires the Edit rubrics permission.',
                'Lecture seule : générer, modifier ou appliquer une grille proposée exige la permission Modifier les grilles.'
              )}
            </p>
          )}
          <fieldset disabled={!canEditRubric} className="min-w-0 disabled:opacity-60">
          <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-2">
            <div>
              <h3 className="text-xs font-semibold text-[#101820]">
                {L(lang, 'Role weights (edit once per role)', 'Pondérations par rôle (une seule valeur par rôle)')}
              </h3>
              <p className="text-[11px] text-[#52616B]">
                {L(
                  lang,
                  'Every criterion belonging to the same role shares this position weight.',
                  'Tous les critères d’un même rôle partagent cette pondération.'
                )}
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from(
                draft.items.reduce((acc, item) => {
                  const existing = acc.get(item.roleKey) ?? {
                    roleKey: item.roleKey,
                    title: lang === 'fr' ? item.roleTitleFr : item.roleTitleEn,
                    weights: new Set<number>(),
                    count: 0,
                  };
                  if (item.reviewStatus !== 'rejected') {
                    existing.count += 1;
                    if (item.roleWeightPoints !== null) existing.weights.add(item.roleWeightPoints);
                  }
                  acc.set(item.roleKey, existing);
                  return acc;
                }, new Map<string, { roleKey: string; title: string; weights: Set<number>; count: number }>()).values()
              ).map((role) => {
                const distinct = Array.from(role.weights).sort((a, b) => a - b);
                const hasConflict = distinct.length > 1;
                const sharedWeight = distinct.length === 1 ? distinct[0] : '';
                return (
                  <label
                    key={role.roleKey}
                    className={`block rounded border p-2 text-xs space-y-1 ${
                      hasConflict ? 'border-[#F5C2C0] bg-[#FEF2F2]' : 'border-[#D9E0E3] bg-white'
                    }`}
                  >
                    <span className="block font-medium text-[#101820] truncate" title={role.title}>
                      {role.title}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        step="any"
                        aria-label={`${L(lang, 'Role weight for', 'Poids du rôle')} ${role.title}`}
                        value={sharedWeight}
                        placeholder={hasConflict ? distinct.join(' / ') : '?'}
                        onChange={(e) => {
                          const val = e.target.value === '' ? null : Number(e.target.value);
                          const res = updateProposedRoleWeight(state, actor, assignment.id, role.roleKey, val);
                          if (!res.error) onUpdateState(res.nextState);
                        }}
                        className="min-h-[32px] w-24 rounded border border-[#D9E0E3] bg-white px-2 text-xs text-[#101820]"
                      />
                      <span className="text-[10px] text-[#52616B]">
                        {L(lang, 'pts', 'pts')} · {role.count} {L(lang, 'item(s)', 'crit.')}
                      </span>
                    </div>
                    {hasConflict && (
                      <span className="block text-[10px] font-medium text-[#B42318]">
                        {L(
                          lang,
                          `Conflicting values (${distinct.join(', ')}) — set one weight`,
                          `Valeurs contradictoires (${distinct.join(', ')}) — unifiez`
                        )}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>
          </fieldset>

          <div className="space-y-2.5">
            {draft.items.map((item) => (
              <div
                key={item.id}
                className={`rounded border p-3 text-xs space-y-2 ${
                  item.reviewStatus === 'rejected'
                    ? 'border-[#D9E0E3] bg-[#F8F8F8] opacity-65'
                    : item.ambiguityFlags.length > 0
                      ? 'border-[#F2D3A8] bg-[#FFFCF7]'
                      : 'border-[#D9E0E3] bg-white'
                }`}
              >
                <fieldset disabled={!canEditRubric} className="min-w-0 disabled:opacity-60">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-medium text-[#176480]">{item.roleTitleEn}</span>
                    <input
                      type="text"
                      value={item.titleEn}
                      onChange={(e) => {
                        const res = updateProposedRequirement(state, actor, assignment.id, item.id, {
                          titleEn: e.target.value,
                          titleFr: e.target.value,
                        });
                        if (!res.error) onUpdateState(res.nextState);
                      }}
                      className="mt-0.5 min-h-[34px] w-full rounded border border-[#D9E0E3] bg-white px-2 text-xs font-medium text-[#101820]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="rounded bg-[#F8F8F8] px-1.5 py-0.5 text-[10px] font-medium text-[#52616B]">
                      {labelRequirementReviewStatus(lang, item.reviewStatus)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const res = updateProposedRequirement(state, actor, assignment.id, item.id, {
                          reviewStatus: 'accepted',
                        });
                        if (!res.error) onUpdateState(res.nextState);
                      }}
                      title={L(lang, 'Accept', 'Accepter')}
                      className="inline-flex min-h-[30px] items-center gap-1 rounded bg-[#35642B] px-2 text-[11px] font-medium text-white"
                    >
                      <Check className="h-3 w-3" aria-hidden="true" />
                      {L(lang, 'Accept', 'Accepter')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = updateProposedRequirement(state, actor, assignment.id, item.id, {
                          reviewStatus: 'rejected',
                        });
                        if (!res.error) onUpdateState(res.nextState);
                      }}
                      title={L(lang, 'Reject', 'Rejeter')}
                      className="inline-flex min-h-[30px] items-center gap-1 rounded border border-[#F5C2C0] bg-white px-2 text-[11px] font-medium text-[#B42318]"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = removeProposedRequirement(state, actor, assignment.id, item.id);
                        if (!res.error) onUpdateState(res.nextState);
                      }}
                      title={L(lang, 'Remove', 'Supprimer')}
                      className="inline-flex min-h-[30px] items-center rounded border border-[#D9E0E3] bg-white px-1.5 text-[#52616B]"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                </fieldset>

                {item.ambiguityFlags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {item.ambiguityFlags.map((flag) => (
                      <span key={flag} className="rounded bg-[#FDF4E7] px-1.5 py-0.5 text-[10px] font-medium text-[#8A4B00]">
                        {labelAmbiguityFlag(lang, flag)}
                      </span>
                    ))}
                  </div>
                )}

                <fieldset disabled={!canEditRubric} className="min-w-0 disabled:opacity-60">
                <div className="grid gap-2 sm:grid-cols-5">
                  <label className="space-y-0.5 text-[10px] text-[#52616B]">
                    <span>{L(lang, 'Type', 'Type')}</span>
                    <select
                      value={item.mandatory === true ? 'mandatory' : item.mandatory === false ? 'scored' : 'unclear'}
                      onChange={(e) => {
                        const v = e.target.value;
                        const res = updateProposedRequirement(state, actor, assignment.id, item.id, {
                          mandatory: v === 'mandatory' ? true : v === 'scored' ? false : null,
                        });
                        if (!res.error) onUpdateState(res.nextState);
                      }}
                      className="min-h-[32px] w-full rounded border border-[#D9E0E3] bg-white px-1.5 text-xs text-[#101820]"
                    >
                      <option value="unclear">?</option>
                      <option value="mandatory">{L(lang, 'Mandatory', 'Obligatoire')}</option>
                      <option value="scored">{L(lang, 'Scored', 'Noté')}</option>
                    </select>
                  </label>
                  <label className="space-y-0.5 text-[10px] text-[#52616B]">
                    <span>{L(lang, 'Scoring rule', 'Règle de notation')}</span>
                    <select
                      value={item.scoringRule}
                      onChange={(e) => {
                        const res = updateProposedRequirement(state, actor, assignment.id, item.id, {
                          scoringRule: e.target.value as CriterionScoringRule,
                        });
                        if (!res.error) onUpdateState(res.nextState);
                      }}
                      className="min-h-[32px] w-full rounded border border-[#D9E0E3] bg-white px-1.5 text-xs text-[#101820]"
                    >
                      {item.mandatory === true ? (
                        <>
                          <option value="pass_fail">{labelScoringRule(lang, 'pass_fail')}</option>
                          <option value="threshold_months">{labelScoringRule(lang, 'threshold_months')}</option>
                        </>
                      ) : (
                        <>
                          <option value="weighted_score">{labelScoringRule(lang, 'weighted_score')}</option>
                          <option value="points_scale">{labelScoringRule(lang, 'points_scale')}</option>
                          <option value="threshold_months">{labelScoringRule(lang, 'threshold_months')}</option>
                        </>
                      )}
                    </select>
                  </label>
                  <label className="space-y-0.5 text-[10px] text-[#52616B]">
                    <span>{L(lang, 'Weight %', 'Poids %')}</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={item.mandatory === true}
                      value={item.mandatory === true ? 0 : item.weightPercent ?? ''}
                      placeholder="?"
                      onChange={(e) => {
                        const val = e.target.value === '' ? null : Number(e.target.value);
                        const res = updateProposedRequirement(state, actor, assignment.id, item.id, { weightPercent: val });
                        if (!res.error) onUpdateState(res.nextState);
                      }}
                      className="min-h-[32px] w-full rounded border border-[#D9E0E3] bg-white px-2 text-xs text-[#101820] disabled:bg-[#F1F4F6]"
                    />
                  </label>
                  <label className="space-y-0.5 text-[10px] text-[#52616B]">
                    <span>{L(lang, 'Max pts', 'Max pts')}</span>
                    <input
                      type="number"
                      min={1}
                      disabled={item.mandatory === true}
                      value={item.mandatory === true ? 100 : item.maxPoints ?? ''}
                      placeholder="?"
                      onChange={(e) => {
                        const val = e.target.value === '' ? null : Number(e.target.value);
                        const res = updateProposedRequirement(state, actor, assignment.id, item.id, { maxPoints: val });
                        if (!res.error) onUpdateState(res.nextState);
                      }}
                      className="min-h-[32px] w-full rounded border border-[#D9E0E3] bg-white px-2 text-xs text-[#101820] disabled:bg-[#F1F4F6]"
                    />
                  </label>
                  <label className="space-y-0.5 text-[10px] text-[#52616B]">
                    <span>{L(lang, 'Min months', 'Min mois')}</span>
                    <input
                      type="number"
                      min={0}
                      value={item.minimumThresholdMonths ?? ''}
                      placeholder="—"
                      onChange={(e) => {
                        const val = e.target.value === '' ? undefined : Number(e.target.value);
                        const res = updateProposedRequirement(state, actor, assignment.id, item.id, { minimumThresholdMonths: val });
                        if (!res.error) onUpdateState(res.nextState);
                      }}
                      className="min-h-[32px] w-full rounded border border-[#D9E0E3] bg-white px-2 text-xs text-[#101820]"
                    />
                  </label>
                </div>
                </fieldset>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#52616B]">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenDrawer({
                        kind: 'tor_source',
                        criterionTitle: item.titleEn,
                        sourceRef: {
                          docId: item.sourceDocId,
                          section: item.sourceSection,
                          page: item.sourcePage,
                          quote: item.sourceQuote,
                        },
                      })
                    }
                    className="underline text-[#176480] hover:text-[#124F66]"
                  >
                    {item.sourceDocName} · {item.sourceSection ?? L(lang, 'Section unspecified', 'Section non précisée')} · {item.sourcePage ?? L(lang, 'Page unknown', 'Page inconnue')}
                  </button>
                  <span>
                    {L(lang, 'Role wt', 'Poids rôle')}: <strong>{item.roleWeightPoints ?? '?'}</strong> · {labelCriterionCategory(lang, item.category)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Add manual requirement */}
          <fieldset disabled={!canEditRubric} className="min-w-0 disabled:opacity-60">
          <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#101820]">
              <Plus className="h-3.5 w-3.5 text-[#176480]" aria-hidden="true" />
              {L(lang, 'Add manual requirement', 'Ajouter une exigence manuellement')}
            </h3>
            <div className="grid gap-2 sm:grid-cols-4">
              <input value={newRoleTitle} onChange={(e) => setNewRoleTitle(e.target.value)} placeholder="Role" className="min-h-[34px] rounded border border-[#D9E0E3] bg-white px-2 text-xs" />
              <input type="number" min={1} value={newRoleWeight} onChange={(e) => setNewRoleWeight(e.target.value)} placeholder="Role wt" className="min-h-[34px] rounded border border-[#D9E0E3] bg-white px-2 text-xs" />
              <input value={newReqTitle} onChange={(e) => setNewReqTitle(e.target.value)} placeholder={L(lang, 'Criterion title', 'Titre du critère')} className="min-h-[34px] rounded border border-[#D9E0E3] bg-white px-2 text-xs sm:col-span-2" />
              <select value={newReqMandatory} onChange={(e) => setNewReqMandatory(e.target.value as 'yes' | 'no')} className="min-h-[34px] rounded border border-[#D9E0E3] bg-white px-2 text-xs">
                <option value="no">{L(lang, 'Scored', 'Noté')}</option>
                <option value="yes">{L(lang, 'Mandatory', 'Obligatoire')}</option>
              </select>
              <input type="number" value={newReqWeight} onChange={(e) => setNewReqWeight(e.target.value)} placeholder="%" className="min-h-[34px] rounded border border-[#D9E0E3] bg-white px-2 text-xs" />
              <input type="number" value={newReqMax} onChange={(e) => setNewReqMax(e.target.value)} placeholder="Max" className="min-h-[34px] rounded border border-[#D9E0E3] bg-white px-2 text-xs" />
              <input value={newReqEvidence} onChange={(e) => setNewReqEvidence(e.target.value)} placeholder={L(lang, 'Required evidence', 'Preuve requise')} className="min-h-[34px] rounded border border-[#D9E0E3] bg-white px-2 text-xs" />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newReqTitle.trim()) return;
                const roleKey = `role-${newRoleTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`;
                const res = addProposedRequirement(state, actor, assignment.id, {
                  roleKey,
                  roleTitleEn: newRoleTitle.trim(),
                  roleTitleFr: newRoleTitle.trim(),
                  roleKind: /firm|proposal|cabinet/i.test(newRoleTitle) ? 'firm' : 'expert',
                  roleWeightPoints: Number(newRoleWeight) || null,
                  category: 'specific_experience' as CriterionCategory,
                  mandatory: newReqMandatory === 'yes',
                  titleEn: newReqTitle.trim(),
                  titleFr: newReqTitle.trim(),
                  descriptionEn: newReqTitle.trim(),
                  descriptionFr: newReqTitle.trim(),
                  maxPoints: newReqMandatory === 'yes' ? 100 : Number(newReqMax) || null,
                  weightPercent: newReqMandatory === 'yes' ? 0 : Number(newReqWeight) || null,
                  scoringRule: newReqMandatory === 'yes' ? 'pass_fail' : 'weighted_score',
                  acceptableEvidenceEn: newReqEvidence.trim() || 'Document or verified Work Passport record',
                  acceptableEvidenceFr: newReqEvidence.trim() || 'Document ou fiche Work Passport vérifiée',
                  sourceDocId: docs[0]?.id ?? 'manual',
                  sourceDocName: docs[0]?.name ?? 'Manual entry',
                });
                if (!res.error) {
                  setNewReqTitle('');
                  onUpdateState(res.nextState);
                }
              }}
              className="min-h-[34px] rounded border border-[#176480] bg-white px-3 text-xs font-medium text-[#176480]"
            >
              {L(lang, 'Add requirement', 'Ajouter l’exigence')}
            </button>
          </div>
          </fieldset>

          {/* Apply validated draft to rubric / amendment */}
          <fieldset disabled={!canEditRubric} className="min-w-0 disabled:opacity-60">
          <div className="rounded border border-[#C5DEC0] bg-[#EEF5EC] p-3 space-y-2">
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={amendReason}
                onChange={(e) => setAmendReason(e.target.value)}
                placeholder={L(lang, 'Amendment reason (if rubric is locked)', 'Motif d’amendement (si grille verrouillée)')}
                className="min-h-[34px] rounded border border-[#D9E0E3] bg-white px-2 text-xs"
              />
              <input
                type="text"
                value={amendAuthority}
                onChange={(e) => setAmendAuthority(e.target.value)}
                placeholder={L(lang, 'Authorising authority (optional)', 'Autorité compétente (facultatif)')}
                className="min-h-[34px] rounded border border-[#D9E0E3] bg-white px-2 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const res = applyInstrumentDraftToRubric(state, actor, assignment.id, amendReason, amendAuthority);
                if (res.error === 'instrument_validation_failed') {
                  const issues = (res.data as { issues?: { messageEn: string; messageFr: string }[] })?.issues ?? [];
                  setValidationMessages(issues.map((i) => (lang === 'fr' ? i.messageFr : i.messageEn)));
                  return;
                }
                if (res.error) {
                  setErrorMsg(res.error);
                  return;
                }
                setValidationMessages([]);
                setErrorMsg(null);
                onUpdateState(res.nextState);
                onNotify(
                  L(
                    lang,
                    'Draft rubric created from reviewed instrument. Review and approve in the Rubric tab.',
                    'Grille brouillon créée. Vérifiez et approuvez dans l’onglet Grille.'
                  )
                );
              }}
              className="min-h-[38px] rounded bg-[#35642B] px-4 text-xs font-medium text-white"
            >
              {L(lang, 'Apply validated instrument to draft rubric', 'Appliquer à la grille brouillon')}
            </button>
          </div>
          </fieldset>
        </section>
      )}
    </div>
  );
};
