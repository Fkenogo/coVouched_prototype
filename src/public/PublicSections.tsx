import React, { useState } from 'react';
import { presentLabel } from '../i18n/passportRefine';
import {
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  Compass,
  FileText,
  GraduationCap,
  Handshake,
  Heart,
  Link2,
  Lock,
  Pencil,
  RefreshCw,
  Rocket,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { DemoState, projectPublicPassport } from '../domain';
import { initialsOf } from '../domain/personalWorkspace';
import { formatMonthYear } from '../i18n/dictionary';
import { PublicCopy } from '../i18n/publicSite';
import { LinkButton, Section, SectionHeading, routeToHash } from './PublicUi';

export const EXAMPLE_PASSPORT_ID = 'pp-aline';

const ENGAGEMENT_LABEL: Record<string, [string, string]> = {
  employment: ['Work', 'Emploi'],
  contract: ['Contract', 'Contrat'],
  consultancy: ['Consultancy', 'Conseil'],
  freelance: ['Freelance', 'Freelance'],
  project: ['Project', 'Projet'],
  internship: ['Internship', 'Stage'],
  volunteer: ['Volunteering', 'Bénévolat'],
  learning: ['Learning', 'Formation'],
};

interface SectionProps {
  c: PublicCopy;
  go: (hash: string) => void;
}

/* ----------------------------------------------------------------------------------
 * Example Work Passport (clearly labelled fictional illustration)
 * -------------------------------------------------------------------------------- */

type Status = 'confirmed' | 'document' | 'self';

const StatusPill: React.FC<{ status: Status; label: string }> = ({ status, label }) => {
  const cls =
    status === 'confirmed'
      ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
      : status === 'document'
        ? 'border-[#BCD8E5] bg-[#EEF6FA] text-[#125066]'
        : 'border-[#D9E0E3] bg-[#F1F4F6] text-[#52616B]';
  const Icon = status === 'confirmed' ? CheckCircle2 : status === 'document' ? FileText : Pencil;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium ${cls}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};

const ENGAGEMENT_ICON: Record<string, React.ReactNode> = {
  employment: <Briefcase className="h-4 w-4" aria-hidden="true" />,
  contract: <Briefcase className="h-4 w-4" aria-hidden="true" />,
  consultancy: <Compass className="h-4 w-4" aria-hidden="true" />,
  freelance: <Compass className="h-4 w-4" aria-hidden="true" />,
  project: <Users className="h-4 w-4" aria-hidden="true" />,
  internship: <Rocket className="h-4 w-4" aria-hidden="true" />,
  volunteer: <Heart className="h-4 w-4" aria-hidden="true" />,
  learning: <GraduationCap className="h-4 w-4" aria-hidden="true" />,
};

/**
 * The hero example is read from the same authorised public projection that the
 * "Open the example passport" link opens, so the two can never disagree. Private records
 * and private credentials are never present in that projection.
 */
export const ExamplePassportCard: React.FC<SectionProps & { state: DemoState }> = ({ c, go, state }) => {
  const h = c.hero;
  const lang = state.language;
  const projected = projectPublicPassport(state, EXAMPLE_PASSPORT_ID, 'visitor');
  const pub = projected.authorized ? projected : null;
  const rows = (pub?.records ?? []).map((r) => {
    const v = r.activeVersion;
    const confirmed = r.evidence.primaryCategory === 'organisation_confirmed';
    return {
      key: r.recordId,
      icon: ENGAGEMENT_ICON[v.engagementType],
      section: ENGAGEMENT_LABEL[v.engagementType][lang === 'fr' ? 1 : 0],
      role: v.roleTitle,
      org: v.organisationName,
      dates: `${formatMonthYear(v.startDate, lang)} – ${v.isOngoing ? presentLabel(lang) : formatMonthYear(v.endDate, lang)}`,
      status: (confirmed ? 'confirmed' : 'self') as Status,
      label: confirmed ? h.statusConfirmed : h.statusSelf,
    };
  });
  return (
    <figure className="m-0">
      <div className="overflow-hidden rounded-2xl border border-[#D9E0E3] bg-white shadow-[0_18px_40px_-24px_rgba(16,24,32,0.35)]">
        <div className="flex items-center justify-between gap-2 border-b border-[#D9E0E3] bg-[#F1F4F6] px-4 py-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#125066]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {h.exampleLabel}
          </span>
          <span className="text-[11px] font-medium text-[#52616B]">Fictional</span>
        </div>
        <div className="flex items-center gap-3 px-4 pt-4">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#176480] text-base font-semibold text-white"
            aria-hidden="true"
          >
            {initialsOf(pub?.fullName ?? '')}
          </div>
          <div className="min-w-0">
            <p className="text-lg font-semibold leading-tight text-[#101820]">{pub?.fullName}</p>
            <p className="text-sm text-[#52616B]">{lang === 'fr' ? pub?.headlineFr : pub?.headlineEn}</p>
            <p className="text-xs text-[#52616B]">
              {pub?.city}, {pub?.country}
            </p>
          </div>
        </div>
        <ul className="mt-3 divide-y divide-[#EDF1F3] px-4 pb-1">
          {rows.map((r) => (
            <li key={r.key} className="py-3">
              <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-[#52616B]">
                <span className="text-[#176480]">{r.icon}</span>
                {r.section}
              </div>
              <p className="mt-1 text-sm font-semibold text-[#101820]">{r.role}</p>
              <p className="text-sm text-[#52616B]">
                {r.org} · {r.dates}
              </p>
              <div className="mt-2">
                <StatusPill status={r.status} label={r.label} />
              </div>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] bg-[#F8F8F8] px-4 py-3">
          <span
            className="inline-flex items-center gap-1.5 rounded border border-[#D9E0E3] bg-white px-2.5 py-1 text-xs font-medium text-[#52616B]"
            aria-hidden="true"
          >
            <Share2 className="h-3.5 w-3.5 text-[#176480]" />
            {h.share}
          </span>
          <a
            href={routeToHash({ name: 'passport', passportId: EXAMPLE_PASSPORT_ID })}
            onClick={(e) => {
              e.preventDefault();
              go(routeToHash({ name: 'passport', passportId: EXAMPLE_PASSPORT_ID }));
            }}
            className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#176480] underline-offset-4 hover:underline"
          >
            {h.openExample}
          </a>
        </div>
      </div>
      <figcaption className="mt-2 text-xs text-[#52616B]">{h.exampleNote}</figcaption>
    </figure>
  );
};

/* ----------------------------------------------------------------------------------
 * How it works
 * -------------------------------------------------------------------------------- */

export const HowItWorksSection: React.FC<
  SectionProps & { tone?: 'white' | 'canvas' | 'tint'; asH1?: boolean }
> = ({ c, go, tone = 'canvas', asH1 }) => {
  const icons = [UserPlus, ShieldCheck, Share2];
  return (
    <Section id="how" tone={tone} labelledBy="how-title">
      <SectionHeading id="how-title" title={c.how.title} intro={c.how.intro} asH1={asH1} />
      <ol className="mt-10 grid gap-5 md:grid-cols-3">
        {c.how.steps.map((s, i) => {
          const Icon = icons[i];
          return (
            <li key={s.title} className="rounded-xl border border-[#D9E0E3] bg-white p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#176480] text-sm font-semibold text-white">
                  {i + 1}
                </span>
                <Icon className="h-5 w-5 text-[#487838]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[#101820]">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#52616B]">{s.body}</p>
            </li>
          );
        })}
      </ol>
      <div className="mt-8">
        <LinkButton href={routeToHash({ name: 'register' })} onGo={go} arrow>
          {c.how.cta}
        </LinkButton>
      </div>
    </Section>
  );
};

/* ----------------------------------------------------------------------------------
 * Personal benefits
 * -------------------------------------------------------------------------------- */

export const BenefitsSection: React.FC<SectionProps> = ({ c, go }) => {
  const icons = [Search, Compass, Link2, Handshake, RefreshCw];
  return (
    <Section id="benefits" tone="white" labelledBy="benefits-title">
      <SectionHeading id="benefits-title" title={c.benefits.title} intro={c.benefits.intro} />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {c.benefits.cards.map((card, i) => {
          const Icon = icons[i];
          return (
            <article key={card.title} className="rounded-xl border border-[#D9E0E3] bg-[#F8F8F8] p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#176480] ring-1 ring-[#D9E0E3]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-[#101820]">{card.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#52616B]">{card.body}</p>
            </article>
          );
        })}
      </div>
      <p className="mt-6 max-w-2xl text-sm text-[#52616B]">{c.benefits.caution}</p>
      <div className="mt-6">
        <LinkButton href={routeToHash({ name: 'register' })} onGo={go} arrow>
          {c.benefits.cta}
        </LinkButton>
      </div>
    </Section>
  );
};

/* ----------------------------------------------------------------------------------
 * Co-verification (interactive illustrative example)
 * -------------------------------------------------------------------------------- */

type Response = 'confirm' | 'clarify' | 'decline';

export const CollaborationSection: React.FC<SectionProps> = ({ c }) => {
  const k = c.collab;
  const [step, setStep] = useState(0);
  const [response, setResponse] = useState<Response | null>(null);
  const reset = () => {
    setStep(0);
    setResponse(null);
  };
  const current = k.steps[Math.min(step, 3)];

  return (
    <Section id="collaborate" tone="tint" labelledBy="collab-title">
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <SectionHeading id="collab-title" title={k.title} />
          <p className="mt-3 text-base leading-relaxed text-[#101820]">{k.example}</p>
          <ul className="mt-5 space-y-2">
            {k.points.map((p) => (
              <li key={p} className="flex items-start gap-2 text-sm text-[#101820]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#35642B]" aria-hidden="true" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-[#BCD8E5] bg-white p-5 sm:p-6">
          <p className="inline-flex items-center gap-1.5 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-2 py-0.5 text-xs font-semibold text-[#8A4B00]">
            {k.demoLabel}
          </p>
          <p className="mt-3 text-sm text-[#52616B]">{k.demoIntro}</p>
          <ol className="mt-4 space-y-2" aria-label={k.title}>
            {k.steps.map((s, i) => {
              const done = i < step;
              const active = i === step;
              return (
                <li
                  key={s.title}
                  aria-current={active ? 'step' : undefined}
                  className={`flex items-start gap-3 rounded-lg border px-3 py-2 text-sm ${
                    active
                      ? 'border-[#176480] bg-[#EEF6FA]'
                      : done
                        ? 'border-[#C5DEC0] bg-[#EEF5EC]'
                        : 'border-[#D9E0E3] bg-white text-[#52616B]'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                      done ? 'bg-[#35642B] text-white' : active ? 'bg-[#176480] text-white' : 'bg-[#D9E0E3] text-[#52616B]'
                    }`}
                  >
                    {done ? '✓' : i + 1}
                  </span>
                  <span className="font-medium text-[#101820]">{s.title}</span>
                </li>
              );
            })}
          </ol>

          <div className="mt-4 rounded-lg bg-[#F8F8F8] p-4" aria-live="polite">
            <p className="text-sm text-[#101820]">{current.body}</p>
            {step < 2 && (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="mt-3 min-h-[44px] rounded-lg bg-[#176480] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125066]"
              >
                {current.action}
              </button>
            )}
            {step === 2 && (
              <button
                type="button"
                onClick={() => setStep(3)}
                className="mt-3 min-h-[44px] rounded-lg bg-[#176480] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125066]"
              >
                {current.action}
              </button>
            )}
            {step === 3 && !response && (
              <div className="mt-3 flex flex-wrap gap-2">
                {(['confirm', 'clarify', 'decline'] as Response[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setResponse(r)}
                    className="min-h-[44px] rounded-lg border border-[#176480] bg-white px-4 py-2 text-sm font-semibold text-[#176480] hover:bg-[#EEF6FA]"
                  >
                    {k.responses[r]}
                  </button>
                ))}
              </div>
            )}
            {step === 3 && response && (
              <div className="mt-3 space-y-3">
                <p
                  className={`rounded border px-3 py-2 text-sm ${
                    response === 'confirm'
                      ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
                      : 'border-[#D9E0E3] bg-white text-[#101820]'
                  }`}
                >
                  {k.outcomes[response]}
                </p>
                <button
                  type="button"
                  onClick={reset}
                  className="min-h-[44px] rounded-lg border border-[#D9E0E3] bg-white px-4 py-2 text-sm font-semibold text-[#101820] hover:bg-[#F8F8F8]"
                >
                  {k.reset}
                </button>
              </div>
            )}
          </div>
          <p className="mt-3 text-xs text-[#52616B]">{k.note}</p>
        </div>
      </div>
    </Section>
  );
};

/* ----------------------------------------------------------------------------------
 * Evidence, privacy, free participation
 * -------------------------------------------------------------------------------- */

export const EvidenceSection: React.FC<SectionProps> = ({ c }) => {
  const e = c.evidence;
  const statuses: Status[] = ['self', 'document', 'confirmed'];
  return (
    <Section id="trust" tone="white" labelledBy="trust-title">
      <SectionHeading id="trust-title" title={e.title} intro={e.intro} />
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {e.labels.map((l, i) => (
          <article key={l.title} className="rounded-xl border border-[#D9E0E3] bg-white p-6">
            <StatusPill status={statuses[i]} label={l.title} />
            <p className="mt-3 text-sm leading-relaxed text-[#52616B]">{l.body}</p>
          </article>
        ))}
      </div>
      <p className="mt-5 max-w-3xl text-sm text-[#52616B]">{e.peerOrg}</p>
      <p className="mt-2 max-w-3xl text-sm text-[#52616B]">{e.caveat}</p>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <article className="rounded-xl bg-[#F8F8F8] p-6">
          <Lock className="h-5 w-5 text-[#176480]" aria-hidden="true" />
          <h3 className="mt-3 text-lg font-semibold text-[#101820]">{e.privacyTitle}</h3>
          <p className="mt-2 text-sm text-[#52616B]">{e.privacyBody}</p>
        </article>
        <article className="rounded-xl bg-[#F8F8F8] p-6">
          <BadgeCheck className="h-5 w-5 text-[#35642B]" aria-hidden="true" />
          <h3 className="mt-3 text-lg font-semibold text-[#101820]">{e.freeTitle}</h3>
          <p className="mt-2 text-sm text-[#52616B]">{e.freeBody}</p>
          <p className="mt-2 text-sm text-[#52616B]">{e.noPay}</p>
        </article>
      </div>
    </Section>
  );
};

/* ----------------------------------------------------------------------------------
 * Discovery and personalisation
 * -------------------------------------------------------------------------------- */

export const DiscoverySection: React.FC<SectionProps> = ({ c, go }) => {
  const d = c.discovery;
  return (
    <Section id="discovery" tone="canvas" labelledBy="discovery-title">
      <SectionHeading id="discovery-title" title={d.title} intro={d.intro} />
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <article className="rounded-xl border border-[#D9E0E3] bg-white p-6">
          <Search className="h-5 w-5 text-[#176480]" aria-hidden="true" />
          <h3 className="mt-3 text-lg font-semibold text-[#101820]">{d.publicTitle}</h3>
          <p className="mt-2 text-sm text-[#52616B]">{d.publicBody}</p>
          <div className="mt-4">
            <LinkButton href={routeToHash({ name: 'explore' })} onGo={go} variant="secondary" arrow>
              {d.explore}
            </LinkButton>
          </div>
        </article>
        <article className="rounded-xl border border-[#D9E0E3] bg-white p-6">
          <Sparkles className="h-5 w-5 text-[#487838]" aria-hidden="true" />
          <h3 className="mt-3 text-lg font-semibold text-[#101820]">{d.signedTitle}</h3>
          <p className="mt-2 text-sm text-[#52616B]">{d.signedBody}</p>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-[#52616B]">{d.exampleHeading}</p>
          <ul className="mt-2 space-y-2">
            {d.examples.map((ex) => (
              <li key={ex} className="rounded border border-[#EDF1F3] bg-[#F8F8F8] px-3 py-2 text-sm text-[#101820]">
                {ex}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-[#52616B]">{d.prefs}</p>
        </article>
      </div>
      <p className="mt-5 max-w-3xl text-sm text-[#52616B]">{d.noRank}</p>
    </Section>
  );
};

/* ----------------------------------------------------------------------------------
 * Audiences, FAQ, final CTA
 * -------------------------------------------------------------------------------- */

const AUDIENCE_ICONS = [Briefcase, Rocket, GraduationCap, Users, Heart];

export const AudiencesSection: React.FC<SectionProps & { tone?: 'white' | 'canvas' }> = ({ c, tone = 'white' }) => (
  <Section id="audiences" tone={tone} labelledBy="audiences-title">
    <SectionHeading id="audiences-title" title={c.audiences.title} intro={c.audiences.intro} />
    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {c.audiences.items.map((item, i) => {
        const Icon = AUDIENCE_ICONS[i];
        return (
          <article key={item.title} className="flex gap-4 rounded-xl border border-[#D9E0E3] bg-white p-5">
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#487838]" aria-hidden="true" />
            <div>
              <h3 className="text-base font-semibold text-[#101820]">{item.title}</h3>
              <p className="mt-1 text-sm text-[#52616B]">{item.body}</p>
            </div>
          </article>
        );
      })}
    </div>
  </Section>
);

export const FaqSection: React.FC<SectionProps> = ({ c }) => (
  <Section id="faq" tone="canvas" labelledBy="faq-title">
    <SectionHeading id="faq-title" title={c.faq.title} />
    <div className="mt-8 max-w-3xl divide-y divide-[#D9E0E3] rounded-xl border border-[#D9E0E3] bg-white">
      {c.faq.items.map((item) => (
        <details key={item.q} className="group px-5 py-1">
          <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 text-left text-base font-semibold text-[#101820] marker:hidden">
            <span>{item.q}</span>
            <span
              className="shrink-0 text-xl font-normal text-[#176480] transition-transform group-open:rotate-45"
              aria-hidden="true"
            >
              +
            </span>
          </summary>
          <p className="pb-4 pr-8 text-sm leading-relaxed text-[#52616B]">{item.a}</p>
        </details>
      ))}
    </div>
  </Section>
);

export const FinalCta: React.FC<SectionProps> = ({ c, go }) => (
  <section className="bg-[#125066]" aria-labelledby="final-title">
    <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 md:py-20">
      <h2 id="final-title" className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
        {c.final.title}
      </h2>
      <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#D6E8F0]">{c.final.body}</p>
      <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
        <LinkButton href={routeToHash({ name: 'register' })} onGo={go} variant="onDark" arrow>
          {c.final.individual}
        </LinkButton>
        <a
          href={routeToHash({ name: 'register-institution' })}
          onClick={(e) => {
            e.preventDefault();
            go(routeToHash({ name: 'register-institution' }));
          }}
          className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-white/70 px-5 py-2.5 text-base font-semibold text-white hover:bg-white/10"
        >
          {c.final.institution}
        </a>
      </div>
    </div>
  </section>
);
