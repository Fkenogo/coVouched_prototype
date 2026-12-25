import React, { useEffect, useId } from 'react';
import type { EvidenceNotice, Language } from '../domain';

/** Shown before a note is saved when evidence behind it has changed. It gives counts, never details. */
export const EvidenceWarning: React.FC<{ lang: Language; notice: EvidenceNotice | null; ack: string; onAck: (token: string) => void }> = ({ lang, notice, ack, onAck }) => {
  const id = useId();
  // An acknowledgement belongs to the note it was given for, not to the next one.
  useEffect(() => {
    if (!notice && ack) onAck('');
  }, [notice, ack, onAck]);
  if (!notice) return null;
  const fr = lang === 'fr';
  return (
    <div role="alert" data-testid="evidence-warning" className="w-full basis-full rounded border border-[#FEDF89] bg-[#FFFAEB] p-2 text-xs text-[#93370D]">
      <p className="font-semibold">
        {fr
          ? `Des preuves ont changé : ${notice.withdrawn} retirée(s), ${notice.superseded} remplacée(s).`
          : `Evidence has changed: ${notice.withdrawn} withdrawn, ${notice.superseded} superseded.`}
      </p>
      <p>
        {fr
          ? 'Appuyez-vous uniquement sur les preuves actuellement autorisées et ne reprenez aucun détail dont l’accès est restreint.'
          : 'Rely only on currently permitted evidence and do not repeat restricted details.'}
      </p>
      <label htmlFor={id} className="mt-1 flex min-h-[32px] items-start gap-2">
        <input id={id} type="checkbox" className="mt-0.5" checked={ack === notice.token} onChange={(e) => onAck(e.target.checked ? notice.token : '')} />
        <span>{fr ? 'Je le confirme pour cette note.' : 'I acknowledge this for this note.'}</span>
      </label>
    </div>
  );
};
