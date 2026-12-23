import React, { useState } from 'react';
import {
  acceptRelatedExperience,
  fieldLabel,
  formatYears,
  getCandidateDashboard,
  reasonText,
  mandatoryText,
  reviewerBlock,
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
  const blocked = Boolean(reviewerBlock(state, actor, assignment.id));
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
      {summary.criterion.allowRelatedExperience && awaiting.length > 0 && (
        <fieldset disabled={blocked} className="min-w-0 space-y-2 disabled:opacity-60">
          <legend className="text-xs font-semibold">{L(lang, 'Accept related experience (the approved requirements allow it)', 'Accepter une expérience proche (les exigences approuvées l’autorisent)')}</legend>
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
                  disabled={!reasons[id]?.trim()}
                  onClick={() => run(acceptRelatedExperience(state, actor, assignment.id, memberKey, summary.criterion.id, id, reasons[id]), L(lang, 'Related experience accepted.', 'Expérience proche acceptée.'))}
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

const ScoreChart: React.FC<{ lang: Language; data: CandidateDashboard }> = ({ lang, data }) => {
  if (!data.weighted) return <p className={muted}>{L(lang, 'Compliance only: the approved requirements carry no weights, so there is no score to chart.', 'Conformité seule : les exigences approuvées n’ont pas de pondération, il n’y a donc pas de note à représenter.')}</p>;
  return (
    <div className="space-y-2" data-testid="score-chart">
      {data.scores.map((bar) => (
        <div key={bar.criterion.id} className="text-xs">
          <div className="flex flex-wrap justify-between gap-x-2">
            <span className="break-words">{bar.criterion.titleEn}</span>
            <span className="text-[#52616B]">
              {bar.score === null ? L(lang, 'not scored', 'non noté') : `${bar.score}/${bar.criterion.maxPoints}`} · {L(lang, 'weight', 'poids')} {bar.criterion.weightPercent}%
              {bar.points !== null && ` · ${Math.round(bar.points * 100) / 100} ${L(lang, 'points', 'points')}`}
            </span>
          </div>
          {/* The track is as wide as the weight; the fill is the recorded score within it. */}
          <div className="mt-1 h-3 overflow-hidden rounded bg-[#E4EAEC]" style={{ width: `${bar.criterion.weightPercent}%` }} aria-hidden="true">
            <div className="h-full bg-[#176480]" style={{ width: `${bar.score === null ? 0 : (bar.score / bar.criterion.maxPoints) * 100}%` }} />
          </div>
        </div>
      ))}
      <p className="text-xs">
        {data.row.score === null
          ? L(lang, 'No role score until every weighted requirement has a reviewer score.', 'Pas de note de rôle tant que chaque exigence pondérée n’a pas de note d’évaluateur.')
          : `${L(lang, 'Role score', 'Note du rôle')}: ${data.row.score}/100${data.row.weightedScore === null ? '' : ` · ${L(lang, 'weighted', 'pondérée')}: ${data.row.weightedScore}/${data.role.weightPoints}`}`}
      </p>
    </div>
  );
};

/** Detail kept closed until the reader asks for it. */
const Section: React.FC<{ title: string; testId: string; children: React.ReactNode }> = ({ title, testId, children }) => (
  <details className={card} data-testid={testId}>
    <summary className="min-h-[32px] cursor-pointer py-1 text-xs font-semibold uppercase tracking-wide text-[#52616B]">{title}</summary>
    <div className="mt-2 space-y-2">{children}</div>
  </details>
);

const CellLine: React.FC<{ lang: Language; cell: TeamCell }> = ({ lang, cell }) => (
  <li className="text-xs">
    <strong>{cell.criterion.titleEn}</strong> — {cell.status === 'not_evaluated' ? L(lang, 'Not evaluated', 'Non évalué') : labelAssessmentStatus(lang, cell.status)}
    {cell.decided ? '' : ` (${L(lang, 'suggestion, not reviewed', 'suggestion, non revue')})`}
    {((lang === 'fr' ? cell.result?.gapsFr : cell.result?.gapsEn) ?? []).map((g) => (
      <span key={g} className="block text-[#93370D]">{g}</span>
    ))}
  </li>
);

export const CandidateEvidenceDashboard: React.FC<Props> = (props) => {
  const { state, lang, actor, assignment, memberKey, submissionId, onClose } = props;
  const data = getCandidateDashboard(state, actor, assignment.id, memberKey, submissionId);
  if (!data) return null;
  const { row } = data;
  const who = (id: string) => state.people[id as Exclude<PersonaId, 'visitor'>]?.fullName ?? id;
  const decisions = row.cells.flatMap((c) => c.history.map((d) => ({ d, title: c.criterion.titleEn }))).sort((a, b) => a.d.updatedAt.localeCompare(b.d.updatedAt));
  const heading = 'mb-1 text-xs font-semibold uppercase tracking-wide text-[#52616B]';
  return (
    <div className="space-y-3 rounded-lg border border-[#176480] bg-[#F8F8F8] p-3" data-testid="candidate-dashboard">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">{L(lang, 'Evidence dashboard', 'Tableau des preuves')}: {row.member.name}</h3>
          <p className={muted}>{L(lang, 'Proposed role', 'Poste proposé')}: {data.role.titleEn}</p>
          <p className={muted}>{data.reference} · {lang === 'fr' ? data.assignmentTitleFr : data.assignmentTitleEn}</p>
          <p className={muted}>
            {row.evaluation
              ? L(lang, `Evidence snapshot: evaluation v${row.evaluation.version}, taken ${row.evaluation.snapshot.capturedAt}, requirements v${data.rubricVersion}`, `Instantané des preuves : évaluation v${row.evaluation.version} du ${row.evaluation.snapshot.capturedAt}, exigences v${data.rubricVersion}`)
              : L(lang, 'No current evidence snapshot. Evaluate this person to create one.', 'Aucun instantané à jour. Évaluez cette personne pour en créer un.')}
          </p>
        </div>
        <button type="button" className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#176480]" onClick={onClose}>
          {L(lang, '← Back to matrix', '← Retour à la matrice')}
        </button>
      </div>
      {row.changes.length > 0 && (
        <p role="status" className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-2 text-xs text-[#93370D]">
          {row.changes.includes('access_lost')
            ? L(lang, 'Permission was withdrawn. Earlier results stay on record but no longer count; the evidence can no longer be opened.', 'L’autorisation a été retirée. Les résultats antérieurs restent consignés mais ne comptent plus ; les preuves ne peuvent plus être ouvertes.')
            : L(lang, 'Records changed since this snapshot. Evaluate again before relying on it.', 'Des éléments ont changé depuis cet instantané. Réévaluez avant de vous y fier.')}
        </p>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        <section className={card}>
          <h4 className={heading}>{L(lang, 'Mandatory requirements', 'Exigences obligatoires')}</h4>
          <p className="mb-1 text-sm font-semibold">{mandatoryText(row, lang)}</p>
          <ul className="space-y-1">{data.mandatory.map((c) => <CellLine key={c.criterion.id} lang={lang} cell={c} />)}</ul>
        </section>
        <section className={card}>
          <h4 className={heading}>{L(lang, 'Needs verification', 'À vérifier')}</h4>
          {data.needsVerification.length === 0 ? (
            <p className={muted}>{L(lang, 'No requirement is waiting for verification.', 'Aucune exigence n’attend de vérification.')}</p>
          ) : (
            <ul className="space-y-1">{data.needsVerification.map((c) => <CellLine key={c.criterion.id} lang={lang} cell={c} />)}</ul>
          )}
        </section>
      </div>

      <section className={card}>
        <h4 className={heading}>{L(lang, 'Rubric scores', 'Notes de la grille')}</h4>
        <ScoreChart lang={lang} data={data} />
      </section>

      <Section testId="section-contribution" title={L(lang, 'Contribution relevant to this role', 'Contribution pertinente pour ce poste')}>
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
      </Section>

      <Section testId="section-records" title={L(lang, 'Supporting Passport records and confirmation scope', 'Expériences du Passeport et portée des confirmations')}>
        {data.records.length === 0 && <p className={muted}>{L(lang, 'No permitted Passport record to show.', 'Aucune expérience autorisée à afficher.')}</p>}
        {data.records.map((r) => (
          <div key={r.item.key} className="border-t border-[#D9E0E3] py-2 text-xs first:border-0">
            <strong className="break-words">{r.item.label}</strong>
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
      </Section>

      <Section testId="section-experience" title={L(lang, 'Experience calculator', 'Calcul de l’expérience')}>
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
      </Section>


      <Section testId="section-decisions" title={L(lang, 'Reviewer decisions and reasons', 'Décisions et motifs des évaluateurs')}>
        {decisions.length === 0 ? (
          <p className={muted}>{L(lang, 'No reviewer decision yet. Record one on a requirement in the matrix.', 'Aucune décision pour le moment. Enregistrez-en une sur une exigence dans la matrice.')}</p>
        ) : (
          decisions.map(({ d, title }) => (
            <p key={d.id} className="text-xs">
              {d.updatedAt} · {who(d.reviewerId)} · {title} · {labelAssessmentStatus(lang, d.status)}
              {d.score !== null && ` · ${d.score}`} — {reasonText(d.rationale, lang)}
            </p>
          ))
        )}
      </Section>
    </div>
  );
};
