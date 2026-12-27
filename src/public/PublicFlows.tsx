import React, { useState } from 'react';
import { Building2, CheckCircle2, GraduationCap, Landmark, Users } from 'lucide-react';
import {
  DemoState,
  Language,
  PersonaId,
  checkPassword,
  getAuthorizedWorkspaceContexts,
  isValidEmail,
} from '../domain';
import { AUTH_COPY } from '../i18n/auth';
import { PublicCopy } from '../i18n/publicSite';
import { LinkButton, routeToHash } from './PublicUi';

export type InstitutionKind = 'organisation' | 'recruitment' | 'academic' | 'procurement';

export const INSTITUTION_PERSONA: Record<InstitutionKind, Exclude<PersonaId, 'visitor'>> = {
  organisation: 'hr',
  recruitment: 'daniel',
  academic: 'hr',
  procurement: 'buyer',
};

const KIND_ICON = {
  organisation: Building2,
  recruitment: Users,
  academic: GraduationCap,
  procurement: Landmark,
} as const;

interface FlowProps {
  c: PublicCopy;
  lang: Language;
  go: (hash: string) => void;
}

const Stepper: React.FC<{ label: string; steps: string[]; current: number }> = ({ label, steps, current }) => (
  <ol className="flex flex-wrap gap-2" aria-label={label}>
    {steps.map((s, i) => (
      <li
        key={s}
        aria-current={i === current ? 'step' : undefined}
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
          i === current
            ? 'border-[#176480] bg-[#176480] text-white'
            : i < current
              ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
              : 'border-[#D9E0E3] bg-white text-[#52616B]'
        }`}
      >
        <span aria-hidden="true">{i < current ? '✓' : i + 1}</span>
        {s}
      </li>
    ))}
  </ol>
);

const SimBanner: React.FC<{ text: string }> = ({ text }) => (
  <p className="rounded-lg border border-[#F2D3A8] bg-[#FDF4E7] px-4 py-2 text-sm text-[#8A4B00]">{text}</p>
);

/* ------------------------------------------------------ Individual registration */

export type RegisterAttempt =
  | { outcome: 'created' }
  | { outcome: 'duplicate_email' }
  | { outcome: 'slot_in_use'; existingName: string };

export const RegisterPage: React.FC<
  FlowProps & {
    onRegister: (input: { fullName: string; email: string; password: string }) => RegisterAttempt;
    onReplaceRegistrant: (input: { fullName: string; email: string; password: string }) => void;
  }
> = ({ lang, go, onRegister, onReplaceRegistrant }) => {
  const r = AUTH_COPY[lang].register;
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [touched, setTouched] = useState(false);
  const [notice, setNotice] = useState<null | { kind: 'duplicate' } | { kind: 'slot'; name: string }>(null);

  const pw = checkPassword(password);
  const nameError = !fullName.trim() ? r.nameRequired : null;
  const emailError = !isValidEmail(email) ? r.emailInvalid : null;
  const pwError = !pw.ok ? r.passwordWeak : null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (nameError || emailError || pwError) return;
    const res = onRegister({ fullName, email, password });
    if (res.outcome === 'duplicate_email') setNotice({ kind: 'duplicate' });
    else if (res.outcome === 'slot_in_use') setNotice({ kind: 'slot', name: res.existingName });
  };

  const fieldCls = (bad: boolean) =>
    `mt-1 min-h-[48px] w-full rounded-lg border bg-white px-3 text-base text-[#101820] ${bad ? 'border-[#B42318]' : 'border-[#B9C4CA]'}`;
  const Req: React.FC<{ ok: boolean; text: string }> = ({ ok, text }) => (
    <li className={`flex items-center gap-2 text-sm ${ok ? 'text-[#35642B]' : 'text-[#52616B]'}`}>
      <span aria-hidden="true">{ok ? '✓' : '○'}</span>
      <span>
        {text}
        <span className="sr-only">{ok ? ' (met)' : ' (not met yet)'}</span>
      </span>
    </li>
  );

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6 md:py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-[#101820] sm:text-4xl">{r.title}</h1>
      <p className="mt-3 text-base text-[#52616B]">{r.intro}</p>
      <div className="mt-5">
        <SimBanner text={r.simulated} />
      </div>

      <div className="mt-6 rounded-2xl border border-[#D9E0E3] bg-white p-5 sm:p-7">
        {notice?.kind === 'slot' ? (
          <div className="space-y-4" role="alert">
            <h2 className="text-xl font-semibold text-[#101820]">{r.slotTitle}</h2>
            <p className="text-sm text-[#52616B]">{r.slotBody.replace('{name}', notice.name)}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => onReplaceRegistrant({ fullName, email, password })}
                className="min-h-[48px] rounded-lg bg-[#176480] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#125066]"
              >
                {r.slotReplace}
              </button>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="min-h-[48px] rounded-lg border border-[#176480] bg-white px-5 py-2.5 text-base font-semibold text-[#176480]"
              >
                {r.slotCancel}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            <label className="block text-sm">
              <span className="font-medium text-[#101820]">{r.nameLabel}</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                aria-invalid={touched && !!nameError}
                aria-describedby={touched && nameError ? 'reg-name-err' : undefined}
                autoComplete="name"
                className={fieldCls(touched && !!nameError)}
              />
              {touched && nameError && (
                <span id="reg-name-err" role="alert" className="mt-1 block text-sm font-medium text-[#B42318]">{nameError}</span>
              )}
            </label>
            <label className="block text-sm">
              <span className="font-medium text-[#101820]">{r.emailLabel}</span>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setNotice(null);
                }}
                aria-invalid={(touched && !!emailError) || notice?.kind === 'duplicate'}
                aria-describedby={emailError || notice ? 'reg-email-err' : undefined}
                autoComplete="email"
                className={fieldCls((touched && !!emailError) || notice?.kind === 'duplicate')}
              />
              {touched && emailError && (
                <span id="reg-email-err" role="alert" className="mt-1 block text-sm font-medium text-[#B42318]">{emailError}</span>
              )}
              {notice?.kind === 'duplicate' && (
                <span id="reg-email-err" role="alert" className="mt-1 block text-sm font-medium text-[#B42318]">
                  {r.duplicateTitle} {r.duplicateBody}{' '}
                  <a
                    href={routeToHash({ name: 'sign-in' })}
                    onClick={(e) => {
                      e.preventDefault();
                      go(routeToHash({ name: 'sign-in' }));
                    }}
                    className="underline underline-offset-4"
                  >
                    {r.signIn}
                  </a>
                </span>
              )}
            </label>
            <div className="text-sm">
              <label htmlFor="reg-password" className="font-medium text-[#101820]">{r.passwordLabel}</label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={touched && !!pwError}
                  aria-describedby="reg-pw-req"
                  autoComplete="new-password"
                  className={`${fieldCls(touched && !!pwError)} pr-24`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-pressed={showPw}
                  className="absolute right-1 top-2 min-h-[40px] rounded px-3 text-sm font-semibold text-[#176480]"
                >
                  {showPw ? r.hide : r.show}
                </button>
              </div>
              <div id="reg-pw-req" className="mt-2 rounded-lg bg-[#F8F8F8] p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#52616B]">{r.reqTitle}</p>
                <ul className="mt-1 space-y-0.5">
                  <Req ok={pw.minLength} text={r.reqLength} />
                  <Req ok={pw.hasLetter} text={r.reqLetter} />
                  <Req ok={pw.hasNumber} text={r.reqNumber} />
                </ul>
              </div>
              {touched && pwError && (
                <span role="alert" className="mt-1 block text-sm font-medium text-[#B42318]">{pwError}</span>
              )}
            </div>
            <p className="text-xs text-[#52616B]">{r.privacyNote}</p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="min-h-[48px] w-full rounded-lg bg-[#176480] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#125066] sm:w-auto"
              >
                {r.create}
              </button>
              <button
                type="button"
                onClick={() => go(routeToHash({ name: 'home' }))}
                className="min-h-[44px] text-sm font-semibold text-[#176480] underline underline-offset-4"
              >
                {r.back}
              </button>
            </div>
          </form>
        )}
      </div>
      <p className="mt-5 text-sm text-[#52616B]">
        {r.haveAccount}{' '}
        <a
          href={routeToHash({ name: 'sign-in' })}
          onClick={(e) => {
            e.preventDefault();
            go(routeToHash({ name: 'sign-in' }));
          }}
          className="font-semibold text-[#176480] underline underline-offset-4"
        >
          {r.signIn}
        </a>
      </p>
    </div>
  );
};

/* ------------------------------------------------------ Institution registration */

const DIRECTORY: Record<InstitutionKind, { name: string; claimed: boolean }[]> = {
  organisation: [
    { name: 'Cedar Bridge Communications', claimed: true },
    { name: 'Lakeview Project Studio', claimed: false },
    { name: 'Great Lakes Bank', claimed: true },
  ],
  recruitment: [{ name: 'Northfield Talent Partners', claimed: true }],
  academic: [{ name: 'Horizon Skills Institute', claimed: true }],
  procurement: [{ name: 'Great Lakes Procurement Authority', claimed: true }],
};

export const InstitutionRegisterPage: React.FC<
  FlowProps & { state: DemoState; onEnter: (kind: InstitutionKind) => void }
> = ({ c, lang, go, state, onEnter }) => {
  const r = c.institutionReg;
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<InstitutionKind | null>(null);
  const [orgName, setOrgName] = useState<string>('');
  const [newName, setNewName] = useState('');

  const typeInfo = kind ? c.institutions.types.find((t) => t.id === kind) : undefined;
  const persona = kind ? INSTITUTION_PERSONA[kind] : undefined;
  const ctx = kind && persona
    ? getAuthorizedWorkspaceContexts(state, persona).find((x) => x.workspaceType === kind)
    : undefined;
  const person = persona ? state.people[persona] : undefined;
  const differs = !!ctx && !!orgName && orgName !== ctx.orgName;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-[#101820] sm:text-4xl">{r.title}</h1>
      <p className="mt-3 text-base text-[#52616B]">{r.intro}</p>
      <div className="mt-5 space-y-4">
        <SimBanner text={r.simulated} />
        <Stepper label={r.stepLabel} steps={r.steps} current={step} />
      </div>

      <div className="mt-6 rounded-2xl border border-[#D9E0E3] bg-white p-5 sm:p-7">
        {step === 0 && (
          <fieldset>
            <legend className="text-xl font-semibold text-[#101820]">{r.selectType}</legend>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {c.institutions.types.map((type) => {
                const Icon = KIND_ICON[type.id];
                const selected = kind === type.id;
                return (
                  <label
                    key={type.id}
                    className={`flex cursor-pointer gap-3 rounded-xl border p-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#176480] ${
                      selected ? 'border-[#176480] bg-[#EEF6FA]' : 'border-[#D9E0E3] bg-white hover:bg-[#F8F8F8]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="institution-type"
                      value={type.id}
                      checked={selected}
                      onChange={() => {
                        setKind(type.id);
                        setOrgName('');
                      }}
                      className="mt-1 h-4 w-4 accent-[#176480]"
                    />
                    <span>
                      <span className="flex items-center gap-2 text-base font-semibold text-[#101820]">
                        <Icon className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                        {type.name}
                      </span>
                      <span className="mt-1 block text-sm text-[#52616B]">{type.points[0]}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            <button
              type="button"
              disabled={!kind}
              onClick={() => setStep(1)}
              className="mt-5 min-h-[48px] rounded-lg bg-[#176480] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#125066] disabled:cursor-not-allowed disabled:bg-[#9DB4BF]"
            >
              {r.next}
            </button>
          </fieldset>
        )}

        {step === 1 && kind && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-[#101820]">{r.findTitle}</h2>
            <p className="text-sm text-[#52616B]">{r.findBody}</p>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#52616B]">{r.directory}</p>
            <div className="space-y-2" role="radiogroup" aria-label={r.directory}>
              {DIRECTORY[kind].map((entry) => (
                <button
                  key={entry.name}
                  type="button"
                  role="radio"
                  aria-checked={orgName === entry.name}
                  onClick={() => setOrgName(entry.name)}
                  className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left ${
                    orgName === entry.name ? 'border-[#176480] bg-[#EEF6FA]' : 'border-[#D9E0E3] bg-white hover:bg-[#F8F8F8]'
                  }`}
                >
                  <span>
                    <span className="block text-sm font-semibold text-[#101820]">{entry.name}</span>
                    <span className="block text-xs text-[#52616B]">{r.notAuthority}</span>
                  </span>
                  <span
                    className={`shrink-0 rounded border px-2 py-0.5 text-xs font-medium ${
                      entry.claimed
                        ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
                        : 'border-[#D9E0E3] bg-[#F1F4F6] text-[#52616B]'
                    }`}
                  >
                    {entry.claimed ? r.claimed : r.unclaimed}
                  </span>
                </button>
              ))}
              <div
                className={`rounded-xl border px-4 py-3 ${
                  orgName === '__new__' ? 'border-[#176480] bg-[#EEF6FA]' : 'border-[#D9E0E3]'
                }`}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={orgName === '__new__'}
                  onClick={() => setOrgName('__new__')}
                  className="min-h-[44px] w-full text-left"
                >
                  <span className="block text-sm font-semibold text-[#101820]">{r.registerNew}</span>
                  <span className="block text-xs text-[#52616B]">{r.registerNewBody}</span>
                </button>
                {orgName === '__new__' && (
                  <label className="mt-2 block text-sm">
                    <span className="font-medium text-[#101820]">{r.newName}</span>
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="mt-1 min-h-[44px] w-full rounded-lg border border-[#B9C4CA] px-3 text-base"
                    />
                  </label>
                )}
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(0)}
                className="min-h-[48px] rounded-lg border border-[#D9E0E3] bg-white px-5 py-2.5 text-base font-semibold text-[#101820] hover:bg-[#F8F8F8]"
              >
                {r.back}
              </button>
              <button
                type="button"
                disabled={!orgName || (orgName === '__new__' && !newName.trim())}
                onClick={() => setStep(2)}
                className="min-h-[48px] rounded-lg bg-[#176480] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#125066] disabled:cursor-not-allowed disabled:bg-[#9DB4BF]"
              >
                {r.next}
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-[#101820]">{r.authorityTitle}</h2>
            <ul className="space-y-2">
              {r.authorityBody.map((line) => (
                <li key={line} className="flex items-start gap-2 text-sm text-[#101820]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#176480]" aria-hidden="true" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[48px] rounded-lg border border-[#D9E0E3] bg-white px-5 py-2.5 text-base font-semibold text-[#101820] hover:bg-[#F8F8F8]"
              >
                {r.back}
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="min-h-[48px] rounded-lg bg-[#176480] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#125066]"
              >
                {r.next}
              </button>
            </div>
          </div>
        )}

        {step === 3 && kind && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-[#101820]">{r.workspaceTitle}</h2>
            <p className="text-sm text-[#52616B]">{r.workspaceBody}</p>
            <div className="rounded-lg border border-[#D9E0E3] bg-[#F8F8F8] p-4 text-sm">
              <p className="font-semibold text-[#101820]">{typeInfo?.name}</p>
              {ctx && person ? (
                <p className="mt-1 text-[#52616B]">
                  {r.authorisedAs}: <strong className="text-[#101820]">{person.fullName}</strong> ·{' '}
                  {lang === 'fr' ? ctx.roleTitleFr : ctx.roleTitleEn} · {ctx.orgName}
                </p>
              ) : (
                <p className="mt-1 text-[#52616B]">{person?.fullName}</p>
              )}
            </div>
            {differs && <p className="text-sm text-[#8A4B00]">{r.differs}</p>}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="min-h-[48px] rounded-lg border border-[#D9E0E3] bg-white px-5 py-2.5 text-base font-semibold text-[#101820] hover:bg-[#F8F8F8]"
              >
                {r.back}
              </button>
              <button
                type="button"
                onClick={() => onEnter(kind)}
                className="min-h-[48px] rounded-lg bg-[#176480] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#125066]"
              >
                {r.enter}
              </button>
            </div>
          </div>
        )}
      </div>
      <p className="mt-5 text-sm text-[#52616B]">
        <a
          href={routeToHash({ name: 'institutions' })}
          onClick={(e) => {
            e.preventDefault();
            go(routeToHash({ name: 'institutions' }));
          }}
          className="font-semibold text-[#176480] underline underline-offset-4"
        >
          {c.nav.institutions}
        </a>
      </p>
    </div>
  );
};

/* ------------------------------------------------------------------- Sign in */

const SIGN_IN_GROUPS: {
  key: 'individuals' | 'institutions' | 'operator';
  people: { id: Exclude<PersonaId, 'visitor'>; name: string; roleEn: string; roleFr: string }[];
}[] = [
  {
    key: 'individuals',
    people: [
      { id: 'aline', name: 'Aline Ndayizeye', roleEn: 'Project communications specialist · Burundi', roleFr: 'Spécialiste en communication de projet · Burundi' },
      { id: 'jeanne', name: 'Jeanne Habimana', roleEn: 'New registrant · no active passport yet', roleFr: 'Nouvelle inscrite · pas encore de passeport actif' },
      { id: 'grace', name: 'Grace Mutesi', roleEn: 'Operations consultant · Rwanda', roleFr: 'Consultante en opérations · Rwanda' },
      { id: 'kevin', name: 'Kevin Mwangi', roleEn: 'Design contractor · Kenya', roleFr: 'Designer indépendant · Kenya' },
      { id: 'mariam', name: 'Mariam Niyonzima', roleEn: 'Former supervisor · invited verifier', roleFr: 'Ancienne responsable · vérificatrice invitée' },
    ],
  },
  {
    key: 'institutions',
    people: [
      { id: 'bank-admin', name: 'Patrick Nshimirimana', roleEn: 'Employer administrator · Great Lakes Bank', roleFr: 'Administrateur employeur · Great Lakes Bank' },
      { id: 'bank-verifier', name: 'Chantal Irakoze', roleEn: 'Authorised verifier · Great Lakes Bank', roleFr: 'Vérificatrice autorisée · Great Lakes Bank' },
      { id: 'bank-evaluator', name: 'Yves Hakizimana', roleEn: 'Recruitment evaluator · Great Lakes Bank', roleFr: 'Évaluateur de recrutement · Great Lakes Bank' },
      { id: 'samuel', name: 'Samuel Kato', roleEn: 'Representative · Cedar Bridge Communications', roleFr: 'Représentant · Cedar Bridge Communications' },
      { id: 'hr', name: 'Claudine Mukamana', roleEn: 'HR (Cedar Bridge) and academic records (Horizon)', roleFr: 'RH (Cedar Bridge) et titres académiques (Horizon)' },
      { id: 'agency-admin', name: 'Sarah Namukasa', roleEn: 'Agency administrator · Northfield Talent Partners', roleFr: 'Administratrice d’agence · Northfield Talent Partners' },
      { id: 'daniel', name: 'Daniel Okello', roleEn: 'Recruitment agency · Northfield Talent Partners', roleFr: 'Agence de recrutement · Northfield Talent Partners' },
      { id: 'buyer', name: 'Diane Uwase', roleEn: 'Procurement chair · Great Lakes Procurement Authority', roleFr: 'Présidente des marchés · Great Lakes Procurement Authority' },
      { id: 'buyer-evaluator', name: 'Hassan Ndayishimiye', roleEn: 'Evaluator · Great Lakes Procurement Authority', roleFr: 'Évaluateur · Great Lakes Procurement Authority' },
      { id: 'buyer-approver', name: 'Solange Iradukunda', roleEn: 'Approver · Great Lakes Procurement Authority', roleFr: 'Approbatrice · Great Lakes Procurement Authority' },
      { id: 'bidder', name: 'Eric Mugisha', roleEn: 'Bidder · Kigali Advisory', roleFr: 'Soumissionnaire · Kigali Advisory' },
    ],
  },
  {
    key: 'operator',
    people: [
      { id: 'operator', name: 'Alex Nkurunziza', roleEn: 'Platform operator · Operator Console', roleFr: 'Opérateur de plateforme · Console opérateur' },
      { id: 'operator-support', name: 'Maya Niyonzima', roleEn: 'Platform support', roleFr: 'Support plateforme' },
      { id: 'operator-commercial', name: 'David Mugisha', roleEn: 'Platform commercial', roleFr: 'Commercial plateforme' },
    ],
  },
];

/** Returns the refusal code, if the invitation could not be accepted. */
export type AcceptInvitation = (reference: string, credentials: { email: string; password: string }) => string | undefined;

const ACCEPT_ERRORS: Record<string, [string, string]> = {
  invite_not_found: ['No pending invitation has that reference.', 'Aucune invitation en attente ne porte cette référence.'],
  org_email_invalid: ['Enter a valid email address.', 'Saisissez une adresse électronique valide.'],
  invite_password_weak: ['Use a stronger password: at least 8 characters with letters and numbers.', 'Choisissez un mot de passe plus robuste : au moins 8 caractères, avec des lettres et des chiffres.'],
  invite_email_in_use: ['That email address already has an account here.', 'Cette adresse électronique possède déjà un compte.'],
  invite_no_longer_authorised: ['This invitation is no longer valid. Ask for a new one.', 'Cette invitation n’est plus valable. Demandez-en une nouvelle.'],
};

const InvitationAcceptance: React.FC<{ lang: Language; onAccept: AcceptInvitation }> = ({ lang, onAccept }) => {
  const L = (en: string, fr: string) => (lang === 'fr' ? fr : en);
  const [values, setValues] = useState({ reference: '', email: '', password: '' });
  const [error, setError] = useState<string | undefined>(undefined);
  const field = (key: keyof typeof values, label: string, type: string, autoComplete: string) => (
    <label className="block text-sm">
      <span className="font-medium text-[#101820]">{label}</span>
      <input
        type={type}
        autoComplete={autoComplete}
        value={values[key]}
        onChange={(e) => setValues({ ...values, [key]: e.target.value })}
        className="mt-1 min-h-[48px] w-full rounded-lg border border-[#B9C4CA] bg-white px-3 text-base text-[#101820]"
      />
    </label>
  );
  return (
    <details data-testid="accept-invitation" className="mt-6 rounded-2xl border border-[#D9E0E3] bg-white p-5">
      <summary className="cursor-pointer text-base font-semibold text-[#101820]">{L('Have an invitation reference?', 'Vous avez une référence d’invitation ?')}</summary>
      <form
        noValidate
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError(onAccept(values.reference, values));
        }}
      >
        <p className="text-sm text-[#52616B]">{L('Choose your own sign-in details. Simulated: use a made-up email and password. The password is not saved.', 'Choisissez vos propres identifiants. Simulation : utilisez une adresse et un mot de passe fictifs. Le mot de passe n’est pas enregistré.')}</p>
        {error && (
          <p role="alert" className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-2 text-sm font-medium text-[#B42318]">
            {ACCEPT_ERRORS[error] ? L(...ACCEPT_ERRORS[error]) : error}
          </p>
        )}
        {field('reference', L('Invitation reference', 'Référence d’invitation'), 'text', 'off')}
        {field('email', L('Your email address', 'Votre adresse électronique'), 'email', 'email')}
        {field('password', L('Choose a password', 'Choisissez un mot de passe'), 'password', 'new-password')}
        <button type="submit" className="min-h-[48px] w-full rounded-lg bg-[#176480] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#125066] sm:w-auto">
          {L('Accept invitation', 'Accepter l’invitation')}
        </button>
      </form>
    </details>
  );
};

export const SignInPage: React.FC<
  FlowProps & {
    returnPassportId?: string;
    onSignIn: (id: Exclude<PersonaId, 'visitor'>, returnPassportId?: string) => void;
    onSignInWithPassword: (input: { email: string; password: string }) => boolean;
    onAcceptInvitation: AcceptInvitation;
    claimForm?: React.ReactNode;
  }
> = ({ c, lang, go, returnPassportId, onSignIn, onSignInWithPassword, onAcceptInvitation, claimForm }) => {
  const s = c.signIn;
  const a = AUTH_COPY[lang].signIn;
  const [em, setEm] = useState('');
  const [pwd, setPwd] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [touched, setTouched] = useState(false);
  const [failed, setFailed] = useState(false);
  const emErr = !em.trim() ? a.emailRequired : null;
  const pwErr = !pwd ? a.passwordRequired : null;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setFailed(false);
    if (emErr || pwErr) return;
    if (!onSignInWithPassword({ email: em, password: pwd })) setFailed(true);
  };
  const inputCls = 'mt-1 min-h-[48px] w-full rounded-lg border border-[#B9C4CA] bg-white px-3 text-base text-[#101820]';
  const titles = { individuals: s.individualsTitle, institutions: s.institutionsTitle, operator: s.operatorTitle };
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-[#101820] sm:text-4xl">{s.title}</h1>
      <p className="mt-3 text-base text-[#52616B]">{s.intro}</p>
      <div className="mt-5 space-y-3">
        <SimBanner text={s.simulated} />
        {returnPassportId && <p className="text-sm text-[#35642B]">{s.returning}</p>}
      </div>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4 rounded-2xl border border-[#D9E0E3] bg-white p-5 sm:p-7">
        <h2 className="text-xl font-semibold text-[#101820]">{a.formTitle}</h2>
        <p className="text-sm text-[#52616B]">{a.simulated}</p>
        {failed && (
          <p role="alert" className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-2 text-sm font-medium text-[#B42318]">
            {a.invalid}
          </p>
        )}
        <label className="block text-sm">
          <span className="font-medium text-[#101820]">{a.email}</span>
          <input
            type="email"
            value={em}
            onChange={(e) => setEm(e.target.value)}
            autoComplete="email"
            aria-invalid={touched && !!emErr}
            className={inputCls}
          />
          {touched && emErr && <span role="alert" className="mt-1 block text-sm font-medium text-[#B42318]">{emErr}</span>}
        </label>
        <div className="text-sm">
          <label htmlFor="si-password" className="font-medium text-[#101820]">{a.password}</label>
          <div className="relative">
            <input
              id="si-password"
              type={showPw ? 'text' : 'password'}
              value={pwd}
              onChange={(e) => setPwd(e.target.value)}
              autoComplete="current-password"
              aria-invalid={touched && !!pwErr}
              className={`${inputCls} pr-24`}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-pressed={showPw}
              className="absolute right-1 top-2 min-h-[40px] rounded px-3 text-sm font-semibold text-[#176480]"
            >
              {showPw ? AUTH_COPY[lang].register.hide : AUTH_COPY[lang].register.show}
            </button>
          </div>
          {touched && pwErr && <span role="alert" className="mt-1 block text-sm font-medium text-[#B42318]">{pwErr}</span>}
        </div>
        <button
          type="submit"
          className="min-h-[48px] w-full rounded-lg bg-[#176480] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#125066] sm:w-auto"
        >
          {a.submit}
        </button>
        <p className="text-sm text-[#52616B]">
          {a.noAccount}{' '}
          <a
            href={routeToHash({ name: 'register' })}
            onClick={(e) => {
              e.preventDefault();
              go(routeToHash({ name: 'register' }));
            }}
            className="font-semibold text-[#176480] underline underline-offset-4"
          >
            {a.createAccount}
          </a>
        </p>
      </form>

      <InvitationAcceptance lang={lang} onAccept={onAcceptInvitation} />
      {claimForm}

      <div className="mt-10 rounded-2xl border border-dashed border-[#B9C4CA] bg-[#F8F8F8] p-5">
        <h2 className="text-base font-semibold text-[#101820]">{a.demoTitle}</h2>
        <p className="mt-1 text-sm text-[#52616B]">{a.demoNote}</p>
      </div>

      <div className="mt-6 space-y-8">
        {SIGN_IN_GROUPS.map((group) => (
          <section key={group.key} aria-labelledby={`si-${group.key}`}>
            <h2 id={`si-${group.key}`} className="text-sm font-semibold uppercase tracking-wide text-[#52616B]">
              {titles[group.key]}
            </h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {group.people.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onSignIn(p.id, returnPassportId)}
                    className="flex min-h-[64px] w-full flex-col items-start rounded-xl border border-[#D9E0E3] bg-white px-4 py-3 text-left hover:border-[#176480] hover:bg-[#EEF6FA]"
                  >
                    <span className="text-sm font-semibold text-[#101820]">{p.name}</span>
                    <span className="text-xs text-[#52616B]">{lang === 'fr' ? p.roleFr : p.roleEn}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="mt-8">
        <LinkButton href={routeToHash({ name: 'register' })} onGo={go} variant="quiet">
          {s.createInstead}
        </LinkButton>
      </div>
    </div>
  );
};
