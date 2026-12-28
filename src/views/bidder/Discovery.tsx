import React, { useState } from 'react';
import {
  candidateHeadline,
  criteriaFromText,
  findAssignment,
  isRecruitmentAgency,
  agencyCan,
  hasOwnAccount,
  liveRepresentation,
  requestRepresentation,
  firmCan,
  firmView,
  getActiveRubric,
  projectPublicPassport,
  roleCriteria,
  saveWorkPassport,
  searchWorkPassports,
  listBidderAssignments,
  sendPartnerEnquiry,
  shortlistCandidate,
  isOpen,
  type CandidateMatch,
  type SearchFilters,
} from '../../domain';
import { CvIntake } from './SavedPassports';
import { PrivateSummaries } from '../../components/PrivateSummaries';
import { createTranslator } from '../../i18n/dictionary';
import { Badge, own, Field, Heading, audience, L, availabilityLabel, card, input, matchLabel, muted, primary, secondary, sourceLabel, useRun, type ScreenProps } from './ui';

/** The permitted view of one candidate: exactly the evidence the match was made on. */
export const PassportDetail: React.FC<ScreenProps & { match: CandidateMatch }> = ({ lang, match }) => (
  <div className="space-y-2 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-xs" data-testid="passport-detail">
    <p className={muted}>{sourceLabel(lang, match.source)} · {[match.city, match.country].filter(Boolean).join(', ') || L(lang, 'location not shown', 'lieu non indiqué')}</p>
    <h4 className="font-semibold">{L(lang, 'Work records', 'Expériences')}</h4>
    {match.records.length === 0 && <p className={muted}>{L(lang, 'No work record you may read.', 'Aucune expérience consultable.')}</p>}
    <ul className="space-y-1">
      {match.records.map((r, i) => (
        <li key={i} className="break-words">
          <strong>{r.title}</strong> — {r.organisation} · {r.period}{' '}
          <Badge tone={r.confirmed ? 'good' : 'plain'}>{r.confirmed ? L(lang, 'Confirmed', 'Confirmé') : L(lang, 'Self-declared', 'Déclaré')}</Badge>
        </li>
      ))}
    </ul>
    <h4 className="font-semibold">{L(lang, 'Qualifications and registrations', 'Diplômes et inscriptions')}</h4>
    <p>{match.credentials.join(' · ') || L(lang, 'None you may read.', 'Aucun consultable.')}</p>
    <h4 className="font-semibold">{L(lang, 'Skills and languages', 'Compétences et langues')}</h4>
    <p>{[...match.skills, ...match.languages].join(' · ') || L(lang, 'None listed.', 'Aucune indiquée.')}</p>
  </div>
);

export const CandidateCard: React.FC<ScreenProps & { match: CandidateMatch; children?: React.ReactNode }> = (props) => {
  const { state, lang, actor, orgId, update, notify, match, children } = props;
  const [open, setOpen] = useState(false);
  const [enquiry, setEnquiry] = useState<string | null>(null);
  const { run, alert } = useRun(lang, update, notify);
  const saved = state.partnerShortlists.some((s) => s.partnerOrgId === orgId && s.ownerId === match.personId);
  const s = match.summary;
  const agency = isRecruitmentAgency(state, orgId);
  const representation = agency ? liveRepresentation(state, orgId, match.personId) : undefined;
  const canEnquire = match.source === 'public' && firmCan(state, actor, orgId, 'clarification.request') && firmCan(state, actor, orgId, 'shortlist.manage') && projectPublicPassport(state, match.passportId, 'visitor').authorized;
  return (
    <li className={`${card} space-y-2`} data-testid="candidate" data-person={match.personId}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="break-words text-sm font-semibold">{match.name}</h3>
          <p className={muted}>{match.headline || candidateHeadline(firmView(state, orgId), match.personId)}</p>
        </div>
        <div className="flex flex-wrap gap-1">
          <Badge>{own(audience(state, orgId), sourceLabel(lang, match.source))}</Badge>
          {representation && <Badge tone={representation.status === 'active' ? 'good' : 'warn'}>{representation.status === 'active' ? L(lang, 'Represented', 'Représenté') : L(lang, 'Representation requested', 'Représentation demandée')}</Badge>}
          <Badge tone={match.availability ? 'plain' : 'warn'}>{availabilityLabel(lang, match.availability)}</Badge>
          {match.confirmedCount > 0 && <Badge tone="good">{match.confirmedCount} {L(lang, 'confirmed item(s)', 'élément(s) confirmé(s)')}</Badge>}
        </div>
      </div>

      {match.matches.length > 0 && (
        <>
          <p className="text-xs font-medium" data-testid="match-summary">
            {L(lang, `${s.mandatoryMet} of ${s.mandatoryTotal} mandatory requirements met`, `${s.mandatoryMet} exigences obligatoires remplies sur ${s.mandatoryTotal}`)}
            {s.mandatoryNotMet > 0 && ` · ${s.mandatoryNotMet} ${L(lang, 'not met', 'non remplie(s)')}`}
            {s.missing > 0 && ` · ${s.missing} ${L(lang, 'missing evidence', 'preuve(s) manquante(s)')}`}
            {s.unverified > 0 && ` · ${s.unverified} ${L(lang, 'unverified', 'non vérifiée(s)')}`}
          </p>
          <ul className="space-y-1 text-xs">
            {match.matches.map((m) => {
              const [tone, text] = matchLabel(lang, m.status);
              return (
                <li key={m.criterion.id} className="break-words">
                  <Badge tone={tone}>{text}</Badge> {m.criterion.titleEn}
                  {!m.criterion.mandatory && ` (${L(lang, 'desirable', 'souhaitable')})`}
                  <span className="text-[#52616B]"> — {lang === 'fr' ? m.reasonFr : m.reasonEn}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" className={secondary} aria-expanded={open} onClick={() => setOpen(!open)}>
          {L(lang, 'View Work Passport', 'Voir le Passeport de travail')}
        </button>
        {firmCan(state, actor, orgId, 'shortlist.manage') && (
          <button type="button" className={secondary} disabled={saved} onClick={() => run(saveWorkPassport(state, actor, orgId, match.personId, ''), L(lang, 'Saved.', 'Enregistré.'))}>
            {saved ? L(lang, 'Saved', 'Enregistré') : L(lang, 'Save', 'Enregistrer')}
          </button>
        )}
        {agency && !representation && match.source !== 'cv' && hasOwnAccount(state, match.personId) && agencyCan(state, actor, orgId, 'representation.manage') && (
          <button type="button" className={secondary} data-testid="request-representation" onClick={() => run(requestRepresentation(state, actor, orgId, match.personId, L(lang, 'We would like to represent you.', 'Nous souhaitons vous représenter.')), L(lang, 'Representation requested. It waits for their decision.', 'Représentation demandée, en attente de sa décision.'))}>
            {L(lang, 'Request representation', 'Demander la représentation')}
          </button>
        )}
        {canEnquire && (
          <button type="button" className={secondary} onClick={() => setEnquiry(enquiry === null ? '' : null)}>
            {L(lang, 'Send enquiry', 'Envoyer une demande')}
          </button>
        )}
        {children}
      </div>
      {enquiry !== null && (
        <div className="space-y-2">
          <Field label={L(lang, 'Message', 'Message')}>
            <textarea className={`${input} min-h-[72px]`} value={enquiry} onChange={(e) => setEnquiry(e.target.value)} />
          </Field>
          <button
            type="button"
            className={primary}
            onClick={() => {
              const res = sendPartnerEnquiry(state, orgId, actor, match.personId, agency ? L(lang, 'Enquiry from a recruitment agency', 'Demande d’une agence de recrutement') : L(lang, 'Enquiry from a bid team', 'Demande d’une équipe de soumission'), enquiry);
              if (run({ nextState: res.nextState, error: res.errorKey ? (res.errorKey.includes('Fields') ? 'request_fields_required' : 'institutional_permission_required') : undefined }, L(lang, 'Enquiry sent.', 'Demande envoyée.'))) setEnquiry(null);
            }}
          >
            {L(lang, 'Send', 'Envoyer')}
          </button>
        </div>
      )}
      {alert}
      {open && <PassportDetail {...props} />}
    </li>
  );
};

/** Discovery for one assignment role, one typed requirement list, or the whole permitted pool. */
export const Discovery: React.FC<ScreenProps & { assignmentId?: string; initialRoleId?: string }> = (props) => {
  const { state, lang, actor, orgId, update, notify, assignmentId: fixedAssignment } = props;
  const [chosen, setChosen] = useState('');
  const [roleId, setRoleId] = useState(props.initialRoleId ?? '');
  const [typed, setTyped] = useState('');
  const [filters, setFilters] = useState<SearchFilters>({});
  const { run, alert } = useRun(lang, update, notify);
  const set = (patch: SearchFilters) => setFilters({ ...filters, ...patch });
  const agency = isRecruitmentAgency(state, orgId);
  const within = filters.within ?? ['represented', 'saved', 'drafts', 'wider'];

  const assignments = listBidderAssignments(state, actor, orgId).filter(isOpen);
  const assignmentId = fixedAssignment ?? chosen;
  const record = assignmentId ? findAssignment(state, assignmentId) : undefined;
  const rubric = record && getActiveRubric(record);
  const roles = rubric?.status === 'approved' ? rubric.roles : (record?.teamDraft?.roles.map((r) => ({ id: r.id, titleEn: r.title })) ?? []);
  const activeRole = roles.find((r) => r.id === roleId) ?? (assignmentId ? roles[0] : undefined);
  const criteria = [...(activeRole ? roleCriteria(state, assignmentId, activeRole.id) : []), ...(typed.trim() ? criteriaFromText(typed) : [])];
  // Matching an assignment role is something the person starts. A change of role or requirements asks again.
  // A linked assignment shows the buyer's version number, not the firm copy's own.
  const linkedVersion = listBidderAssignments(state, actor, orgId).find((a) => a.id === assignmentId)?.linkedRubricVersion;
  const version = rubric?.status === 'approved' ? (linkedVersion ?? rubric.version) : undefined;
  const key = assignmentId ? JSON.stringify([assignmentId, activeRole?.id, version, criteria.map((c) => c.titleEn)]) : '';
  const [ran, setRan] = useState('');
  const [adding, setAdding] = useState(false);
  const waiting = Boolean(assignmentId) && ran !== key;
  const results = waiting ? [] : searchWorkPassports(state, actor, orgId, { assignmentId: assignmentId || undefined, criteria, filters: agency ? { ...filters, within } : filters });
  const mayIntake = firmCan(state, actor, orgId, 'passports.intake');
  const shortlisted = new Set((record?.shortlist ?? []).filter((e) => e.status !== 'withdrawn' && e.roleId === activeRole?.id).map((e) => e.personId as string));
  const countries = ['Burundi', 'Rwanda', 'Kenya', 'Uganda', 'Tanzania'];

  if (!firmCan(state, actor, orgId, 'discovery.search', 'shortlist.manage', 'passports.intake')) {
    return <p role="status" className={`${card} ${muted}`}>{L(lang, 'Your access does not include searching Work Passports.', 'Vos accès ne comprennent pas la recherche de Passeports de travail.')}</p>;
  }

  return (
    <div className="space-y-3" data-testid="discovery">
      {!fixedAssignment && (
        <Heading title={L(lang, 'Discover', 'Découvrir')} note={own(audience(state, orgId), L(lang, 'Public Work Passports, records shared with your firm, and your firm’s own private drafts. Synthetic data only.', 'Passeports publics, éléments partagés avec votre cabinet et brouillons privés de votre cabinet. Données synthétiques uniquement.'))} />
      )}
      <section className={`${card} space-y-3`}>
        <div className="grid gap-2 sm:grid-cols-2">
          {!fixedAssignment && (
            <Field label={L(lang, 'Assignment (optional)', 'Mission (facultatif)')}>
              <select className={input} name="assignment" value={chosen} onChange={(e) => { setChosen(e.target.value); setRoleId(''); }}>
                <option value="">{L(lang, 'General search', 'Recherche générale')}</option>
                {assignments.map((a) => (
                  <option key={a.id} value={a.id}>{findAssignment(state, a.id)?.titleEn}</option>
                ))}
              </select>
            </Field>
          )}
          {assignmentId && (
            <Field label={L(lang, 'Expert role', 'Rôle d’expert')}>
              <select className={input} name="role" value={activeRole?.id ?? ''} onChange={(e) => setRoleId(e.target.value)}>
                {roles.length === 0 && <option value="">{L(lang, 'No requirements yet', 'Aucune exigence pour le moment')}</option>}
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.titleEn}</option>
                ))}
              </select>
            </Field>
          )}
        </div>
        {assignmentId && activeRole && (
          <div className="space-y-1 rounded border border-[#D9E0E3] p-3 text-xs" data-testid="role-requirements">
            <p className="font-semibold">
              {L(lang, 'Requirements used for matching', 'Exigences utilisées pour la correspondance')}{' '}
              <Badge tone={version ? 'good' : 'warn'}>{version ? `${L(lang, 'Version', 'Version')} ${version} · ${L(lang, 'approved', 'approuvée')}` : L(lang, 'Draft, not yet approved', 'Brouillon non approuvé')}</Badge>
            </p>
            {criteria.length === 0 ? <p className={muted}>{L(lang, 'This role has no requirement yet. Add them under Team requirements.', 'Ce rôle n’a pas encore d’exigence. Ajoutez-les dans Exigences.')}</p> : (
              <ul className="list-disc space-y-0.5 pl-4">
                {criteria.map((c, i) => (
                  <li key={`${c.id}-${i}`} className="break-words">{c.titleEn} <span className="text-[#52616B]">· {c.mandatory ? L(lang, 'mandatory', 'obligatoire') : L(lang, 'desirable', 'souhaitable')}</span></li>
                ))}
              </ul>
            )}
          </div>
        )}
        {agency && (
          <fieldset className="flex flex-wrap gap-x-4 text-xs" data-testid="search-within">
            <legend className="font-semibold">{L(lang, 'Search within', 'Rechercher parmi')}</legend>
            {([['represented', 'Represented talent', 'Talents représentés'], ['saved', 'Saved Work Passports', 'Passeports enregistrés'], ['drafts', 'Imported candidate drafts (private)', 'Brouillons importés (privés)'], ['wider', 'Wider coVouched network, subject to visibility', 'Réseau coVouched, selon la visibilité']] as const).map(([id, en, fr]) => (
              <label key={id} className="flex min-h-[32px] items-center gap-2">
                <input type="checkbox" name={`within-${id}`} checked={within.includes(id)} onChange={(e) => set({ within: e.target.checked ? [...within, id] : within.filter((x) => x !== id) })} /> {L(lang, en, fr)}
              </label>
            ))}
          </fieldset>
        )}
        <h3 className="text-xs font-semibold">{L(lang, 'Refine (adds to the requirements, never replaces them)', 'Affiner (s’ajoute aux exigences sans les remplacer)')}</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label={L(lang, 'Words to look for', 'Mots à rechercher')}>
            <input className={input} name="query" value={filters.query ?? ''} onChange={(e) => set({ query: e.target.value })} />
          </Field>
          <Field label={L(lang, 'Extra requirements, one per line', 'Exigences supplémentaires, une par ligne')}>
            <textarea className={`${input} min-h-[40px]`} name="extra" rows={1} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={L(lang, 'At least 2 years of experience in logistics', 'At least 2 years of experience in logistics')} />
          </Field>
        </div>
        <details>
          <summary className="cursor-pointer text-xs font-medium text-[#176480]">{L(lang, 'Filters', 'Filtres')}</summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {([['position', 'Position held', 'Poste occupé'], ['sector', 'Sector', 'Secteur'], ['organisation', 'Organisation', 'Organisation']] as const).map(([name, en, fr]) => (
              <Field key={name} label={L(lang, en, fr)}>
                <input className={input} name={name} value={filters[name] ?? ''} onChange={(e) => set({ [name]: e.target.value })} />
              </Field>
            ))}
            <Field label={L(lang, 'Country of assignment', 'Pays de mission')}>
              <select className={input} name="workCountry" value={filters.workCountry ?? 'all'} onChange={(e) => set({ workCountry: e.target.value })}>
                <option value="all">{L(lang, 'All', 'Tous')}</option>
                {countries.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label={L(lang, 'Country of residence', 'Pays de résidence')}>
              <select className={input} name="country" value={filters.country ?? 'all'} onChange={(e) => set({ country: e.target.value })}>
                <option value="all">{L(lang, 'All', 'Tous')}</option>
                {countries.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label={L(lang, 'Where from', 'Provenance')}>
              <select className={input} name="source" value={filters.source ?? 'all'} onChange={(e) => set({ source: e.target.value as SearchFilters['source'] })}>
                <option value="all">{L(lang, 'All permitted', 'Tout ce qui est autorisé')}</option>
                <option value="public">{sourceLabel(lang, 'public')}</option>
                <option value="shared">{own(audience(state, orgId), sourceLabel(lang, 'shared'))}</option>
                <option value="cv">{sourceLabel(lang, 'cv')}</option>
                <option value="saved">{L(lang, 'Saved', 'Enregistrés')}</option>
              </select>
            </Field>
            <Field label={L(lang, 'Minimum years of dated experience', 'Années d’expérience datée minimum')}>
              <input className={input} type="number" min={0} name="years" value={filters.minYears ?? ''} onChange={(e) => set({ minYears: e.target.value ? Number(e.target.value) : undefined })} />
            </Field>
            <Field label={L(lang, 'Skill', 'Compétence')}>
              <input className={input} name="skill" list="bid-skills" value={filters.skill ?? ''} onChange={(e) => set({ skill: e.target.value })} />
              <datalist id="bid-skills">{[...new Set(results.flatMap((r) => r.skills))].map((s) => <option key={s} value={s} />)}</datalist>
            </Field>
            <Field label={L(lang, 'Language', 'Langue')}>
              <input className={input} name="language" value={filters.language ?? ''} onChange={(e) => set({ language: e.target.value })} />
            </Field>
            <div className="space-y-1 text-xs">
              {([['confirmedOnly', 'Has confirmed evidence', 'Avec preuve confirmée'], ['availableOnly', 'Known to be available', 'Disponibilité connue'], ['hideNotMet', 'Hide unmet mandatory requirements', 'Masquer les exigences non remplies']] as const).map(([key, en, fr]) => (
                <label key={key} className="flex min-h-[32px] items-center gap-2">
                  <input type="checkbox" name={key} checked={Boolean(filters[key])} onChange={(e) => set({ [key]: e.target.checked })} /> {L(lang, en, fr)}
                </label>
              ))}
            </div>
          </div>
        </details>
      </section>

      <p className={muted}>{L(lang, 'Position, sector, organisation and country of assignment are read from work records you may see. A CV draft does not state a sector or a country of assignment, so those two filters leave it out.', 'Poste, secteur, organisation et pays de mission proviennent des expériences consultables. Un brouillon issu d’un CV n’indique ni secteur ni pays de mission : ces deux filtres l’excluent.')}</p>
      <div className="flex flex-wrap gap-2">
        {assignmentId && (
          <button type="button" className={primary} data-testid="find-matches" disabled={!activeRole || criteria.length === 0} onClick={() => setRan(key)}>
            {L(lang, 'Find matching Work Passports', 'Trouver des Passeports correspondants')}
          </button>
        )}
        {mayIntake && (
          <button type="button" className={secondary} aria-expanded={adding} data-testid="discovery-add-cv" onClick={() => setAdding(!adding)}>
            {L(lang, 'Candidate missing? Upload CVs', 'Candidat absent ? Téléverser des CV')}
          </button>
        )}
      </div>
      {adding && <CvIntake {...props} />}

      {waiting ? (
        <p className={`${card} ${muted}`} role="status" data-testid="ready-to-match">{L(lang, 'Ready to discover candidates. Run matching with the requirements above; nothing needs to be typed again.', 'Prêt pour la recherche. Lancez la correspondance avec les exigences ci-dessus, sans rien ressaisir.')}</p>
      ) : <p className={muted} role="status" data-testid="result-count">
        {L(lang, `${results.length} result(s).`, `${results.length} résultat(s).`)}{' '}
        {criteria.length > 0 && L(lang, 'Ordered by unmet, met and unverified requirements. This is a preliminary match, not an evaluation score or a rating.', 'Classés selon les exigences non remplies, remplies et non vérifiées. Correspondance préliminaire : ce n’est ni une note d’évaluation ni une notation.')}
      </p>}
      {alert}
      <ul className="space-y-3">
        {results.map((match) => (
          <CandidateCard key={match.personId} {...props} match={match}>
            {assignmentId && activeRole && rubric?.status === 'approved' && firmCan(state, actor, orgId, 'shortlist.manage') && (
              <button
                type="button"
                className={primary}
                disabled={shortlisted.has(match.personId)}
                onClick={() => run(shortlistCandidate(state, actor, assignmentId, activeRole.id, match.personId), L(lang, `${match.name} shortlisted.`, `${match.name} présélectionné.`))}
              >
                {shortlisted.has(match.personId) ? L(lang, 'Shortlisted', 'Présélectionné') : L(lang, 'Add to shortlist', 'Présélectionner')}
              </button>
            )}
          </CandidateCard>
        ))}
      </ul>
      {assignmentId && rubric?.status !== 'approved' && <p className={muted}>{own(audience(state, orgId), L(lang, 'Approve the team requirements to shortlist people.', 'Approuvez les exigences de l’équipe pour présélectionner.'))}</p>}
      {!fixedAssignment && <PrivateSummaries state={state} lang={lang} t={createTranslator(lang)} update={update} />}
    </div>
  );
};
