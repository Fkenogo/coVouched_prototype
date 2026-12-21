import React from 'react';
import { DemoState } from '../domain';
import { Building2, CheckCircle2, GraduationCap, Landmark, Users } from 'lucide-react';
import { PublicCopy } from '../i18n/publicSite';
import { LinkButton, Section, SectionHeading, routeToHash } from './PublicUi';
import {
  AudiencesSection,
  BenefitsSection,
  CollaborationSection,
  DiscoverySection,
  EvidenceSection,
  ExamplePassportCard,
  FaqSection,
  FinalCta,
  HowItWorksSection,
} from './PublicSections';

interface PageProps {
  c: PublicCopy;
  go: (hash: string) => void;
}

/* ------------------------------------------------------------------ Home */

export const HomePage: React.FC<PageProps & { state: DemoState }> = ({ c, go, state }) => (
  <>
    <section className="bg-gradient-to-b from-[#EEF6FA] to-white" aria-labelledby="hero-title">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 md:py-20 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <h1
            id="hero-title"
            className="text-4xl font-semibold leading-[1.08] tracking-tight text-[#101820] sm:text-5xl lg:text-6xl"
          >
            {c.hero.title}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#3A4953] sm:text-lg">{c.hero.body}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <LinkButton href={routeToHash({ name: 'register' })} onGo={go} arrow>
              {c.hero.primary}
            </LinkButton>
            <LinkButton href={routeToHash({ name: 'how' })} onGo={go} variant="secondary">
              {c.hero.secondary}
            </LinkButton>
          </div>
          <p className="mt-5 text-sm">
            <a
              href={routeToHash({ name: 'register-institution' })}
              onClick={(e) => {
                e.preventDefault();
                go(routeToHash({ name: 'register-institution' }));
              }}
              className="font-semibold text-[#176480] underline underline-offset-4 hover:text-[#125066]"
            >
              {c.hero.institution}
            </a>
          </p>
          <p className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#35642B]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {c.hero.support}
          </p>
        </div>
        <ExamplePassportCard c={c} go={go} state={state} />
      </div>
    </section>
    <HowItWorksSection c={c} go={go} tone="white" />
    <BenefitsSection c={c} go={go} />
    <CollaborationSection c={c} go={go} />
    <EvidenceSection c={c} go={go} />
    <DiscoverySection c={c} go={go} />
    <AudiencesSection c={c} go={go} tone="white" />
    <FaqSection c={c} go={go} />
    <FinalCta c={c} go={go} />
  </>
);

/* ------------------------------------------------------------ How it works */

export const HowPage: React.FC<PageProps> = ({ c, go }) => (
  <>
    <HowItWorksSection c={c} go={go} tone="white" asH1 />
    <CollaborationSection c={c} go={go} />
    <EvidenceSection c={c} go={go} />
    <DiscoverySection c={c} go={go} />
    <FaqSection c={c} go={go} />
    <FinalCta c={c} go={go} />
  </>
);

/* ----------------------------------------------------------- For individuals */

export const IndividualsPage: React.FC<PageProps> = ({ c, go }) => {
  const p = c.individuals;
  return (
    <>
      <section className="bg-gradient-to-b from-[#EEF6FA] to-white" aria-labelledby="ind-title">
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 md:py-20">
          <h1 id="ind-title" className="text-4xl font-semibold leading-tight tracking-tight text-[#101820] sm:text-5xl">
            {p.title}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#3A4953] sm:text-lg">{p.body}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <LinkButton href={routeToHash({ name: 'register' })} onGo={go} arrow>
              {p.primary}
            </LinkButton>
            <LinkButton href={routeToHash({ name: 'passport', passportId: 'pp-aline' })} onGo={go} variant="secondary">
              {p.secondary}
            </LinkButton>
          </div>
          <p className="mt-4 text-sm font-medium text-[#35642B]">{c.hero.support}</p>
        </div>
      </section>

      <BenefitsSection c={c} go={go} />
      <AudiencesSection c={c} go={go} tone="canvas" />

      <Section id="belongs" tone="white" labelledBy="belong-title">
        <SectionHeading id="belong-title" title={p.belongTitle} intro={p.belongIntro} />
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {p.belong.map((item) => (
            <li
              key={item}
              className="flex items-center gap-3 rounded-lg border border-[#D9E0E3] bg-[#F8F8F8] px-4 py-3 text-sm font-medium text-[#101820]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#35642B]" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </Section>

      <Section id="topics" tone="canvas" labelledBy="topics-title">
        <SectionHeading id="topics-title" title={c.how.title} />
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {p.topics.map((topic) => (
            <article key={topic.title} className="rounded-xl border border-[#D9E0E3] bg-white p-6">
              <h3 className="text-lg font-semibold text-[#101820]">{topic.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#52616B]">{topic.body}</p>
            </article>
          ))}
        </div>
      </Section>

      <CollaborationSection c={c} go={go} />
      <EvidenceSection c={c} go={go} />
      <DiscoverySection c={c} go={go} />
      <FaqSection c={c} go={go} />
      <FinalCta c={c} go={go} />
    </>
  );
};

/* ---------------------------------------------------------- For institutions */

const TYPE_ICON = {
  organisation: Building2,
  recruitment: Users,
  academic: GraduationCap,
  procurement: Landmark,
} as const;

export const InstitutionsPage: React.FC<PageProps> = ({ c, go }) => {
  const p = c.institutions;
  return (
    <>
      <section className="bg-gradient-to-b from-[#EEF6FA] to-white" aria-labelledby="inst-title">
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 md:py-20">
          <h1 id="inst-title" className="text-4xl font-semibold leading-tight tracking-tight text-[#101820] sm:text-5xl">
            {p.title}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#3A4953] sm:text-lg">{p.body}</p>
          <div className="mt-7">
            <LinkButton href={routeToHash({ name: 'register-institution' })} onGo={go} arrow>
              {p.primary}
            </LinkButton>
          </div>
          <p className="mt-4 text-sm font-medium text-[#35642B]">{p.freeNote}</p>
        </div>
      </section>

      <Section id="types" tone="white" labelledBy="types-title">
        <SectionHeading id="types-title" title={p.typesTitle} />
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {p.types.map((type) => {
            const Icon = TYPE_ICON[type.id];
            return (
              <article key={type.id} className="rounded-xl border border-[#D9E0E3] bg-[#F8F8F8] p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#176480] ring-1 ring-[#D9E0E3]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-semibold text-[#101820]">{type.name}</h3>
                </div>
                <ul className="mt-4 space-y-2">
                  {type.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2 text-sm text-[#101820]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#35642B]" aria-hidden="true" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
        <div className="mt-8">
          <LinkButton href={routeToHash({ name: 'register-institution' })} onGo={go} arrow>
            {p.primary}
          </LinkButton>
        </div>
      </Section>

      <Section id="inst-steps" tone="canvas" labelledBy="inst-steps-title">
        <SectionHeading id="inst-steps-title" title={p.stepsTitle} />
        <ol className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {p.steps.map((s, i) => (
            <li key={s.title} className="rounded-xl border border-[#D9E0E3] bg-white p-5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#176480] text-sm font-semibold text-white">
                {i + 1}
              </span>
              <h3 className="mt-3 text-base font-semibold text-[#101820]">{s.title}</h3>
              <p className="mt-1 text-sm text-[#52616B]">{s.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 rounded-xl border border-[#F2D3A8] bg-[#FDF4E7] p-5">
          <h3 className="text-base font-semibold text-[#8A4B00]">{p.guardTitle}</h3>
          <ul className="mt-2 space-y-1.5">
            {p.guards.map((g) => (
              <li key={g} className="text-sm text-[#101820]">
                {g}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <EvidenceSection c={c} go={go} />
      <FaqSection c={c} go={go} />
      <FinalCta c={c} go={go} />
    </>
  );
};
