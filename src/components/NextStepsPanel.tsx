import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { DemoState, Language, PersonaId, summariseVisibility } from '../domain';

type Target = 'my-passport' | 'requests' | 'discover' | 'settings' | 'connections';

interface Step {
  id: string;
  done: boolean;
  title: string;
  why: string;
  action: string;
  target?: Target;
  anchor?: string;
}

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);

/**
 * A short, private to-do list for a person's first visit. Every item says why it is shown.
 * It is derived only from the person's own data. It has no scores, ranks or feeds.
 */
export const NextStepsPanel: React.FC<{
  state: DemoState;
  personId: Exclude<PersonaId, 'visitor'>;
  lang: Language;
  isNewlyActivated: boolean;
  onNavigate: (target: Target) => void;
}> = ({ state, personId, lang, isNewlyActivated, onNavigate }) => {
  const vis = summariseVisibility(state, personId);
  const records = state.workRecords.filter((r) => r.ownerId === personId);
  const myInvites = state.invitations.filter((i) => i.invitedById === personId);
  const requestedConfirmation = myInvites.length > 0;
  const toReview =
    state.invitations.filter((i) => i.intendedVerifierId === personId && i.status === 'pending').length +
    state.relationships.filter((r) => r.toPersonId === personId && r.status === 'pending').length;
  const enquiries = state.enquiries.filter((e) => e.toPersonId === personId && e.status === 'pending').length;
  const passport = state.passports.find((p) => p.ownerId === personId);
  const grants = state.shareGrants.filter((g) => g.ownerId === personId).length;

  const steps: Step[] = [
    {
      id: 'complete',
      done: records.length >= 2,
      title: L(lang, 'Complete your passport', 'Compléter votre passeport'),
      why:
        records.length === 0
          ? L(lang, 'Shown because your passport has no records yet.', 'Affiché car votre passeport ne contient encore aucun élément.')
          : L(
              lang,
              `Shown because you have ${records.length} record${records.length === 1 ? '' : 's'}. ${vis.privateCount} ${vis.privateCount === 1 ? 'is' : 'are'} private. More detail makes your work easier to understand.`,
              `Affiché car vous avez ${records.length} élément(s), dont ${vis.privateCount} privé(s). Plus de détails rendent votre travail plus lisible.`
            ),
      action: L(lang, 'Open my passport', 'Ouvrir mon passeport'),
      target: 'my-passport',
    },
    {
      id: 'confirm',
      done: requestedConfirmation,
      title: L(lang, 'Ask someone to confirm a record (optional)', 'Demander une confirmation (facultatif)'),
      why: L(
        lang,
        'Shown because your records are self-declared. A colleague, supervisor, client or institution can confirm one specific record. You can skip this.',
        'Affiché car vos éléments sont déclarés par vous. Un collègue, responsable, client ou institution peut confirmer un élément précis. Vous pouvez passer.'
      ),
      action: L(lang, 'Choose a record', 'Choisir un élément'),
      target: 'my-passport',
    },
    {
      id: 'requests',
      done: false,
      title: L(lang, 'Review requests', 'Examiner les demandes'),
      why:
        toReview + enquiries > 0
          ? L(
              lang,
              `Shown because ${toReview + enquiries} request${toReview + enquiries === 1 ? '' : 's'} await${toReview + enquiries === 1 ? 's' : ''} your answer. Private enquiries only reach you through requests you can accept or decline.`,
              `Affiché car ${toReview + enquiries} demande(s) attendent votre réponse. Les demandes privées ne vous parviennent que si vous les acceptez.`
            )
          : L(
              lang,
              'Nothing waiting. Requests to confirm work and private collaboration enquiries will appear here, and you decide whether to reply.',
              'Rien en attente. Les demandes de confirmation et les demandes de collaboration privées apparaîtront ici ; vous décidez d’y répondre ou non.'
            ),
      action: L(lang, 'Open requests', 'Ouvrir les demandes'),
      target: 'requests',
    },
    {
      id: 'discover',
      done: false,
      title: L(lang, 'Discover people', 'Découvrir des personnes'),
      why: L(
        lang,
        'Search public passports by skill, sector or country. Results are not ranked by popularity.',
        'Recherchez des passeports publics par compétence, secteur ou pays. Les résultats ne sont pas classés par popularité.'
      ),
      action: L(lang, 'Search passports', 'Rechercher des passeports'),
      target: 'discover',
    },
    {
      id: 'collab',
      done: false,
      title: L(lang, 'Find collaborators', 'Trouver des collaborateurs'),
      why: L(
        lang,
        'Suggestions below come from your own skills and interests, with the reason shown on each one. You can turn them off.',
        'Les suggestions ci-dessous viennent de vos compétences et intérêts, avec la raison affichée. Vous pouvez les désactiver.'
      ),
      action: L(lang, 'See suggestions', 'Voir les suggestions'),
      anchor: 'suggestions',
    },
    {
      id: 'share',
      done: grants > 0,
      title: L(lang, 'Share selected records', 'Partager des éléments choisis'),
      why:
        passport?.status === 'active'
          ? L(
              lang,
              'You can share chosen records with a person or institution and withdraw access at any time.',
              'Vous pouvez partager des éléments choisis avec une personne ou une institution et retirer l’accès à tout moment.'
            )
          : L(lang, 'Available once your passport is active.', 'Disponible une fois votre passeport actif.'),
      action: L(lang, 'Open sharing', 'Ouvrir le partage'),
      target: 'settings',
    },
  ];

  const done = steps.filter((s) => s.done).length;

  return (
    <section
      aria-labelledby="next-steps-title"
      className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-6"
    >
      {isNewlyActivated && (
        <p
          role="status"
          className="mb-3 rounded border border-[#C5DEC0] bg-[#EEF5EC] px-3 py-2 text-sm font-medium text-[#35642B]"
        >
          {L(
            lang,
            'Your Work Passport is active. You chose who can see it, and you can change that at any time.',
            'Votre passeport professionnel est actif. Vous avez choisi qui peut le voir et pouvez le modifier à tout moment.'
          )}
        </p>
      )}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="next-steps-title" className="text-base font-semibold text-[#101820]">
          {L(lang, 'Your next steps', 'Vos prochaines étapes')}
        </h2>
        <span className="text-xs text-[#52616B]">
          {L(lang, `${done} of ${steps.length} done. All optional.`, `${done} sur ${steps.length} terminées. Tout est facultatif.`)}
        </span>
      </div>
      <ul className="mt-3 divide-y divide-[#EDF1F3]">
        {steps.map((s) => (
          <li key={s.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex gap-2.5">
              {s.done ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#35642B]" aria-label={L(lang, 'Done', 'Fait')} />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#9DB4BF]" aria-hidden="true" />
              )}
              <div>
                <p className="text-sm font-semibold text-[#101820]">{s.title}</p>
                <p className="text-xs text-[#52616B]">{s.why}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (s.target) onNavigate(s.target);
                else if (s.anchor) document.getElementById(s.anchor)?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="min-h-[40px] shrink-0 rounded border border-[#176480] bg-white px-3 py-1.5 text-xs font-semibold text-[#176480] hover:bg-[#EEF6FA]"
            >
              {s.action}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
