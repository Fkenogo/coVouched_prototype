import React, { useState } from 'react';
import { Building2, CheckCircle2, GraduationCap, Landmark, Users } from 'lucide-react';
import { DemoState, Language, PersonaId, getAuthorizedWorkspaceContexts } from '../domain';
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
  | { outcome: 'returning'; hasActivePassport: boolean }
  | { outcome: 'slot_in_use'; existingName: string };

export const RegisterPage: React.FC<
  FlowProps & {
    onRegister: (input: { fullName: string; email: string }) => RegisterAttempt;
    onResumeExisting: (input: { email: string }) => void;
    onReplaceRegistrant: (input: { fullName: string; email: string }) => void;
    onStart: (next: 'cv-import' | 'my-passport') => void;
    registrantName?: string;
  }
> = ({ c, go, onRegister, onResumeExisting, onReplaceRegistrant, onStart, registrantName }) => {
  const r = c.register;
  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [notice, setNotice] = useState<
    null | { kind: 'returning'; active: boolean } | { kind: 'slot'; existingName: string }
  >(null);

  const nameError = !fullName.trim() ? r.nameRequired : null;
  const emailError = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? r.emailInvalid : null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (nameError || emailError) return;
    const res = onRegister({ fullName, email });
    if (res.outcome === 'created') {
      setNotice(null);
      setStep(1);
    } else if (res.outcome === 'returning') {
      setNotice({ kind: 'returning', active: res.hasActivePassport });
    } else {
      setNotice({ kind: 'slot', existingName: res.existingName });
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 md:py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-[#101820] sm:text-4xl">{r.title}</h1>
      <p className="mt-3 text-base text-[#52616B]">{r.intro}</p>
      <div className="mt-5 space-y-4">
        <SimBanner text={r.simulated} />
        <Stepper label={r.stepLabel} steps={r.steps} current={step} />
      </div>

      <div className="mt-6 rounded-2xl border border-[#D9E0E3] bg-white p-5 sm:p-7">
        {step === 0 && !notice && (
          <form onSubmit={submit} noValidate className="space-y-4">
            <h2 className="text-xl font-semibold text-[#101820]">{r.accountTitle}</h2>
            <label className="block text-sm">
              <span className="font-medium text-[#101820]">{r.nameLabel}</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                aria-invalid={touched && !!nameError}
                aria-describedby={touched && nameError ? 'reg-name-err' : undefined}
                autoComplete="name"
                className="mt-1 min-h-[48px] w-full rounded-lg border border-[#B9C4CA] bg-white px-3 text-base text-[#101820]"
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
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={touched && !!emailError}
                aria-describedby={touched && emailError ? 'reg-email-err' : undefined}
                autoComplete="email"
                className="mt-1 min-h-[48px] w-full rounded-lg border border-[#B9C4CA] bg-white px-3 text-base text-[#101820]"
              />
              {touched && emailError && (
                <span id="reg-email-err" role="alert" className="mt-1 block text-sm font-medium text-[#B42318]">{emailError}</span>
              )}
            </label>
            <p className="text-xs text-[#52616B]">{r.note}</p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="min-h-[48px] w-full rounded-lg bg-[#176480] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#125066] sm:w-auto"
              >
                {r.continue}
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

        {step === 0 && notice?.kind === 'returning' && (
          <div className="space-y-4" role="status">
            <h2 className="text-xl font-semibold text-[#101820]">{r.returningTitle}</h2>
            <p className="text-sm text-[#52616B]">{r.returningBody}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => onResumeExisting({ email })}
                className="min-h-[48px] rounded-lg bg-[#176480] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#125066]"
              >
                {notice.active ? r.returningActive : r.returningDraft}
              </button>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="min-h-[48px] rounded-lg border border-[#176480] bg-white px-5 py-2.5 text-base font-semibold text-[#176480]"
              >
                {r.returningOther}
              </button>
            </div>
          </div>
        )}

        {step === 0 && notice?.kind === 'slot' && (
          <div className="space-y-4" role="alert">
            <h2 className="text-xl font-semibold text-[#101820]">{r.slotTitle}</h2>
            <p className="text-sm text-[#52616B]">{r.slotBody.replace('{name}', notice.existingName)}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  onReplaceRegistrant({ fullName, email });
                  setNotice(null);
                  setStep(1);
                }}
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
        )}

        {step === 1 && (
          <div className="space-y-4">
            <p className="text-sm font-medium text-[#35642B]">
              {r.createdAs} {registrantName ?? fullName.trim()}
            </p>
            <h2 className="text-xl font-semibold text-[#101820]">{r.cvTitle}</h2>
            <p className="text-sm text-[#52616B]">{r.cvBody}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => onStart('cv-import')}
                className="min-h-[48px] rounded-lg bg-[#176480] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#125066]"
              >
                {r.cvButton}
              </button>
              <button
                type="button"
                onClick={() => onStart('my-passport')}
                className="min-h-[48px] rounded-lg border border-[#176480] bg-white px-5 py-2.5 text-base font-semibold text-[#176480] hover:bg-[#EEF6FA]"
              >
                {r.manualButton}
              </button>
            </div>
            <div className="rounded-lg bg-[#F8F8F8] p-4">
              <h3 className="text-sm font-semibold text-[#101820]">{r.visibilityTitle}</h3>
              <p className="mt-1 text-sm text-[#52616B]">{r.visibilityBody}</p>
            </div>
          </div>
        )}
      </div>
      <p className="mt-5 text-sm text-[#52616B]">
        {r.alreadyHave}{' '}
        <a
          href={routeToHash({ name: 'sign-in' })}
          onClick={(e) => {
            e.preventDefault();
            go(routeToHash({ name: 'sign-in' }));
          }}
          className="font-semibold text-[#176480] underline underline-offset-4"
        >
          {c.nav.signIn}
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
      { id: 'samuel', name: 'Samuel Kato', roleEn: 'Representative · Cedar Bridge Communications', roleFr: 'Représentant · Cedar Bridge Communications' },
      { id: 'hr', name: 'Claudine Mukamana', roleEn: 'HR (Cedar Bridge) and academic records (Horizon)', roleFr: 'RH (Cedar Bridge) et titres académiques (Horizon)' },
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

export const SignInPage: React.FC<
  FlowProps & {
    returnPassportId?: string;
    onSignIn: (id: Exclude<PersonaId, 'visitor'>, returnPassportId?: string) => void;
  }
> = ({ c, lang, go, returnPassportId, onSignIn }) => {
  const s = c.signIn;
  const titles = { individuals: s.individualsTitle, institutions: s.institutionsTitle, operator: s.operatorTitle };
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-[#101820] sm:text-4xl">{s.title}</h1>
      <p className="mt-3 text-base text-[#52616B]">{s.intro}</p>
      <div className="mt-5 space-y-3">
        <SimBanner text={s.simulated} />
        {returnPassportId && <p className="text-sm text-[#35642B]">{s.returning}</p>}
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
