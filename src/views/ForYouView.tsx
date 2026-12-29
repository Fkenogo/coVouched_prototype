import React from 'react';
import { NextStepsPanel } from '../components/NextStepsPanel';
import { ForYouOpportunities } from './opportunities/PersonalOpportunities';
import { ForYouOverview, type ForYouTarget } from '../components/ForYouOverview';
import {
  DemoState,
  Language,
} from '../domain';

interface ForYouViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  onOpenPassport: (passportId: string) => void;
  onNavigate: (target: ForYouTarget) => void;
  onOpenOpportunity: (id?: string) => void;
  isNewlyActivated?: boolean;
}

export const ForYouView: React.FC<ForYouViewProps> = ({
  state,
  lang,
  t,
  onOpenPassport,
  onNavigate,
  onOpenOpportunity,
  isNewlyActivated,
}) => {
  if (state.activePersona === 'visitor') {
    return (
      <div className="rounded-lg border border-[#D9E0E3] bg-white p-6">
        <h1 className="text-lg font-semibold text-[#101820]">{t('forYou.title')}</h1>
        <p className="mt-1 text-sm text-[#52616B]">
          {lang === 'fr'
            ? 'Sélectionnez un profil signé (par exemple Grace Mutesi ou Kevin Mwangi) pour voir des suggestions personnalisées explicables.'
            : 'Switch to a signed-in persona (such as Grace Mutesi or Kevin Mwangi) to view explainable suggestions.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <ForYouOverview state={state} personId={state.activePersona} lang={lang} onNavigate={onNavigate} onOpenPassport={onOpenPassport}>
        <ForYouOpportunities state={state} lang={lang} onOpen={onOpenOpportunity} />
        <details className="rounded-lg border border-[#D9E0E3] bg-white p-3" open={isNewlyActivated} data-testid="for-you-guidance">
          <summary className="min-h-[36px] cursor-pointer text-sm font-semibold text-[#101820]">{lang === 'fr' ? 'Guide de démarrage' : 'Getting started guide'}</summary>
          <div className="mt-2">
            <NextStepsPanel state={state} personId={state.activePersona} lang={lang} isNewlyActivated={!!isNewlyActivated} onNavigate={onNavigate} />
          </div>
        </details>
      </ForYouOverview>
    </div>
  );
};
