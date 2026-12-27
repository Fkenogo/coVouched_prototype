import React, { useEffect, useRef, useState } from 'react';
import {
  acceptRelatedExperience,
  evidenceNotice,
  fieldLabel,
  formatYears,
  getCandidateDashboard,
  reasonText,
  sourceLinks,
  mandatoryText,
  evidenceText,
  mayReview,
  roleLabel,
  sourceLabel,
  type AssignmentRecord,
  type CandidateDashboard,
  type DemoState,
  type EngagementType,
  type EvaluationResult,
  type ExperiencePeriod,
  type ExperienceSummary,
  type Language,
  type PersonaId,
  type TeamCell,
} from '../domain';
import { EvidenceWarning } from './EvidenceWarning';
import { SourceAction } from './SourceAction';
import { labelAssessmentStatus } from '../views/evaluationLabels';

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);
const card = 'rounded-lg border border-[#D9E0E3] bg-white p-3';
const muted = 'text-xs text-[#52616B]';

interface Props {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  assignment: AssignmentRecord;
  memberKey: string;
  submissionId?: string;
  run: (res: EvaluationResult, done?: string) => boolean;
  onClose: () => void;
}

const ENGAGEMENT: Record<EngagementType, [string, string]> = {
  employment: ['employment', 'emploi'],
  contract: ['contract', 'contrat'],
  consultancy: ['consultancy', 'consultance'],
  freelance: ['freelance', 'indépendant'],
  project: ['project', 'projet'],
  internship: ['internship', 'stage'],
  volunteer: ['volunteer', 'bénévolat'],
  learning: ['learning', 'formation'],
};

const month = (value: string | undefined) => (value && /^\d{4}-\d{2}$/.test(value) ? Number(value.slice(0, 4)) * 12 + Number(value.slice(5, 7)) - 1 : null);

const kindText = (lang: Language, p: ExperiencePeriod, relatedAllowed: boolean) =>
  p.kind === 'relevant'
    ? L(lang, 'Relevant', 'Pertinente')
    : p.kind === 'accepted'
      ? L(lang, 'Related, accepted by a reviewer', 'Proche, acceptée par un évaluateur')
      : relatedAllowed
        ? L(lang, 'Related, awaiting review', 'Proche, en attente d’examen')
        : L(lang, 'Not counted for this requirement', 'Non comptée pour cette exigence');

/** Bars share one time axis; a year-only period has no bar because no month is assumed. */
const Timeline: React.FC<{ lang: Language; periods: ExperiencePeriod[]; relatedAllowed: boolean }> = ({ lang, periods, relatedAllowed }) => {
  const span = (p: ExperiencePeriod): [number, number] | null => {
    const from = month(p.start);
    return from === null || p.months === 0 ? null : [from, from + p.months - 1];
  };
  const spans = periods.map(span);
  const all = spans.filter((s): s is [number, number] => s !== null);
  const first = Math.min(...all.map((s) => s[0]));
  const last = Math.max(...all.map((s) => s[1]));
  const width = Math.max(1, last - first + 1);
  return (
    <ol className="space-y-2" data-testid="experience-timeline">
      {periods.map((p, i) => (
        <li key={p.record.item.key} className="text-xs">
          <div className="flex flex-wrap justify-between gap-x-2">
            <strong className="break-words">{p.record.item.label}</strong>
            <span className="text-[#52616B]">
              {p.start || '—'} → {p.ongoing ? L(lang, 'ongoing', 'en cours') : p.end || '—'} · {p.yearOnly && p.months === 0 ? L(lang, 'year only, not counted', 'année seule, non comptée') : formatYears(p.months, lang)}
            </span>
          </div>
          <div className="relative my-1 h-3 rounded bg-[#F2F4F5]" aria-hidden="true">
            {spans[i] && (
              <span
                className={`absolute inset-y-0 rounded ${p.kind === 'related' ? 'border border-dashed border-[#52616B] bg-white' : p.confirmed ? 'bg-[#176480]' : 'bg-[#9CC3D3]'}`}
                style={{ left: `${((spans[i]![0] - first) / width) * 100}%`, width: `${Math.max(1, ((spans[i]![1] - spans[i]![0] + 1) / width) * 100)}%` }}
              />
            )}
          </div>
          <p className="text-[#52616B]">
            {kindText(lang, p, relatedAllowed)} · {p.confirmed ? L(lang, 'confirmed', 'confirmée') : L(lang, 'self-declared', 'déclarée')}
            {p.overlapMonths > 0 && ` · ${L(lang, `${p.overlapMonths} month(s) overlap another record and count once`, `${p.overlapMonths} mois chevauchent une autre expérience et comptent une fois`)}`}
            {p.record.item.fields.engagementType === 'consultancy' && ` · ${L(lang, 'consultancy', 'consultance')}`}
          </p>
          {p.acceptance && <p className="text-[#52616B]">{L(lang, 'Reason', 'Motif')}: {p.acceptance.reason} ({p.acceptance.at})</p>}
        </li>
      ))}
    </ol>
  );
};

const Experience: React.FC<Props & { summary: ExperienceSummary }> = ({ state, lang, actor, assignment, memberKey, run, summary }) => {
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [ack, setAck] = useState('');
  const notice = Object.values(reasons).some((r) => r.trim()) ? evidenceNotice(state, assignment.id, memberKey) : null;
  const allowed = mayReview(state, actor, assignment.id);
  const figures: [string, number][] = [
    [L(lang, 'Required duration', 'Durée requise'), summary.required],
    [L(lang, 'Documented qualifying', 'Durée admissible documentée'), summary.documented],
    [L(lang, 'Outstanding', 'Restant à justifier'), summary.outstanding],
    [L(lang, 'Confirmed periods', 'Périodes confirmées'), summary.confirmed],
    [L(lang, 'Self-declared only', 'Seulement déclarées'), summary.selfDeclaredOnly],
    ...(summary.criterion.allowRelatedExperience ? ([[L(lang, 'Related, awaiting review', 'Proche, en attente d’examen'), summary.relatedAwaiting]] as [string, number][]) : []),
    [L(lang, 'Overlap (counted once)', 'Chevauchement (compté une fois)'), summary.overlapping],
  ];
  const awaiting = summary.periods.filter((p) => p.kind === 'related');
  return (
    <div className="space-y-2 border-t border-[#D9E0E3] pt-2 first:border-0 first:pt-0">
      <h5 className="text-xs font-semibold">{summary.criterion.titleEn}</h5>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {figures.map(([label, value]) => (
          <div key={label} className="rounded border border-[#D9E0E3] p-2">
            <dt className="text-[11px] text-[#52616B]">{label}</dt>
            <dd className="text-sm font-semibold">{formatYears(value, lang)}</dd>
          </div>
        ))}
      </dl>
      {summary.documented !== summary.fromMatched && (
        <p className={muted}>
          {L(
            lang,
            `Includes related experience a reviewer accepted; matched records alone give ${formatYears(summary.fromMatched, lang)}. The recorded result and score do not change until a reviewer records a decision.`,
            `Inclut l’expérience proche acceptée par un évaluateur ; les expériences correspondantes seules donnent ${formatYears(summary.fromMatched, lang)}. Le résultat et la note ne changent qu’après une décision d’évaluateur.`
          )}
        </p>
      )}
      {summary.incomplete && <p className="text-xs text-[#93370D]">{L(lang, 'Some dates give only the year, so this total is incomplete. No month is assumed.', 'Certaines dates n’indiquent que l’année : le total est incomplet. Aucun mois n’est supposé.')}</p>}
      {summary.periods.length === 0 ? (
        <p className={muted}>{L(lang, 'No permitted record with dates.', 'Aucune expérience datée autorisée.')}</p>
      ) : (
        <Timeline lang={lang} periods={summary.periods} relatedAllowed={Boolean(summary.criterion.allowRelatedExperience)} />
      )}
      {allowed && summary.criterion.allowRelatedExperience && awaiting.length > 0 && (
        <fieldset className="min-w-0 space-y-2">
          <legend className="text-xs font-semibold">{L(lang, 'Accept related experience (the approved requirements allow it)', 'Accepter une expérience proche (les exigences approuvées l’autorisent)')}</legend>
          <EvidenceWarning lang={lang} notice={notice} ack={ack} onAck={setAck} />
          {awaiting.map((p) => {
            const id = p.record.item.refId;
            return (
              <div key={id} className="flex flex-wrap items-end gap-2">
                <label className="min-w-[200px] flex-1">
                  <span className={muted}>{p.record.item.label} — {L(lang, 'reason (required)', 'motif (obligatoire)')}</span>
                  <input className="min-h-[38px] w-full rounded border border-[#D9E0E3] px-2 text-sm" value={reasons[id] ?? ''} onChange={(e) => setReasons({ ...reasons, [id]: e.target.value })} />
                </label>
                <button
                  type="button"
                  className="min-h-[38px] rounded border border-[#D9E0E3] px-3 text-xs font-medium text-[#176480] disabled:opacity-40"
                  disabled={!reasons[id]?.trim() || (Boolean(notice) && ack !== notice!.token)}
                  onClick={() => run(acceptRelatedExperience(state, actor, assignment.id, memberKey, summary.criterion.id, id, reasons[id], ack), L(lang, 'Related experience accepted.', 'Expérience proche acceptée.')) && setAck('')}
                >
                  {L(lang, 'Accept', 'Accepter')}
                </button>
              </div>
            );
          })}
        </fieldset>
      )}
    </div>
  );
};

const TABS = [
  ['summary', 'Summary', 'Résumé'],
  ['requirements', 'Requirement assessment', 'Évaluation des exigences'],
  ['passport', 'Work Passport', 'Passeport de travail'],
  ['experience', 'Experience', 'Expérience'],
  ['history', 'Review history', 'Historique d’examen'],
] as const;
type Tab = (typeof TABS)[number][0];

/** One candidate in one role of one submission. Every panel stays mounted so typed text survives a tab change. */
export const CandidateDetail: React.FC<
  Props & { banners: React.ReactNode; requirements: React.ReactNode }
> = (props) => {
  const { state, lang, actor, assignment, memberKey, submissionId, onClose, banners, requirements } = props;
  const [tab, setTab] = useState<Tab>('summary');
  const heading = useRef<HTMLHeadingElement>(null);
  const tabs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  useEffect(() => {
    heading.current?.focus();
  }, []);
  const data = getCandidateDashboard(state, actor, assignment.id, memberKey, submissionId);
  const back = (
    <button type="button" className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#176480] focus-visible:outline-2 focus-visible:outline-[#176480]" onClick={onClose}>
      {L(lang, '← Back to matrix', '← Retour à la matrice')}
    </button>
  );
  if (!data) return <div className={card}>{back}<p className={muted}>{L(lang, 'This candidate can no longer be shown.', 'Cette candidature ne peut plus être affichée.')}</p></div>;
  const { row } = data;
  const links = sourceLinks(state, actor, assignment.id, memberKey, submissionId);
  const who = (id: string) => state.people[id as Exclude<PersonaId, 'visitor'>]?.fullName ?? id;
  const decisions = row.cells.flatMap((c) => c.history.map((d) => ({ d, title: c.criterion.titleEn }))).sort((a, b) => a.d.updatedAt.localeCompare(b.d.updatedAt));
  const gaps = row.cells.filter((c) => c.criterion.mandatory && (c.status === 'not_met' || c.status === 'not_evidenced' || c.status === 'partly_met'));
  const h4 = 'mb-1 text-xs font-semibold uppercase tracking-wide text-[#52616B]';
  const titles = (cells: TeamCell[], none: string) =>
    cells.length === 0 ? <p className={muted}>{none}</p> : <ul className="list-disc pl-5 text-xs">{cells.map((c) => <li key={c.criterion.id}>{c.criterion.titleEn}</li>)}</ul>;
  const move = (e: React.KeyboardEvent, index: number) => {
    const to = e.key === 'ArrowRight' ? index + 1 : e.key === 'ArrowLeft' ? index - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const next = TABS[(to + TABS.length) % TABS.length][0];
    setTab(next);
    tabs.current[next]?.focus();
  };
  const panel = (id: Tab, children: React.ReactNode) => (
    <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} hidden={tab !== id} tabIndex={0} className="space-y-3">
      {children}
    </div>
  );

  return (
    <div className="space-y-3" data-testid="candidate-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 ref={heading} tabIndex={-1} className="text-base font-semibold">{row.member.name} — {data.role.titleEn}</h3>
          <p className={muted}>{data.reference} · {lang === 'fr' ? data.assignmentTitleFr : data.assignmentTitleEn}</p>
        </div>
        {back}
      </div>
      {banners}
      <div role="tablist" aria-label={L(lang, 'Candidate detail', 'Détail de la candidature')} className="flex gap-1 overflow-x-auto border-b border-[#D9E0E3]">
        {TABS.map(([id, en, fr], i) => (
          <button
            key={id}
            ref={(el) => { tabs.current[id] = el; }}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            onKeyDown={(e) => move(e, i)}
            className={`min-h-[40px] shrink-0 border-b-2 px-3 text-xs font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#176480] ${tab === id ? 'border-[#176480] text-[#176480]' : 'border-transparent text-[#52616B]'}`}
          >
            {id === 'passport' && data.fromCv ? L(lang, 'CV record', 'Dossier CV') : L(lang, en, fr)}
          </button>
        ))}
      </div>

      {panel('summary', (
        <>
          <p className={muted}>
            {row.evaluation
              ? L(lang, `Evidence snapshot: evaluation v${row.evaluation.version}, taken ${row.evaluation.snapshot.capturedAt}, requirements v${data.rubricVersion}`, `Instantané des preuves : évaluation v${row.evaluation.version} du ${row.evaluation.snapshot.capturedAt}, exigences v${data.rubricVersion}`)
              : L(lang, 'No current evidence snapshot.', 'Aucun instantané à jour.')}
          </p>
          <div className="grid gap-3 lg:grid-cols-2">
            <section className={card}>
              <h4 className={h4}>{L(lang, 'Mandatory compliance', 'Conformité obligatoire')}</h4>
              <p className="text-sm font-semibold">{mandatoryText(row, lang)}</p>
            </section>
            <section className={card}>
              <h4 className={h4}>{L(lang, 'Score', 'Note')}</h4>
              <p className="text-sm font-semibold">
                {!data.weighted
                  ? L(lang, 'Compliance only: no score', 'Conformité seule : pas de note')
                  : row.score === null
                    ? L(lang, 'Not scored', 'Non noté')
                    : `${row.score}/100${row.weightedScore === null ? '' : ` · ${L(lang, 'weighted', 'pondérée')} ${row.weightedScore}/${data.role.weightPoints}`}`}
              </p>
            </section>
            <section className={card}>
              <h4 className={h4}>{L(lang, 'Open gaps', 'Écarts ouverts')}</h4>
              {titles(gaps, row.evaluation ? L(lang, 'No mandatory gap recorded.', 'Aucun écart obligatoire relevé.') : L(lang, 'Not evaluated yet.', 'Pas encore évalué.'))}
            </section>
            <section className={card}>
              <h4 className={h4}>{L(lang, 'Pending verification', 'Vérifications en attente')}</h4>
              {titles(data.needsVerification, L(lang, 'No requirement is waiting for verification.', 'Aucune exigence n’attend de vérification.'))}
            </section>
          </div>
          <p className="text-xs">{L(lang, 'Evidence', 'Preuves')}: {evidenceText(row, lang)}</p>
        </>
      ))}

      {panel('requirements', requirements)}

      {panel('passport', (
        <>
          <section className={card} data-testid="section-contribution">
            <h4 className={h4}>{L(lang, 'Contribution relevant to this role', 'Contribution pertinente pour ce poste')}</h4>
            {data.askedRoles.length === 0 ? (
          <p className={muted}>{L(lang, 'This position asks for no leadership or other contribution role, so none is scored or counted against the candidate.', 'Ce poste n’exige aucun rôle de direction ni autre contribution : rien n’est noté ni retenu contre la personne à ce titre.')}</p>
        ) : (
          data.askedRoles.map((asked) => {
            const holding = data.records.filter((r) => r.roles.some((x) => x.role === asked));
            return (
              <div key={asked} className="text-xs">
                <strong>{roleLabel(asked, lang)}</strong>
                {holding.length === 0 ? (
                  <span className="text-[#93370D]"> — {L(lang, 'no permitted record states it', 'aucune expérience autorisée ne l’indique')}</span>
                ) : (
                  <ul className="list-disc pl-5">
                    {holding.map((r) => (
                      <li key={r.item.key}>{r.item.label} — {r.roles.find((x) => x.role === asked)!.confirmed ? L(lang, 'confirmed', 'confirmée') : L(lang, 'self-declared', 'déclarée')}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })
        )}
          </section>
          <section className={card} data-testid="section-records">
            <h4 className={h4}>{data.fromCv ? L(lang, 'Records extracted from a CV (not a Work Passport)', 'Expériences extraites d’un CV (pas un Passeport de travail)') : L(lang, 'Supporting Passport records and confirmation scope', 'Expériences du Passeport et portée des confirmations')}</h4>
            {links.filter((x) => x.status === 'withheld').map((x) => (
              <p key={x.item} className="border-b border-[#D9E0E3] py-2 text-xs text-[#93370D]" data-testid="source-withheld">
                {L(lang, `Record ${x.item} of evaluation v${x.snapshotVersion} (${x.snapshotDate})`, `Pièce ${x.item} de l’évaluation v${x.snapshotVersion} (${x.snapshotDate})`)}
                {x.recordVersion !== undefined && L(lang, `, record version ${x.recordVersion}`, `, version ${x.recordVersion} de l’expérience`)}: {L(lang, 'no longer available to this evaluation. Its content is hidden.', 'n’est plus accessible à cette évaluation. Son contenu est masqué.')}
              </p>
            ))}
            {data.records.length === 0 && <p className={muted}>{data.fromCv ? L(lang, 'No extracted record to show.', 'Aucune expérience extraite à afficher.') : L(lang, 'No permitted Passport record to show.', 'Aucune expérience autorisée à afficher.')}</p>}
        {data.records.map((r) => (
          <div key={r.item.key} className="border-t border-[#D9E0E3] py-2 text-xs first:border-0">
            <strong className="break-words">{r.item.label}</strong>
            <SourceAction {...props} link={links.find((x) => x.itemKey === r.item.key)} />
            <p className="text-[#52616B]">
              {(r.item.fields.sources ?? []).map((s) => sourceLabel(s, lang)).join(', ') || L(lang, 'Self-declared', 'Déclaré')}
              {r.item.fields.engagementType && ` · ${L(lang, ...ENGAGEMENT[r.item.fields.engagementType])}`}
            </p>
            <p>{L(lang, 'Confirmed', 'Confirmé')}: {r.confirmed.length ? r.confirmed.filter((f) => f !== 'contributionRoles').map((f) => fieldLabel(f, lang)).join(', ') || '—' : L(lang, 'nothing', 'rien')}</p>
            <p>{L(lang, 'Self-declared', 'Déclaré')}: {r.selfDeclared.map((f) => fieldLabel(f, lang)).join(', ') || '—'}</p>
            {r.roles.map((x) => (
              <p key={x.role}>{L(lang, 'Contribution as', 'Contribution comme')} {roleLabel(x.role, lang)}: {x.confirmed ? L(lang, 'confirmed', 'confirmée') : L(lang, 'self-declared', 'déclarée')}</p>
            ))}
          </div>
        ))}
          </section>
        </>
      ))}

      {panel('experience', (
        <section className={`${card} space-y-2`} data-testid="section-experience">
          {data.experience.length === 0 ? (
          <p className={muted}>{L(lang, 'This position sets no minimum duration, or there is no current snapshot.', 'Ce poste ne fixe aucune durée minimale, ou il n’y a pas d’instantané à jour.')}</p>
        ) : (
          <>
            {data.experience.map((summary) => <Experience key={summary.criterion.id} {...props} summary={summary} />)}
            <ul className="list-disc pl-5 text-[11px] text-[#52616B]">
              {(lang === 'fr' ? data.experience[0].assumptionsFr : data.experience[0].assumptionsEn).map((a) => <li key={a}>{a}</li>)}
              <li>{L(lang, 'Year-only dates are not counted until the months are confirmed. Consultancy that overlaps other work adds no extra elapsed months.', 'Les dates à l’année seule ne sont pas comptées tant que les mois ne sont pas confirmés. Une consultance qui chevauche un autre travail n’ajoute aucun mois.')}</li>
            </ul>
          </>
        )}
        </section>
      ))}

      {panel('history', (
        <section className={`${card} space-y-2`} data-testid="section-decisions">
          {decisions.length === 0 ? (
          <p className={muted}>{L(lang, 'No reviewer decision yet. Record one under Requirement assessment.', 'Aucune décision pour le moment. Enregistrez-en une sous Évaluation des exigences.')}</p>
        ) : (
          decisions.map(({ d, title }) => (
            <p key={d.id} className="text-xs">
              {d.updatedAt} · {who(d.reviewerId)} · {title} · {labelAssessmentStatus(lang, d.status)}
              {d.score !== null && ` · ${d.score}`} — {reasonText(d.rationale, lang)}
            </p>
          ))
        )}
        </section>
      ))}
    </div>
  );
};
