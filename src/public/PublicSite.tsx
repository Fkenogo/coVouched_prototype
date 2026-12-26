import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, FlaskConical, Menu, X } from 'lucide-react';
import { DemoState, Language, PersonaId } from '../domain';
import { PUBLIC_COPY } from '../i18n/publicSite';
import { DemoControlsBar } from '../components/DemoControlsBar';
import { DiscoverView } from '../views/DiscoverView';
import { PublicPassportView } from '../views/PublicPassportView';
import { HomePage, HowPage, IndividualsPage, InstitutionsPage } from './PublicPages';
import { AcceptInvitation, InstitutionKind, InstitutionRegisterPage, RegisterAttempt, RegisterPage, SignInPage } from './PublicFlows';
import { PublicRoute, parseHash, routeToHash } from './PublicUi';
import { TaxonomyNotice } from '../components/TaxonomyNotice';

interface PublicSiteProps {
  state: DemoState;
  t: (k: string) => string;
  demoBarProps: React.ComponentProps<typeof DemoControlsBar>;
  onChangeLanguage: (lang: Language) => void;
  onSignIn: (persona: Exclude<PersonaId, 'visitor'>, returnPassportId?: string) => void;
  onRegister: (input: { fullName: string; email: string; password: string }) => RegisterAttempt;
  onReplaceRegistrant: (input: { fullName: string; email: string; password: string }) => void;
  onSignInWithPassword: (input: { email: string; password: string }) => boolean;
  onEnterInstitution: (kind: InstitutionKind) => void;
  onAcceptInvitation: AcceptInvitation;
  /** The claim form for a CV-derived draft, shown with the other sign-in options. */
  claimForm?: React.ReactNode;
}

const DEMO_OPEN_KEY = 'covouched_public_demo_tools_open';

export const PublicSite: React.FC<PublicSiteProps> = ({
  state,
  t,
  demoBarProps,
  onChangeLanguage,
  onSignIn,
  onRegister,
  onReplaceRegistrant,
  onSignInWithPassword,
  onEnterInstitution,
  onAcceptInvitation,
  claimForm,
}) => {
  const lang = state.language;
  const c = PUBLIC_COPY[lang];
  const [route, setRoute] = useState<PublicRoute>(() => parseHash(window.location.hash));
  const [menuOpen, setMenuOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(() => {
    try {
      return window.localStorage.getItem(DEMO_OPEN_KEY) === '1';
    } catch {
      return false;
    }
  });
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash(window.location.hash));
      setMenuOpen(false);
      window.scrollTo({ top: 0 });
      mainRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const go = useCallback((hash: string) => {
    if (window.location.hash === hash) {
      setRoute(parseHash(hash));
      window.scrollTo({ top: 0 });
      setMenuOpen(false);
      return;
    }
    window.location.hash = hash;
  }, []);

  const toggleDemo = () => {
    setDemoOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(DEMO_OPEN_KEY, next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const navItems: { label: string; route: PublicRoute; match: PublicRoute['name'][] }[] = [
    { label: c.nav.how, route: { name: 'how' }, match: ['how'] },
    { label: c.nav.individuals, route: { name: 'individuals' }, match: ['individuals'] },
    { label: c.nav.institutions, route: { name: 'institutions' }, match: ['institutions'] },
    { label: c.nav.explore, route: { name: 'explore' }, match: ['explore', 'passport'] },
  ];

  const renderNavLink = (item: (typeof navItems)[number], mobile?: boolean) => {
    const active = item.match.includes(route.name);
    const href = routeToHash(item.route);
    return (
      <a
        key={item.label}
        href={href}
        aria-current={active ? 'page' : undefined}
        onClick={(e) => {
          e.preventDefault();
          go(href);
        }}
        className={
          mobile
            ? `flex min-h-[48px] items-center rounded-lg px-3 text-base font-medium ${
                active ? 'bg-[#EEF6FA] text-[#125066]' : 'text-[#101820] hover:bg-[#F1F4F6]'
              }`
            : `inline-flex min-h-[44px] items-center whitespace-nowrap border-b-2 px-0.5 text-sm font-medium ${
                active
                  ? 'border-[#176480] text-[#125066]'
                  : 'border-transparent text-[#3A4953] hover:text-[#101820]'
              }`
        }
      >
        {item.label}
      </a>
    );
  };

  const langToggle = (
    <div
      role="group"
      aria-label={c.nav.langLabel}
      className="inline-flex items-center rounded-lg border border-[#D9E0E3] bg-white p-0.5"
    >
      {(['en', 'fr'] as Language[]).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => onChangeLanguage(l)}
          aria-pressed={lang === l}
          className={`min-h-[40px] min-w-[40px] rounded-md px-2 text-xs font-semibold ${
            lang === l ? 'bg-[#176480] text-white' : 'text-[#52616B] hover:text-[#101820]'
          }`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );

  const createHref = routeToHash({ name: 'register' });
  const signInHref = routeToHash({ name: 'sign-in' });

  let page: React.ReactNode;
  switch (route.name) {
    case 'individuals':
      page = <IndividualsPage c={c} go={go} />;
      break;
    case 'institutions':
      page = <InstitutionsPage c={c} go={go} />;
      break;
    case 'how':
      page = <HowPage c={c} go={go} />;
      break;
    case 'explore':
      page = (
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <p className="mb-4 rounded-lg border border-[#BCD8E5] bg-[#EEF6FA] px-4 py-2 text-sm text-[#125066]">
            {c.explore.banner}
          </p>
          <DiscoverView
            state={state}
            lang={lang}
            t={t}
            onOpenPassport={(id) => go(routeToHash({ name: 'passport', passportId: id }))}
            onStartCreatePassport={() => go(createHref)}
          />
        </div>
      );
      break;
    case 'passport':
      page = (
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          <PublicPassportView
            state={state}
            passportId={route.passportId}
            lang={lang}
            t={t}
            onBack={() => go(routeToHash({ name: 'explore' }))}
            onSignInAsPersona={(id) => onSignIn(id, route.passportId)}
            onSendEnquiry={() => {
              /* visitors cannot send enquiries; the view prompts sign-in */
            }}
            onRequestRelationship={() => {
              /* signed-out visitors see a sign-in prompt instead of connection actions */
            }}
            onRespondRelationship={() => {}}
            onEndorseOrRecommend={() => {}}
          />
        </div>
      );
      break;
    case 'register':
      page = <RegisterPage
          c={c}
          lang={lang}
          go={go}
          onRegister={onRegister}
          onReplaceRegistrant={onReplaceRegistrant}
        />;
      break;
    case 'register-institution':
      page = (
        <InstitutionRegisterPage c={c} lang={lang} go={go} state={state} onEnter={onEnterInstitution} />
      );
      break;
    case 'sign-in':
      page = (
        <SignInPage
          c={c}
          lang={lang}
          go={go}
          returnPassportId={route.returnPassportId}
          onSignIn={onSignIn}
          onSignInWithPassword={onSignInWithPassword}
          onAcceptInvitation={onAcceptInvitation}
          claimForm={claimForm}
        />
      );
      break;
    default:
      page = <HomePage c={c} go={go} state={state} />;
  }

  const showBack = route.name === 'register' || route.name === 'register-institution' || route.name === 'sign-in';

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#101820]">
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#176480]"
      >
        Skip to content
      </a>

      {/* Prototype controls: separate from the public product navigation, collapsible */}
      <div className="border-b border-[#D9E0E3] bg-[#F1F4F6]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-1 md:px-6">
          <p className="flex min-w-0 items-center gap-1.5 text-[11px] text-[#52616B]">
            <FlaskConical className="h-3.5 w-3.5 shrink-0 text-[#8A4B00]" aria-hidden="true" />
            <span className="truncate">
              <strong className="font-semibold text-[#101820]">{c.nav.demoTools}</strong> · {c.nav.demoNote}
            </span>
          </p>
          <button
            type="button"
            onClick={toggleDemo}
            aria-expanded={demoOpen}
            aria-controls="prototype-controls"
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded px-2 text-xs font-medium text-[#176480] hover:bg-white"
          >
            {demoOpen ? c.nav.demoHide : c.nav.demoShow}
            {demoOpen ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
        {demoOpen && (
          <div id="prototype-controls">
            <DemoControlsBar {...demoBarProps} />
          </div>
        )}
      </div>

      <header className="sticky top-0 z-40 border-b border-[#D9E0E3] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              go('#/');
            }}
            aria-label="coVouched"
            className="flex min-h-[44px] shrink-0 items-center"
          >
            <img src="/assets/aistudio/image_78ba8f1f.png" alt="coVouched" className="h-8 w-auto object-contain" />
          </a>

          <nav aria-label={c.nav.primaryLabel} className="hidden items-center gap-4 lg:flex xl:gap-6">
            {navItems.map((item) => renderNavLink(item))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {langToggle}
            <a
              href={signInHref}
              onClick={(e) => {
                e.preventDefault();
                go(signInHref);
              }}
              className="hidden min-h-[44px] items-center whitespace-nowrap rounded-lg px-2 text-sm font-semibold text-[#176480] hover:bg-[#EEF6FA] sm:inline-flex"
            >
              {c.nav.signIn}
            </a>
            <a
              href={createHref}
              onClick={(e) => {
                e.preventDefault();
                go(createHref);
              }}
              className="hidden min-h-[44px] items-center whitespace-nowrap rounded-lg bg-[#176480] px-3.5 text-sm font-semibold text-white hover:bg-[#125066] md:inline-flex"
            >
              {c.nav.create}
            </a>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="public-mobile-menu"
              aria-label={menuOpen ? c.nav.closeMenu : c.nav.menu}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#D9E0E3] text-[#101820] lg:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="public-mobile-menu"
            aria-label={c.nav.primaryLabel}
            className="border-t border-[#D9E0E3] bg-white px-4 pb-4 pt-2 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => renderNavLink(item, true))}
              <a
                href={signInHref}
                onClick={(e) => {
                  e.preventDefault();
                  go(signInHref);
                }}
                className="flex min-h-[48px] items-center rounded-lg px-3 text-base font-medium text-[#176480] hover:bg-[#F1F4F6]"
              >
                {c.nav.signIn}
              </a>
              <a
                href={createHref}
                onClick={(e) => {
                  e.preventDefault();
                  go(createHref);
                }}
                className="mt-2 flex min-h-[48px] items-center justify-center rounded-lg bg-[#176480] px-4 text-base font-semibold text-white hover:bg-[#125066]"
              >
                {c.nav.create}
              </a>
            </div>
          </nav>
        )}
      </header>

      <main id="main" ref={mainRef} tabIndex={-1} className="flex-1 outline-none">
        {showBack && (
          <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
            <button
              type="button"
              onClick={() => (window.history.length > 1 ? window.history.back() : go('#/'))}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#176480]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {c.breadcrumb.back}
            </button>
          </div>
        )}
        {page}
      </main>

      <footer className="border-t border-[#D9E0E3] bg-[#101820] text-[#D9E0E3]">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr]">
          <div>
            <img
              src="/assets/aistudio/image_78ba8f1f.png"
              alt="coVouched"
              className="h-7 w-auto rounded bg-white p-1 object-contain"
            />
            <p className="mt-3 text-sm font-semibold text-white">{c.footer.tagline}</p>
            <p className="mt-1 text-sm">{c.footer.free}</p>
            <p className="mt-1 text-sm">{c.footer.privacy}</p>
            <p className="mt-3 text-xs text-[#9FB0BA]">{c.footer.simulation}</p>
            <TaxonomyNotice language={lang} className="mt-2 text-xs text-[#9FB0BA]" />
          </div>
          <nav aria-label="Footer" className="flex flex-col gap-1 text-sm">
            {[...navItems.map((n) => ({ label: n.label, route: n.route })), { label: c.nav.signIn, route: { name: 'sign-in' } as PublicRoute }, { label: c.nav.create, route: { name: 'register' } as PublicRoute }].map(
              (item) => (
                <a
                  key={item.label}
                  href={routeToHash(item.route)}
                  onClick={(e) => {
                    e.preventDefault();
                    go(routeToHash(item.route));
                  }}
                  className="inline-flex min-h-[36px] items-center text-[#D9E0E3] underline-offset-4 hover:text-white hover:underline"
                >
                  {item.label}
                </a>
              )
            )}
          </nav>
        </div>
      </footer>
    </div>
  );
};
