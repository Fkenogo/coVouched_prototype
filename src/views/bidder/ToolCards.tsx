/** The quick-action cards shared by institutional overviews. Presentation only: each panel opens an existing screen. */
import React, { useState } from 'react';
import { ArrowRight, FileText } from 'lucide-react';
import type { Language } from '../../domain';
import { L, card, muted } from './ui';

export interface ToolCard {
  id: string;
  icon: typeof FileText;
  title: [string, string];
  text: [string, string];
  action: [string, string];
  allowed: boolean;
  steps: [string, string][];
  panel: () => React.ReactNode;
}

export const ToolCards: React.FC<{ lang: Language; heading: string; tools: ToolCard[] }> = ({ lang, heading, tools }) => {
  const [chosen, setChosen] = useState<string | null>(null);
  const tool = tools.find((t) => t.id === chosen);
  return (
    <section className="space-y-2" data-testid="work-passport-tools">
      <h2 className="text-base font-semibold">{heading}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {tools.map((t) => (
          <button key={t.id} type="button" data-testid={`tool-${t.id}`} aria-expanded={chosen === t.id} onClick={() => setChosen(chosen === t.id ? null : t.id)}
            className={`${card} space-y-1 text-left hover:bg-[#EEF6FA] ${chosen === t.id ? 'ring-2 ring-[#176480]' : ''}`}>
            <span className="flex items-center gap-2 text-sm font-semibold"><t.icon className="h-4 w-4 shrink-0 text-[#176480]" aria-hidden="true" />{L(lang, ...t.title)}</span>
            <span className={`${muted} block`}>{L(lang, ...t.text)}</span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#176480]">{L(lang, ...t.action)} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></span>
          </button>
        ))}
      </div>
      {tool && (
        <div className="space-y-2 rounded-lg bg-[#F1F3F4] p-3 text-xs" data-testid="tool-panel">
          <ol className="grid gap-1 sm:grid-cols-3">{tool.steps.map((s, i) => <li key={i}><strong>{i + 1}.</strong> {L(lang, ...s)}</li>)}</ol>
          {tool.allowed ? tool.panel() : <p role="status">{L(lang, 'Your access does not include this. Ask a workspace administrator.', 'Vos accès ne le comprennent pas. Contactez un administrateur.')}</p>}
        </div>
      )}
    </section>
  );
};
