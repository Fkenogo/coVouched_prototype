import React, { useState } from 'react';
import {
  getOrganisationSettings,
  saveBillingContact,
  saveOrganisationProfile,
  setMemberAccess,
  ORG_ADMIN,
  type DemoState,
  type FontPreset,
  type Language,
  type PersonaId,
} from '../domain';
import { createTranslator } from '../i18n/dictionary';

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);
const card = 'space-y-2 rounded-lg border border-[#D9E0E3] bg-white p-4';
const input = 'min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2 text-sm';
const button = 'min-h-[38px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#176480] disabled:opacity-40';
const muted = 'text-xs text-[#52616B]';

const ERRORS: Record<string, [string, string]> = {
  org_admin_required: ['Only an organisation administrator can do this.', 'Seul un administrateur de l’organisation peut le faire.'],
  org_name_required: ['Enter a display name.', 'Saisissez un nom d’affichage.'],
  org_email_invalid: ['Enter a valid email address.', 'Saisissez une adresse électronique valide.'],
  org_own_access: ['You cannot change your own access.', 'Vous ne pouvez pas modifier votre propre accès.'],
};

interface Props {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  orgId: string;
  onUpdateState: (next: DemoState) => void;
  onNotify: (msg: string) => void;
  /** Which of the three destinations to show. */
  part: 'organization' | 'workspace' | 'billing';
  onChangeLanguage: (lang: Language) => void;
  onChangeFont: (font: FontPreset) => void;
}

const TITLES = {
  organization: ['Organization', 'Organisation'],
  workspace: ['Workspace settings', 'Paramètres de l’espace'],
  billing: ['Usage and billing', 'Utilisation et facturation'],
} as const;

export const OrganisationSettingsView: React.FC<Props> = ({ state, lang, actor, orgId, onUpdateState, onNotify, part, onChangeLanguage, onChangeFont }) => {
  const data = getOrganisationSettings(state, actor, orgId);
  const [profile, setProfile] = useState(data?.profile);
  const [billing, setBilling] = useState(data?.billingContact);
  const [error, setError] = useState('');
  if (!data || !profile) return <p role="alert">{L(lang, 'You have no active membership of this organisation.', 'Vous n’avez pas d’adhésion active à cette organisation.')}</p>;
  const { admin, org, members, audit } = data;
  const run = (res: { nextState: DemoState; error?: string }, done: string) => {
    if (res.error) return setError(res.error);
    setError('');
    onUpdateState(res.nextState);
    onNotify(done);
  };
  const workspaces = [...new Set(members.map((m) => m.workspaceType))];
  return (
    <div className="space-y-4" data-testid="organisation-settings">
      <header className="border-b border-[#D9E0E3] pb-3">
        <h1 className="text-xl font-semibold">{L(lang, TITLES[part][0], TITLES[part][1])}</h1>
        <p className={muted}>{org.name} · {L(lang, 'synthetic data only', 'données synthétiques uniquement')}</p>
        {!admin && (
          <p className="mt-1 text-xs text-[#93370D]">
            {part === 'organization'
              ? L(lang, 'You can read the organisation profile. Members and changes are for administrators.', 'Vous pouvez lire le profil de l’organisation. Les membres et les modifications sont réservés aux administrateurs.')
              : part === 'billing'
                ? L(lang, 'Usage and billing details are for administrators.', 'Les détails d’utilisation et de facturation sont réservés aux administrateurs.')
                : L(lang, 'Workspace administration is for administrators.', 'L’administration des espaces est réservée aux administrateurs.')}
          </p>
        )}
      </header>
      {error && <p role="alert" className="rounded border border-[#F5C2C0] bg-[#FEF2F2] p-3 text-xs text-[#B42318]">{L(lang, ...(ERRORS[error] ?? [error, error]))}</p>}

      {part === 'organization' && (
      <section className={card}>
        <h2 className="text-base font-semibold">{L(lang, 'Organisation profile', 'Profil de l’organisation')}</h2>
        <p className={muted}>{L(lang, 'Organisation verification', 'Vérification de l’organisation')}: {createTranslator(lang)(`org.claimStatus.${org.claimStatus}`)}</p>
        <p className={muted}>{L(lang, 'Registered name', 'Nom enregistré')}: {org.name}. {L(lang, 'It cannot be changed here.', 'Il ne peut pas être modifié ici.')}</p>
        <fieldset disabled={!admin} className="min-w-0 space-y-2">
          {([
            ['displayName', 'Display name', 'Nom d’affichage'],
            ['contactEmail', 'Contact email', 'Adresse de contact'],
            ['address', 'Address', 'Adresse postale'],
          ] as const).map(([key, en, fr]) => (
            <label key={key} className="block">
              <span className={muted}>{L(lang, en, fr)}</span>
              <input className={input} value={profile[key]} onChange={(e) => setProfile({ ...profile, [key]: e.target.value })} />
            </label>
          ))}
          {admin && (
            <button type="button" className={button} onClick={() => run(saveOrganisationProfile(state, actor, orgId, profile), L(lang, 'Profile saved.', 'Profil enregistré.'))}>
              {L(lang, 'Save profile', 'Enregistrer le profil')}
            </button>
          )}
        </fieldset>
      </section>
      )}

      {part === 'organization' && admin && (
          <section className={card}>
            <h2 className="text-base font-semibold">{L(lang, 'Members and access', 'Membres et accès')}</h2>
            {members.map((m) => {
              const own = m.personId === actor;
              const suspended = m.authorityStatus !== 'active';
              const isAdmin = m.permissions.includes(ORG_ADMIN);
              return (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] py-2 text-xs">
                  <div>
                    <strong>{state.people[m.personId]?.fullName ?? m.personId}</strong>
                    <p className="text-[#52616B]">
                      {lang === 'fr' ? m.roleTitleFr : m.roleTitleEn} ·{' '}
                      {suspended ? L(lang, 'Suspended', 'Suspendu') : L(lang, 'Active', 'Actif')}
                      {isAdmin && ` · ${L(lang, 'Administrator', 'Administrateur')}`}
                    </p>
                  </div>
                  {own ? (
                    <span className={muted}>{L(lang, 'You', 'Vous')}</span>
                  ) : (
                    <div className="flex gap-2">
                      <button type="button" className={button} onClick={() => run(setMemberAccess(state, actor, m.id, { suspended: !suspended }), L(lang, 'Access updated.', 'Accès mis à jour.'))}>
                        {suspended ? L(lang, 'Restore access', 'Rétablir l’accès') : L(lang, 'Suspend', 'Suspendre')}
                      </button>
                      <button type="button" className={button} onClick={() => run(setMemberAccess(state, actor, m.id, { admin: !isAdmin }), L(lang, 'Access updated.', 'Accès mis à jour.'))}>
                        {isAdmin ? L(lang, 'Remove administrator', 'Retirer l’administration') : L(lang, 'Make administrator', 'Nommer administrateur')}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
      )}

      {part === 'billing' && (
        <p className={`${card} text-xs`}>{L(lang, 'Commercial direction: pay for use with consumption units, without a required subscription. This is prototype information only; no units are sold, metered or priced here.', 'Orientation commerciale : paiement à l’usage au moyen d’unités de consommation, sans abonnement obligatoire. Information de prototype uniquement : aucune unité n’est vendue, mesurée ni tarifée ici.')}</p>
      )}

      {part === 'billing' && admin && (
          <section className={card} data-testid="billing-overview">
            <h2 className="text-base font-semibold">{L(lang, 'Billing overview and contact', 'Facturation et contact')}</h2>
            <p className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-2 text-xs text-[#93370D]">
              {L(lang, 'Synthetic billing information for demonstration. No payment is taken and no subscription is enforced.', 'Informations de facturation synthétiques à des fins de démonstration. Aucun paiement n’est prélevé et aucun abonnement n’est appliqué.')}
            </p>
            <dl className="grid gap-2 text-xs sm:grid-cols-3">
              <div><dt className={muted}>{L(lang, 'Plan (synthetic)', 'Offre (synthétique)')}</dt><dd className="font-semibold">{L(lang, 'Institutional pilot', 'Pilote institutionnel')}</dd></div>
              <div><dt className={muted}>{L(lang, 'Active members', 'Membres actifs')}</dt><dd className="font-semibold">{members.filter((m) => m.authorityStatus === 'active').length}</dd></div>
              <div><dt className={muted}>{L(lang, 'Amount due (synthetic)', 'Montant dû (synthétique)')}</dt><dd className="font-semibold">0</dd></div>
            </dl>
            {(['name', 'email'] as const).map((key) => (
              <label key={key} className="block">
                <span className={muted}>{key === 'name' ? L(lang, 'Billing contact name', 'Nom du contact de facturation') : L(lang, 'Billing contact email', 'Adresse du contact de facturation')}</span>
                <input className={input} value={billing?.[key] ?? ''} onChange={(e) => setBilling({ name: '', email: '', ...billing, [key]: e.target.value })} />
              </label>
            ))}
            <button type="button" className={button} onClick={() => run(saveBillingContact(state, actor, orgId, billing ?? { name: '', email: '' }), L(lang, 'Billing contact saved.', 'Contact de facturation enregistré.'))}>
              {L(lang, 'Save billing contact', 'Enregistrer le contact')}
            </button>
          </section>
      )}

      {part === 'workspace' && (
        <section className={card}>
          <h2 className="text-base font-semibold">{L(lang, 'Preferences', 'Préférences')}</h2>
          <p className={muted}>{L(lang, 'These apply to this browser, in every workspace. Evaluation requirements and rubrics stay inside each evaluation.', 'Elles s’appliquent à ce navigateur, dans tous les espaces. Les exigences et grilles d’évaluation restent dans chaque évaluation.')}</p>
          <label className="block">
            <span className={muted}>{L(lang, 'Language', 'Langue')}</span>
            <select className={input} value={lang} onChange={(e) => onChangeLanguage(e.target.value as Language)}>
              <option value="en">English</option>
              <option value="fr">Français</option>
            </select>
          </label>
          <label className="block">
            <span className={muted}>{L(lang, 'Font', 'Police')}</span>
            <select className={input} value={state.fontPreset} onChange={(e) => onChangeFont(e.target.value as FontPreset)}>
              <option value="instrument-ibm">Instrument Sans + IBM Plex Sans</option>
              <option value="geist">Geist</option>
              <option value="bricolage-inter">Bricolage Grotesque + Inter</option>
            </select>
          </label>
        </section>
      )}

      {part === 'workspace' && admin && (
          <section className={card}>
            <h2 className="text-base font-semibold">{L(lang, 'Workspace administration', 'Administration des espaces')}</h2>
            <ul className="list-disc pl-5 text-xs">
              {workspaces.map((w) => (
                <li key={w}>
                  {({ organisation: L(lang, 'Organisation', 'Organisation'), recruitment: L(lang, 'Recruitment agency', 'Agence de recrutement'), academic: L(lang, 'Academic institution', 'Institution académique'), procurement: L(lang, 'Procurement agency', 'Agence de marchés publics') })[w]}
                  {' — '}{members.filter((m) => m.workspaceType === w).length} {L(lang, 'member(s)', 'membre(s)')}
                </li>
              ))}
            </ul>
            {audit.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold">{L(lang, 'Administration history', 'Historique d’administration')}</h3>
                {audit.map((a) => (
                  <p key={a.id} className={muted}>{a.at} · {state.people[a.byPersonId as Exclude<PersonaId, 'visitor'>]?.fullName} · {a.action.replace(/_/g, ' ')} · {a.detail}</p>
                ))}
              </div>
            )}
          </section>
      )}
    </div>
  );
};
