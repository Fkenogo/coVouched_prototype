import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Language } from '../domain';

interface OnboardingBannerProps {
  lang: Language;
  /** 'draft' = building the draft, 'live' = passport activated */
  stage: 'draft' | 'live';
  onContinue: () => void;
}

const COPY = {
  en: {
    label: 'Creating your Work Passport',
    steps: ['Account', 'Draft your passport', 'Choose visibility'],
    draft:
      'Step 2 of 3. Import a CV or add records, review them, then choose visibility using the activate option. Nothing is public until you choose.',
    live: 'Your Work Passport is active. You chose who can see it.',
    cont: 'Continue to my workspace',
  },
  fr: {
    label: 'Création de votre passeport professionnel',
    steps: ['Compte', 'Brouillon du passeport', 'Choisir la visibilité'],
    draft:
      'Étape 2 sur 3. Importez un CV ou ajoutez des éléments, relisez-les, puis choisissez la visibilité avec l’option d’activation. Rien n’est public tant que vous ne le décidez pas.',
    live: 'Votre passeport professionnel est actif. Vous avez choisi qui peut le voir.',
    cont: 'Continuer vers mon espace',
  },
} as const;

export const OnboardingBanner: React.FC<OnboardingBannerProps> = ({ lang, stage, onContinue }) => {
  const k = COPY[lang];
  const current = stage === 'live' ? 3 : 1;
  return (
    <section
      aria-label={k.label}
      className="mb-4 rounded-lg border border-[#BCD8E5] bg-[#EEF6FA] p-4"
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-[#125066]">{k.label}</p>
      <ol className="mt-2 flex flex-wrap gap-2">
        {k.steps.map((s, i) => (
          <li
            key={s}
            aria-current={i === current ? 'step' : undefined}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              i < current || stage === 'live'
                ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
                : i === current
                  ? 'border-[#176480] bg-[#176480] text-white'
                  : 'border-[#D9E0E3] bg-white text-[#52616B]'
            }`}
          >
            {(i < current || stage === 'live') && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
            {s}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-[#101820]">{stage === 'live' ? k.live : k.draft}</p>
      {stage === 'live' && (
        <button
          type="button"
          onClick={onContinue}
          className="mt-3 min-h-[44px] rounded-lg bg-[#176480] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125066]"
        >
          {k.cont}
        </button>
      )}
    </section>
  );
};
