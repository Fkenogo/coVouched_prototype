import React from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import {
  DemoState,
  Language,
  SUMMARY_FIELDS,
  accessRequestsOf,
  evaluationPermission,
  firmSharesOf,
  projectPublicSearch,
  revokeFirmShare,
  setDetailAccess,
  setEvaluationPermission,
  setPassportVisibilityAndActivate,
  setSummaryField,
  summaryShows,
  updatePersonalisationSettings,
  withdrawAccess,
} from '../domain';
import { ADMIN_COPY } from '../i18n/personalAdmin';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { TaxonomyNotice } from '../components/TaxonomyNotice';
import { PassportSummaryCard } from '../components/PassportSummaryCard';

interface SettingsViewProps {
  state: DemoState;
  language: Language;
  offlineCachingEnabled: boolean;
  isOnline: boolean;
  update: (s: DemoState) => void;
  notify: (m: string) => void;
  onOpenPassport: (passportId: string) => void;
  onOpenMyPassport: () => void;
  onChangeLanguage: (lang: Language) => void;
  onToggleOfflineCaching: (enabled: boolean) => void;
  /** Scoped sharing, preview, expiry and withdrawal. */
  sharing?: React.ReactNode;
  t: (k: string) => string;
}

const card = 'space-y-3 rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5';
const h2 = 'text-base font-semibold text-[#101820]';
const note = 'text-xs text-[#52616B]';
const toggle = 'flex min-h-[44px] items-center justify-between gap-3 text-sm text-[#101820]';
const box = 'h-5 w-5 shrink-0 accent-[#176480]';

export const SettingsView: React.FC<SettingsViewProps> = ({
  state, language, offlineCachingEnabled, isOnline, update, notify, onOpenPassport, onOpenMyPassport,
  onChangeLanguage, onToggleOfflineCaching, sharing, t,
}) => {
  const c = ADMIN_COPY[language].settings;
  const me = state.activePersona === 'visitor' ? undefined : state.activePersona;
  const person = me ? state.people[me] : undefined;
  const passport = state.passports.find((p) => p.ownerId === me && p.status === 'active');
  const preview = passport && projectPublicSearch(state, '', { country: 'all', sector: 'all', skill: 'all', availability: 'all', evidenceSource: 'all' }).find((x) => x.passportId === passport.id);
  const approved = accessRequestsOf(state).filter((r) => r.ownerId === me && r.status === 'approved');

  return (
    <div className="space-y-4" data-testid="settings-view">
      <h1 className="text-xl font-semibold text-[#101820]">{t('settings.title')}</h1>

      {me && passport && (
        <section className={card} data-testid="settings-privacy">
          <h2 className={h2}>{c.privacy}</h2>

          <h3 className="text-sm font-semibold text-[#101820]">{c.discoverability}</h3>
          <p className={note}>{c.discoverabilityNote}</p>
          <ul className="divide-y divide-[#EEF1F3]">
            {c.fixed.map((label) => (
              <li key={label} className={toggle}><span>{label}</span><span className="text-xs font-medium text-[#52616B]">{c.visible}</span></li>
            ))}
            {SUMMARY_FIELDS.map((f) => (
              <li key={f}>
                <label className={toggle}>
                  <span>
                    {c.fields[f]}
                    {f === 'skills' && <span className="block text-xs text-[#52616B]">{language === 'fr' ? 'Cocher affiche toutes vos compétences sur la fiche, y compris celles marquées privées à la création.' : 'Ticking this shows all your skills on the card, including any you marked private during creation.'}</span>}
                  </span>
                  <input type="checkbox" className={box} data-testid={`summary-${f}`} checked={summaryShows(passport, f)} onChange={(e) => update(setSummaryField(state, me, f, e.target.checked))} />
                </label>
              </li>
            ))}
          </ul>
          {preview && (
            <div data-testid="summary-preview" className="max-w-md">
              <p className="mb-1 text-xs font-medium text-[#52616B]">{c.preview}</p>
              <PassportSummaryCard item={preview} lang={language} t={t} onOpen={onOpenPassport} />
            </div>
          )}

          <h3 className="border-t border-[#D9E0E3] pt-3 text-sm font-semibold text-[#101820]">{c.passportAccess}</h3>
          {(['public', 'private'] as const).map((v) => (
            <label key={v} className="flex min-h-[44px] items-center gap-2 text-sm text-[#101820]">
              <input type="radio" name="passport-visibility" className={box} data-testid={`visibility-${v}`} checked={passport.visibility === v} onChange={() => update(setPassportVisibilityAndActivate(state, me, v, false))} />
              {c[v]}
            </label>
          ))}
          {passport.visibility === 'private' && (
            <label className={toggle}>
              <span>{c.allowRequests}</span>
              <input type="checkbox" className={box} data-testid="allow-requests" checked={passport.detailAccess !== 'closed'} onChange={(e) => update(setDetailAccess(state, me, e.target.checked ? 'request' : 'closed'))} />
            </label>
          )}
          <p className="text-xs font-medium text-[#101820]">{c.approved}</p>
          {approved.length === 0 && <p className={note}>{c.noApproved}</p>}
          {approved.map((r) => (
            <div key={r.id} className={toggle}>
              <span>{state.people[r.requesterId]?.fullName}</span>
              <button type="button" className="min-h-[40px] rounded border border-[#D9E0E3] px-3 text-xs font-medium text-[#B42318]" onClick={() => update(withdrawAccess(state, me, r.id))}>{c.withdraw}</button>
            </div>
          ))}

          <h3 className="border-t border-[#D9E0E3] pt-3 text-sm font-semibold text-[#101820]">{c.records}</h3>
          <p className={note}>{c.recordsNote}</p>
          <button type="button" className="min-h-[40px] text-sm font-medium text-[#176480] underline" onClick={onOpenMyPassport}>{c.openPassport}</button>

          <div className="space-y-1 border-t border-[#D9E0E3] pt-3" data-testid="evaluation-permission">
            <h3 className="text-sm font-semibold text-[#101820]">{c.engagement}</h3>
            <p className={note}>{c.engagementNote}</p>
            <label className={toggle}>
              <span>{c.evaluation}</span>
              <input type="checkbox" className={box} checked={evaluationPermission(state, me)?.status === 'active'} onChange={(e) => update(setEvaluationPermission(state, me, e.target.checked).nextState)} />
            </label>
            <p className={note}>{c.evaluationNote}</p>
          </div>
        </section>
      )}

      {me && (
        <section className="space-y-3" data-testid="settings-sharing">
          <h2 className={h2}>{c.sharing}</h2>
          {firmSharesOf(state, me).map((d) => (
            <div key={d.id} data-testid="firm-share" className={`${card} flex flex-wrap items-center justify-between gap-2 text-sm`}>
              <span>{state.organisations.find((o) => o.id === d.orgId)?.name}: {c.firmUses}</span>
              <button type="button" className="min-h-[40px] rounded border border-[#D9E0E3] px-3 text-xs font-medium text-[#B42318]" onClick={() => { update(revokeFirmShare(state, me, d.id).nextState); notify(c.stopped); }}>{c.stop}</button>
            </div>
          ))}
          {sharing}
        </section>
      )}

      {me && person && (
        <section className={card}>
          <h2 className={h2}>{c.personalisation}</h2>
          <label className={toggle}>
            <span>{c.personalisationLabel}</span>
            <input type="checkbox" className={box} data-testid="personalisation" checked={person.personalisationEnabled} onChange={(e) => update(updatePersonalisationSettings(state, me, e.target.checked))} />
          </label>
          <p className={note}>{c.personalisationNote}</p>
        </section>
      )}

      <section className={card}>
        <h2 className={h2}>{c.language}</h2>
        <select aria-label="Language / Langue" data-testid="settings-language" value={language} onChange={(e) => onChangeLanguage(e.target.value as Language)} className="min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-sm sm:w-64">
          <option value="en">English</option>
          <option value="fr">Français</option>
        </select>
      </section>

      <section className={card}>
        <h2 className={h2}>{c.notifications}</h2>
        <p className={note}>{c.notificationsNote}</p>
      </section>

      <section className={card}>
        <h2 className={h2}>{c.account}</h2>
        <p className={note}>{c.accountNote}</p>
      </section>

      <section className={card}>
        <h2 className={h2}>{c.app}</h2>
        <PWAInstallButton t={t} />
        <label className={toggle}>
          <span>{t('settings.offlineCaching')}</span>
          <input type="checkbox" className={box} checked={offlineCachingEnabled} onChange={(e) => onToggleOfflineCaching(e.target.checked)} />
        </label>
        <p className={note}>{t('settings.offlineCachingHelp')}</p>
        <p className="flex items-center gap-2 text-xs text-[#52616B]">
          {isOnline ? <Wifi className="h-4 w-4 text-[#35642B]" aria-hidden="true" /> : <WifiOff className="h-4 w-4 text-[#8A4B00]" aria-hidden="true" />}
          {isOnline ? t('app.onlineLabel') : t('app.offlineLabel')}
        </p>
      </section>
      <TaxonomyNotice language={language} className="text-xs text-[#52616B]" />
    </div>
  );
};
