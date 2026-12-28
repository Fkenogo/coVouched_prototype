/** Requests in one place: received, sent and history, filtered by type. Each kind keeps its own consent. */
import React, { useState } from 'react';
import {
  DemoState,
  Language,
  RequestItem,
  RequestType,
  cancelAccessRequest,
  requestItems,
  respondToAccess,
  respondToRelationship,
  withdrawAccess,
} from '../domain';
import { REQUEST_COPY } from '../i18n/requestsHub';
import { formatFullDate } from '../i18n/dictionary';

export type RequestTab = 'received' | 'sent' | 'history';

/** Types whose own panel carries the actions on a tab, so they are not also listed as a row there. */
const PANEL_TYPES: Record<RequestTab, RequestType[]> = {
  received: ['work_verification', 'qualification_confirmation', 'enquiry', 'participation', 'candidate_evidence', 'representation', 'opportunity', 'presentation', 'institution_record', 'correction'],
  sent: ['work_verification', 'enquiry', 'participation'],
  history: [],
};

export const RequestsHub: React.FC<{
  state: DemoState;
  lang: Language;
  apply: (fn: (s: DemoState) => DemoState) => void;
  onClaimInvitation: () => void;
  /** The action panels for the chosen tab and type. */
  children: (tab: RequestTab, shows: (...types: RequestType[]) => boolean) => React.ReactNode;
}> = ({ state, lang, apply, onClaimInvitation, children }) => {
  const c = REQUEST_COPY[lang];
  const [tab, setTab] = useState<RequestTab>('received');
  const [type, setType] = useState<RequestType | 'all'>('all');
  const me = state.activePersona;
  const all = requestItems(state, me);
  const inTab = (i: RequestItem, x: RequestTab) => (x === 'history' ? !i.pending : i.pending && i.direction === x);
  const listed = all.filter((i) => inTab(i, tab) && (type === 'all' || i.type === type));
  const rows = listed.filter((i) => !PANEL_TYPES[tab].includes(i.type));
  const types = Array.from(new Set(all.map((i) => i.type)));
  // A panel appears only when this person has something of its kind. Confirmation and certificate
  // queues also serve reviewers, whose work is not all listed here, so those are always offered.
  const shows = (...wanted: RequestType[]) =>
    (type === 'all' || wanted.includes(type)) && (wanted.includes('qualification_confirmation') || all.some((i) => wanted.includes(i.type)));
  const button = 'min-h-[40px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#101820]';

  return (
    <div className="space-y-4" data-testid="requests-hub">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold text-[#101820]">{c.title}</h1>
        <p className="text-sm text-[#52616B]">{c.intro}</p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label={c.title} className="flex rounded border border-[#D9E0E3] bg-white p-0.5">
          {(['received', 'sent', 'history'] as const).map((x) => {
            const count = x === 'history' ? 0 : all.filter((i) => inTab(i, x)).length;
            return (
              <button key={x} type="button" role="tab" aria-selected={tab === x} data-testid={`requests-${x}`} onClick={() => setTab(x)}
                className={`min-h-[40px] rounded px-3 text-sm font-medium ${tab === x ? 'bg-[#EEF6FA] text-[#176480]' : 'text-[#52616B]'}`}>
                {c.tabs[x]}{count > 0 && <span className="ml-1.5 tabular-nums text-xs font-semibold text-[#8A4B00]">{count}</span>}
              </button>
            );
          })}
        </div>
        <label className="text-xs font-medium text-[#52616B]">
          <span className="sr-only">{c.typeLabel}</span>
          <select data-testid="requests-type" value={type} onChange={(e) => setType(e.target.value as RequestType | 'all')} className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-2 text-xs text-[#101820]">
            <option value="all">{c.allTypes}</option>
            {types.map((x) => <option key={x} value={x}>{c.types[x]}</option>)}
          </select>
        </label>
      </div>

      {(rows.length > 0 || listed.length === 0) && <ul className="divide-y divide-[#EEF1F3] rounded-lg border border-[#D9E0E3] bg-white" data-testid="request-list">
        {listed.length === 0 && <li className="p-4 text-sm text-[#52616B]">{c.empty}</li>}
        {rows.map((i) => (
          <li key={`${i.type}-${i.direction}-${i.id}`} data-testid="request-row" data-type={i.type} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
            <div className="min-w-0 flex-1 basis-56">
              <p className="font-semibold text-[#101820]">{c.types[i.type]}{i.who && ` · ${i.who}`}</p>
              {i.detail && <p className="break-words text-xs text-[#3A4953]">{i.detail}</p>}
              <p className="text-xs text-[#52616B]">
                {i.direction === 'sent' ? c.sentLabel : c.receivedLabel}{i.at && ` · ${formatFullDate(i.at, lang)}`} · {c.status[i.status] ?? i.status.replace(/_/g, ' ')}
              </p>
            </div>
            {i.type === 'access' && i.direction === 'received' && i.pending && me !== 'visitor' && (
              <span className="flex gap-2">
                <button type="button" data-testid="access-decline" className={button} onClick={() => apply((s) => respondToAccess(s, me, i.id, false))}>{c.decline}</button>
                <button type="button" data-testid="access-approve" className="min-h-[40px] rounded bg-[#35642B] px-3 text-xs font-medium text-white" onClick={() => apply((s) => respondToAccess(s, me, i.id, true))}>{c.approve}</button>
              </span>
            )}
            {i.type === 'access' && i.direction === 'received' && i.status === 'approved' && me !== 'visitor' && (
              <button type="button" data-testid="access-withdraw" className={button} onClick={() => apply((s) => withdrawAccess(s, me, i.id))}>{c.withdraw}</button>
            )}
            {i.type === 'access' && i.direction === 'sent' && i.pending && me !== 'visitor' && (
              <button type="button" className={button} onClick={() => apply((s) => cancelAccessRequest(s, me, i.id))}>{c.cancel}</button>
            )}
            {i.type === 'connection' && i.direction === 'received' && i.pending && (
              <span className="flex gap-2">
                <button type="button" data-testid="connection-decline" className={button} onClick={() => apply((s) => respondToRelationship(s, i.id, false))}>{c.decline}</button>
                <button type="button" data-testid="connection-accept" className="min-h-[40px] rounded bg-[#35642B] px-3 text-xs font-medium text-white" onClick={() => apply((s) => respondToRelationship(s, i.id, true))}>{c.accept}</button>
              </span>
            )}
          </li>
        ))}
      </ul>}

      {tab !== 'history' && children(tab, shows)}

      <p className="text-xs text-[#52616B]">
        {c.claimHint}{' '}
        <button type="button" data-testid="open-claim" className="min-h-[40px] font-medium text-[#176480] underline" onClick={onClaimInvitation}>{c.claimAction}</button>
      </p>
    </div>
  );
};
