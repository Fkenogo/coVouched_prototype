import React from 'react';
import { ArrowRight } from 'lucide-react';

export type PublicRoute =
  | { name: 'home' }
  | { name: 'individuals' }
  | { name: 'institutions' }
  | { name: 'how' }
  | { name: 'explore' }
  | { name: 'passport'; passportId: string }
  | { name: 'register' }
  | { name: 'register-institution' }
  | { name: 'sign-in'; returnPassportId?: string };

export const routeToHash = (route: PublicRoute): string => {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'individuals':
      return '#/individuals';
    case 'institutions':
      return '#/institutions';
    case 'how':
      return '#/how-it-works';
    case 'explore':
      return '#/explore';
    case 'passport':
      return `#/passport/${route.passportId}`;
    case 'register':
      return '#/register';
    case 'register-institution':
      return '#/register/institution';
    case 'sign-in':
      return route.returnPassportId ? `#/sign-in?passport=${route.returnPassportId}` : '#/sign-in';
  }
};

export const parseHash = (hash: string): PublicRoute => {
  const [pathRaw, query = ''] = hash.replace(/^#/, '').split('?');
  const path = pathRaw.replace(/\/+$/, '') || '/';
  if (path === '/individuals') return { name: 'individuals' };
  if (path === '/institutions') return { name: 'institutions' };
  if (path === '/how-it-works') return { name: 'how' };
  if (path === '/explore') return { name: 'explore' };
  if (path.startsWith('/passport/')) return { name: 'passport', passportId: path.slice('/passport/'.length) };
  if (path === '/register') return { name: 'register' };
  if (path === '/register/institution') return { name: 'register-institution' };
  if (path === '/sign-in') {
    const returnPassportId = new URLSearchParams(query).get('passport') ?? undefined;
    return { name: 'sign-in', returnPassportId };
  }
  return { name: 'home' };
};

interface LinkButtonProps {
  href: string;
  onGo: (hash: string) => void;
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'quiet' | 'onDark';
  arrow?: boolean;
  className?: string;
}

const VARIANT: Record<NonNullable<LinkButtonProps['variant']>, string> = {
  primary: 'bg-[#176480] text-white hover:bg-[#125066]',
  secondary: 'border border-[#176480] bg-white text-[#176480] hover:bg-[#EEF6FA]',
  quiet: 'text-[#176480] hover:bg-[#EEF6FA]',
  onDark: 'bg-white text-[#125066] hover:bg-[#EEF6FA]',
};

/** Real anchor with a hash href: keyboard-accessible, middle-click safe, no dead buttons. */
export const LinkButton: React.FC<LinkButtonProps> = ({
  href,
  onGo,
  children,
  variant = 'primary',
  arrow,
  className = '',
}) => (
  <a
    href={href}
    onClick={(e) => {
      e.preventDefault();
      onGo(href);
    }}
    className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-center text-base font-semibold transition-colors ${VARIANT[variant]} ${className}`}
  >
    <span>{children}</span>
    {arrow && <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
  </a>
);

export const Section: React.FC<{
  id?: string;
  tone?: 'white' | 'canvas' | 'tint';
  children: React.ReactNode;
  labelledBy?: string;
}> = ({ id, tone = 'white', children, labelledBy }) => (
  <section
    id={id}
    aria-labelledby={labelledBy}
    className={`scroll-mt-20 ${
      tone === 'white' ? 'bg-white' : tone === 'tint' ? 'bg-[#EEF6FA]' : 'bg-[#F8F8F8]'
    }`}
  >
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">{children}</div>
  </section>
);

export const SectionHeading: React.FC<{
  id: string;
  title: string;
  intro?: string;
  center?: boolean;
  asH1?: boolean;
}> = ({ id, title, intro, center, asH1 }) => {
  const Tag = asH1 ? 'h1' : 'h2';
  return (
  <div className={`max-w-2xl ${center ? 'mx-auto text-center' : ''}`}>
    <Tag
      id={id}
      className={`font-semibold tracking-tight text-[#101820] ${
        asH1 ? 'text-3xl sm:text-5xl' : 'text-2xl sm:text-3xl'
      }`}
    >
      {title}
    </Tag>
    {intro && <p className="mt-3 text-base leading-relaxed text-[#52616B]">{intro}</p>}
  </div>
  );
};
