import React from 'react';
import {
  CONFIRMED_STATUSES,
  DemoState,
  Language,
  PersonaId,
  recommendationsFor,
  getActiveVersion,
  pendingRequests,
  projectOwnerPassport,
  qualificationList,
  recordTrust,
  requestItems,
} from '../domain';
import { Avatar } from './PassportSummaryCard';
import { RecommendationCard } from './RecommendationCard';
import { minimumSummary } from '../domain/privacy';
import { REQUEST_COPY } from '../i18n/requestsHub';
import { formatFullDate } from '../i18n/dictionary';

export type ForYouTarget = 'my-passport' | 'cv-import' | 'requests' | 'discover' | 'settings' | 'connections' | 'profile';

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);
const card = 'space-y-2 rounded-lg border border-[#D9E0E3] bg-white p-4';
const h2 = 'text-base font-semibold text-[#101820]';
const link = 'min-h-[40px] text-sm font-medium text-[#176480] underline';

/** Everything here is read from the person's current state. No scores, ranks or feed. */
export const ForYouOverview: React.FC<{
  state: DemoState;
  personId: Exclude<PersonaId, 'visitor'>;
  lang: Language;
  onNavigate: (target: ForYouTarget) => void;
  onOpenPassport: (passportId: string) => void;
  children?: React.ReactNode;
}> = ({ state, personId, lang, onNavigate, onOpenPassport, children }) => {
  const person = state.people[personId];
  const passport = state.passports.find((p) => p.ownerId === personId);
  const owner = passport ? projectOwnerPassport(state, personId) : undefined;
  const records = owner?.records ?? [];
  const confirmed = records.filter((r) => CONFIRMED_STATUSES.includes(recordTrust(state, r.record.id))).length;
  const shown = records.filter((r) => r.record.visibility === 'public').length;
  const qualifications = qualificationList(state, personId);
  const waiting = pendingRequests(state, personId);
  const offers = waiting.filter((i) => i.type === 'opportunity' || i.type === 'presentation');
  const renew = records.filter((r) => r.evidence.needsRenewedConfirmation);
  const recent = requestItems(state, personId).filter((i) => i.at).slice(0, 4);
  const recs = recommendationsFor(state, personId);
  const group = (testid: string, title: string, note: string, list: typeof recs.forYou) => (
    <section className="space-y-2" data-testid={testid}>
      <h2 className={h2}>{title}</h2>
      {note && <p className="text-xs text-[#52616B]">{note}</p>}
      {list.length === 0 ? (
        <p className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs text-[#52616B]">{L(lang, 'Nothing to suggest yet. Opening Work Passports in Discover helps.', 'Rien à suggérer pour le moment. Consulter des Work Passports dans Découvrir y aide.')}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">{list.map((r) => <RecommendationCard key={r.item.passportId} rec={r} lang={lang} onOpen={onOpenPassport} />)}</div>
      )}
    </section>
  );
  const c = REQUEST_COPY[lang];
  const headline = lang === 'fr' ? person.headlineFr : person.headlineEn;

  const actions: [string, ForYouTarget, string][] = [
    ['add', 'my-passport', L(lang, 'Add a record', 'Ajouter un élément')],
    ['cv', 'cv-import', L(lang, 'Import my CV', 'Importer mon CV')],
    ['verify', 'my-passport', L(lang, 'Request verification', 'Demander une vérification')],
    ['share', 'settings', L(lang, 'Share my passport', 'Partager mon passeport')],
  ];

  return (
    <div className="space-y-4">
      <section className={card} data-testid="for-you-welcome">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-[#101820]">{L(lang, `Welcome, ${person.fullName}`, `Bienvenue, ${person.fullName}`)}</h1>
            {headline && <p className="text-sm text-[#52616B]">{headline}</p>}
          </div>
          <Avatar name={person.fullName} photo={minimumSummary(state, personId).photo} testId="for-you" />
        </div>
        {passport && (
          <p className="text-xs text-[#52616B]" data-testid="for-you-passport">
            {passport.status !== 'active'
              ? L(lang, 'Work Passport: draft, not yet active', 'Work Passport : brouillon, pas encore actif')
              : passport.visibility === 'public'
                ? L(lang, 'Work Passport: public', 'Work Passport : public')
                : L(lang, 'Work Passport: private (summary only in Discover)', 'Work Passport : privé (résumé seul dans Découvrir)')}
          </p>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          {actions.map(([id, target, label]) => (
            <button key={id} type="button" data-testid={`quick-${id}`} onClick={() => onNavigate(target)} className="min-h-[44px] rounded border border-[#176480] bg-white px-3 text-xs font-semibold text-[#176480] hover:bg-[#EEF6FA]">
              {label}
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        <section className={card} data-testid="for-you-record">
          <h2 className={h2}>{L(lang, 'Your work record', 'Votre parcours')}</h2>
          <p className="text-sm text-[#101820]">{L(lang, `${records.length} work record(s), ${shown} public`, `${records.length} expérience(s), ${shown} publique(s)`)}</p>
          <p className="text-sm text-[#101820]">{L(lang, `${confirmed} confirmed, ${records.length - confirmed} not confirmed`, `${confirmed} confirmée(s), ${records.length - confirmed} non confirmée(s)`)}</p>
          <p className="text-sm text-[#101820]">{L(lang, `${qualifications.length} qualification(s) and credential(s)`, `${qualifications.length} qualification(s) et titre(s)`)}</p>
          <button type="button" className={link} onClick={() => onNavigate('my-passport')}>{L(lang, 'Open My Passport', 'Ouvrir Mon passeport')}</button>
        </section>

        <section className={card} data-testid="for-you-attention">
          <h2 className={h2}>{L(lang, 'Needs your attention', 'À traiter')}</h2>
          <p className="text-sm text-[#101820]" data-testid="for-you-pending">{L(lang, `${waiting.length} request(s) waiting for your answer`, `${waiting.length} demande(s) en attente de votre réponse`)}</p>
          {waiting.slice(0, 3).map((i) => <p key={`${i.type}-${i.id}`} className="text-xs text-[#3A4953]">{c.types[i.type]}{i.who && ` · ${i.who}`}</p>)}
          {renew.map((r) => <p key={r.record.id} className="text-xs text-[#8A4B00]">{L(lang, 'Changed since confirmation: ', 'Modifié depuis la confirmation : ')}{getActiveVersion(r.record).roleTitle}</p>)}
          {waiting.length === 0 && renew.length === 0 && <p className="text-xs text-[#52616B]">{L(lang, 'Nothing waiting.', 'Rien en attente.')}</p>}
          <button type="button" className={link} onClick={() => onNavigate('requests')}>{L(lang, 'Open Requests', 'Ouvrir les demandes')}</button>
        </section>
      </div>

      {person.personalisationEnabled ? (
        <>
          {group('for-you-recommended', L(lang, 'Recommended for you', 'Recommandé pour vous'), L(lang, 'Work Passports you may find relevant.', 'Des Work Passports susceptibles de vous intéresser.'), recs.forYou)}
          {group('for-you-known', L(lang, 'People you may know', 'Personnes que vous connaissez peut-être'), '', recs.known)}
        </>
      ) : (
        <p className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-sm text-[#52616B]" data-testid="for-you-off">{L(lang, 'Personalised suggestions are turned off. You can turn them on in Settings.', 'Les suggestions personnalisées sont désactivées. Vous pouvez les réactiver dans les Paramètres.')}</p>
      )}
      <p className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#52616B]">
        {L(lang, 'Explore beyond your recommendations', 'Allez au-delà de vos recommandations')}
        <button type="button" className={link} data-testid="for-you-discover" onClick={() => onNavigate('discover')}>{L(lang, 'Discover', 'Explorer')} →</button>
      </p>

      <div className="grid gap-3 md:grid-cols-2">
        <section className={card} data-testid="for-you-opportunities">
          <h2 className={h2}>{L(lang, 'Offered to you', 'Proposées à vous')}</h2>
          {offers.length === 0 && <p className="text-xs text-[#52616B]">{L(lang, 'No opportunity is waiting for you.', 'Aucune opportunité en attente.')}</p>}
          {offers.map((i) => <p key={i.id} className="text-sm text-[#101820]">{c.types[i.type]} · {i.who} · {i.detail}</p>)}
        </section>

        <section className={card} data-testid="for-you-activity">
          <h2 className={h2}>{L(lang, 'Recent activity', 'Activité récente')}</h2>
          {recent.length === 0 && <p className="text-xs text-[#52616B]">{L(lang, 'No activity yet.', 'Aucune activité.')}</p>}
          {recent.map((i) => (
            <p key={`${i.type}-${i.direction}-${i.id}`} className="text-xs text-[#3A4953]">
              {formatFullDate(i.at, lang)} · {c.types[i.type]}{i.who && ` · ${i.who}`} · {i.confidentialWho && i.detail ? `${i.detail.replace('Confidential hiring client', L(lang, 'Confidential hiring client', 'Client recruteur confidentiel'))} · ` : ''}{c.status[i.status] ?? i.status.replace(/_/g, ' ')}
            </p>
          ))}
        </section>
      </div>

      {children}
    </div>
  );
};
