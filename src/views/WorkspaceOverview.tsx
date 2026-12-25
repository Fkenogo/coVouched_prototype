import React from 'react';
import {
  getAcademicWorkspaceProjection,
  getOrganisationSettings,
  listTeamEvaluations,
  type DemoState,
  type InstitutionWorkspaceContext,
  type Language,
  type PersonaId,
  type WorkspaceNav,
} from '../domain';

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);
const card = 'rounded-lg border border-[#D9E0E3] bg-white p-4';
const muted = 'text-xs text-[#52616B]';

interface Props {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  context: InstitutionWorkspaceContext;
  nav: WorkspaceNav;
  onSelectNav: (id: string) => void;
}

/** A summary of records the prototype already holds; nothing is estimated or invented. */
export const WorkspaceOverview: React.FC<Props> = ({ state, lang, actor, context, nav, onSelectNav }) => {
  const { orgId, orgName, workspaceType } = context;
  const hasEvaluations = nav.sections.some((s) => s.id === 'evaluations');
  const evaluations = hasEvaluations ? listTeamEvaluations(state, actor, orgId, workspaceType) : [];
  const academic = workspaceType === 'academic' ? getAcademicWorkspaceProjection(state, actor, orgId) : null;
  const settings = getOrganisationSettings(state, actor, orgId);
  const recent = evaluations.slice(-3).reverse();
  // The bidder's section lists private bid readiness first; the evaluation list is the entry after it.
  const evaluationsNav = nav.sections.find((s) => s.id === 'evaluations')?.entries.find((e) => e.id !== 'bidprep')?.id;

  const figures: [string, number][] = [
    ...(hasEvaluations ? [[L(lang, 'Team evaluations you can open', 'Évaluations d’équipe accessibles'), evaluations.length] as [string, number]] : []),
    ...(academic?.authorized
      ? ([
          [L(lang, 'Verification requests on record', 'Demandes de vérification enregistrées'), academic.requests.length],
          [L(lang, 'Records issued by this institution', 'Dossiers émis par cet établissement'), academic.issuedCredentials.length],
        ] as [string, number][])
      : []),
    ...(settings?.admin ? [[L(lang, 'Active members', 'Membres actifs'), settings.members.filter((m) => m.authorityStatus === 'active').length] as [string, number]] : []),
  ];

  // The first entry of each other shared destination, then the workspace's own tools.
  const actions = [
    ...nav.sections.slice(1).map((s) => ({ id: s.entries[0].id, en: s.en, fr: s.fr })),
    ...nav.tools,
  ];

  return (
    <div className="space-y-4" data-testid="workspace-overview">
      <header className="border-b border-[#D9E0E3] pb-3">
        <h1 className="text-xl font-semibold">{L(lang, 'Overview', 'Vue d’ensemble')}</h1>
        <p className={muted}>
          {orgName} · {lang === 'fr' ? context.roleTitleFr : context.roleTitleEn} · {L(lang, 'synthetic data only', 'données synthétiques uniquement')}
        </p>
      </header>

      {figures.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-3">
          {figures.map(([label, value]) => (
            <div key={label} className={card}>
              <dt className={muted}>{label}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {hasEvaluations && (
        <section className={`${card} space-y-2`}>
          <h2 className="text-base font-semibold">{L(lang, 'Recent evaluations', 'Évaluations récentes')}</h2>
          {evaluations.length === 0 ? (
            <p className={muted}>{L(lang, 'No team evaluation to show yet.', 'Aucune évaluation d’équipe à afficher pour le moment.')}</p>
          ) : (
            <>
            <p className={muted}>
              {recent.length < evaluations.length
                ? L(lang, `Showing ${recent.length} recent of ${evaluations.length}`, `${recent.length} récentes affichées sur ${evaluations.length}`)
                : L(lang, `Showing all ${evaluations.length}`, `Total affiché : ${evaluations.length}`)}
            </p>
            <ul className="space-y-1 text-sm">
              {recent.map((a) => (
                <li key={a.id} className="break-words border-t border-[#D9E0E3] pt-1">
                  <span className="font-medium">{lang === 'fr' ? a.titleFr : a.titleEn}</span>
                  <span className={muted}> · {a.reference}</span>
                </li>
              ))}
            </ul>
            </>
          )}
          {evaluationsNav && evaluations.length > 0 && (
            <button type="button" onClick={() => onSelectNav(evaluationsNav)} className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA] focus-visible:outline-2">
              {L(lang, 'View all evaluations', 'Voir toutes les évaluations')}
            </button>
          )}
        </section>
      )}

      <section className={`${card} space-y-2`}>
        <h2 className="text-base font-semibold">{L(lang, 'Next actions', 'Prochaines actions')}</h2>
        <div className="flex flex-wrap gap-2">
          {actions.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => onSelectNav(a.id)}
              className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA] focus-visible:outline-2"
            >
              {L(lang, 'Open', 'Ouvrir')} · {lang === 'fr' ? a.fr : a.en}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
