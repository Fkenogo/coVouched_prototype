import React, { useState } from 'react';
import {
  getOrganisationSettings,
  saveBillingContact,
  saveOrganisationProfile,
  setMemberAccess,
  addInvitation,
  cancelInvitation,
  accessSummary,
  isPlatformAccountActive,
  type AccessProfile,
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
  org_invite_name_required: ['Enter the person’s name.', 'Saisissez le nom de la personne.'],
  org_invite_duplicate: ['An invitation is already pending for this email address.', 'Une invitation est déjà en attente pour cette adresse.'],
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

const PROFILES: Record<AccessProfile, { label: [string, string]; summary: [string, string] }> = {
  administrator: { label: ['Administrator', 'Administrateur'], summary: ['Manage members and organisation details', 'Gérer les membres et les informations de l’organisation'] },
  evaluator: { label: ['Evaluator', 'Évaluateur'], summary: ['Assess candidates in assigned evaluations', 'Évaluer les candidats des évaluations attribuées'] },
  approver: { label: ['Approver', 'Approbateur'], summary: ['Record decisions and approve reports', 'Consigner les décisions et approuver les rapports'] },
};

/** Fictional figures: the prototype meters, prices and charges nothing. */
const DEMO_UNITS_AVAILABLE = 120;
const DEMO_USAGE = [
  { date: '2026-12-16', en: 'Evaluation report export', fr: 'Export d’un rapport d’évaluation', units: 10 },
  { date: '2026-12-11', en: 'Candidate discovery search', fr: 'Recherche de candidats', units: 5 },
  { date: '2026-12-04', en: 'Candidate evidence review', fr: 'Examen des justificatifs d’un candidat', units: 20 },
];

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
  const emptyInvite = { name: '', email: '', profile: 'evaluator' as AccessProfile };
  const [invite, setInvite] = useState(emptyInvite);
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState('');
  if (!data || !profile) return <p role="alert">{L(lang, 'You have no active membership of this organisation.', 'Vous n’avez pas d’adhésion active à cette organisation.')}</p>;
  const { admin, org, members, invitations, audit } = data;
  const run = (res: { nextState: DemoState; error?: string }, done: string) => {
    if (res.error) {
      setError(res.error);
      return;
    }
    setError('');
    onUpdateState(res.nextState);
    onNotify(done);
  };
  const alert = (code: string) => code && <p role="alert" className="rounded border border-[#F5C2C0] bg-[#FEF2F2] p-3 text-xs text-[#B42318]">{L(lang, ...(ERRORS[code] ?? [code, code]))}</p>;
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
      {alert(error)}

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
            <p className={muted}>{L(lang, 'Access summaries describe demo permissions. This prototype does not enforce real security.', 'Les résumés d’accès décrivent des autorisations de démonstration. Ce prototype n’assure aucune sécurité réelle.')}</p>
            {members.map((m) => {
              const own = m.personId === actor;
              const suspended = m.authorityStatus !== 'active';
              const isAdmin = m.permissions.includes(ORG_ADMIN);
              // A platform suspension refuses every permission, whatever the membership says.
              const accountActive = isPlatformAccountActive(state, m.personId);
              return (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] py-2 text-xs">
                  <div className="min-w-0 space-y-0.5 break-words">
                    <p className="flex flex-wrap items-center gap-2">
                      <strong>{state.people[m.personId]?.fullName ?? m.personId}</strong>
                      <span className={`rounded border px-1.5 ${suspended ? 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]' : 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'}`}>
                        {suspended ? L(lang, 'Suspended', 'Suspendu') : L(lang, 'Active', 'Actif')}
                      </span>
                    </p>
                    <p className="text-[#52616B]">
                      {lang === 'fr' ? m.roleTitleFr : m.roleTitleEn}
                      {isAdmin && ` · ${L(lang, 'Administrator', 'Administrateur')}`}
                    </p>
                    <p className="text-[#52616B]">
                      {L(lang, 'Access', 'Accès')}: {!accountActive ? L(lang, 'None while the platform account is suspended', 'Aucun tant que le compte plateforme est suspendu') : suspended ? L(lang, 'None while suspended', 'Aucun pendant la suspension') : accessSummary(m.permissions, lang)}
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

      {part === 'organization' && admin && (
        <section className={card} data-testid="invitations">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{L(lang, 'Invitations', 'Invitations')}</h2>
            {!inviting && (
              <button type="button" className={button} onClick={() => { setInviteError(''); setInviting(true); }}>
                {L(lang, 'Invite member', 'Inviter un membre')}
              </button>
            )}
          </div>
          <p className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-2 text-xs text-[#93370D]">
            {L(lang, 'Simulated invitations. No email is sent, no account or membership is created and no access is granted.', 'Invitations simulées. Aucun courriel n’est envoyé, aucun compte ni adhésion n’est créé et aucun accès n’est accordé.')}
          </p>
          {inviting && (
            <form
              noValidate
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                const res = addInvitation(state, actor, orgId, invite);
                setInviteError(res.error ?? '');
                if (res.error) return;
                run(res, L(lang, 'Pending invitation added. No email was sent.', 'Invitation en attente ajoutée. Aucun courriel envoyé.'));
                setInvite(emptyInvite);
                setInviting(false);
              }}
            >
              <label className="block">
                <span className={muted}>{L(lang, 'Name', 'Nom')}</span>
                <input autoFocus required className={input} value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} />
              </label>
              <label className="block">
                <span className={muted}>{L(lang, 'Email address', 'Adresse électronique')}</span>
                <input required type="email" className={input} value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
              </label>
              <label className="block">
                <span className={muted}>{L(lang, 'Role and access profile', 'Rôle et profil d’accès')}</span>
                <select className={input} value={invite.profile} onChange={(e) => setInvite({ ...invite, profile: e.target.value as AccessProfile })}>
                  {(Object.keys(PROFILES) as AccessProfile[]).map((k) => (
                    <option key={k} value={k}>{L(lang, ...PROFILES[k].label)}</option>
                  ))}
                </select>
              </label>
              <p className={muted}>{L(lang, ...PROFILES[invite.profile].summary)}</p>
              {alert(inviteError)}
              <div className="flex flex-wrap gap-2">
                <button type="submit" className={button}>{L(lang, 'Add pending invitation', 'Ajouter l’invitation en attente')}</button>
                <button type="button" className={button} onClick={() => { setInviteError(''); setInvite(emptyInvite); setInviting(false); }}>
                  {L(lang, 'Close form', 'Fermer le formulaire')}
                </button>
              </div>
            </form>
          )}
          {invitations.length === 0 && <p className={muted}>{L(lang, 'No pending invitations.', 'Aucune invitation en attente.')}</p>}
          {invitations.map((i) => (
            <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] py-2 text-xs">
              <div className="min-w-0 space-y-0.5 break-words">
                <p className="flex flex-wrap items-center gap-2">
                  <strong>{i.name}</strong>
                  <span className="rounded border border-[#F2D3A8] bg-[#FDF4E7] px-1.5 text-[#8A4B00]">{L(lang, 'Pending invitation', 'Invitation en attente')}</span>
                </p>
                <p className="text-[#52616B]">{i.email} · {L(lang, ...PROFILES[i.profile].label)}</p>
                <p className="text-[#52616B]">{L(lang, 'Proposed access', 'Accès proposé')}: {L(lang, ...PROFILES[i.profile].summary)}</p>
              </div>
              <button
                type="button"
                className={button}
                aria-label={`${L(lang, 'Cancel invitation for', 'Annuler l’invitation de')} ${i.name}`}
                onClick={() => run(cancelInvitation(state, actor, i.id), L(lang, 'Invitation cancelled.', 'Invitation annulée.'))}
              >
                {L(lang, 'Cancel invitation', 'Annuler l’invitation')}
              </button>
            </div>
          ))}
        </section>
      )}

      {part === 'billing' && (
        <p className={`${card} text-xs`}>{L(lang, 'Commercial direction: pay for use with consumption units, without a required subscription. This is prototype information only; no units are sold, metered or priced here.', 'Orientation commerciale : paiement à l’usage au moyen d’unités de consommation, sans abonnement obligatoire. Information de prototype uniquement : aucune unité n’est vendue, mesurée ni tarifée ici.')}</p>
      )}

      {part === 'billing' && admin && (
        <section className={card} data-testid="demo-units">
          <h2 className="text-base font-semibold">{L(lang, 'Demo consumption units', 'Unités de consommation de démonstration')}</h2>
          <p className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-2 text-xs text-[#93370D]">
            {L(lang, 'Demonstration only. These figures are fictional: they are not a balance, a charge, an invoice or a price, and using the workspace does not change them.', 'Démonstration uniquement. Ces chiffres sont fictifs : il ne s’agit ni d’un solde, ni d’un prélèvement, ni d’une facture, ni d’un tarif, et l’utilisation de l’espace ne les modifie pas.')}
          </p>
          <p className={muted}>{L(lang, 'Period: 1–19 December 2026', 'Période : du 1er au 19 décembre 2026')}</p>
          <dl className="grid grid-cols-2 gap-2 text-xs">
            <div><dt className={muted}>{L(lang, 'Demo units available', 'Unités de démonstration disponibles')}</dt><dd className="text-2xl font-semibold tabular-nums">{DEMO_UNITS_AVAILABLE}</dd></div>
            <div><dt className={muted}>{L(lang, 'Demo units used in the period', 'Unités de démonstration utilisées sur la période')}</dt><dd className="text-2xl font-semibold tabular-nums">{DEMO_USAGE.reduce((sum, u) => sum + u.units, 0)}</dd></div>
          </dl>
          <h3 className="text-sm font-semibold">{L(lang, 'Example usage activity', 'Exemple d’activité')}</h3>
          <ul className="text-xs">
            {DEMO_USAGE.map((u) => (
              <li key={u.date} className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-[#D9E0E3] py-1.5">
                <span>{L(lang, u.en, u.fr)} <span className={muted}>· {u.date}</span></span>
                <span className="tabular-nums">{u.units} {L(lang, 'demo units', 'unités de démo')}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {part === 'billing' && admin && (
          <section className={card} data-testid="billing-overview">
            <h2 className="text-base font-semibold">{L(lang, 'Billing contact', 'Contact de facturation')}</h2>
            <p className={muted}>{L(lang, 'Synthetic contact details for demonstration. No payment is taken.', 'Coordonnées synthétiques à des fins de démonstration. Aucun paiement n’est prélevé.')}</p>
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
