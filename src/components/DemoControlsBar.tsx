import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  KeyRound,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  FontPreset,
  Language,
  PROTOTYPE_VERSION,
  PersonaId,
  RepAuthorityStatus,
} from '../domain';

interface DemoControlsBarProps {
  activePersona: PersonaId;
  /** Name of the simulated new registrant, if one exists; replaces the seeded Jeanne label. */
  registrantName?: string;
  /** People who joined through an invitation in this prototype session. */
  joinedMembers?: { id: PersonaId; name: string }[];
  language: Language;
  fontPreset: FontPreset;
  isOnline: boolean;
  samuelCedarAuthority: RepAuthorityStatus;
  extra?: React.ReactNode;
  onChangePersona: (id: PersonaId) => void;
  onChangeLanguage: (lang: Language) => void;
  onChangeFont: (font: FontPreset) => void;
  onSimulateSamuelAuthority: (status: RepAuthorityStatus) => void;
  onSelectDemoClaimToken: (token: string) => void;
  onResetDemo: () => void;
  onResetCache: () => void;
  t: (k: string) => string;
}

const PERSONA_OPTIONS: { id: PersonaId; labelEn: string; labelFr: string }[] = [
  { id: 'operator-support', labelEn: 'Maya Niyonzima (Platform Support)', labelFr: 'Maya Niyonzima (Support plateforme)' },
  { id: 'operator-commercial', labelEn: 'David Mugisha (Platform Commercial)', labelFr: 'David Mugisha (Commercial plateforme)' },
  { id: 'operator', labelEn: 'Alex Nkurunziza (Platform Operator)', labelFr: 'Alex Nkurunziza (Opérateur de plateforme)' },
  { id: 'visitor', labelEn: 'Visitor (Signed out)', labelFr: 'Visiteur (déconnecté)' },
  { id: 'aline', labelEn: 'Aline Ndayizeye (Burundi)', labelFr: 'Aline Ndayizeye (Burundi)' },
  { id: 'jeanne', labelEn: 'Jeanne Habimana (New / FR CV)', labelFr: 'Jeanne Habimana (Nouvelle / CV FR)' },
  { id: 'grace', labelEn: 'Grace Mutesi (Rwanda)', labelFr: 'Grace Mutesi (Rwanda)' },
  { id: 'kevin', labelEn: 'Kevin Mwangi (Kenya)', labelFr: 'Kevin Mwangi (Kenya)' },
  { id: 'olivier', labelEn: 'Olivier Ndikumana (Demo candidate)', labelFr: 'Olivier Ndikumana (Candidat fictif)' },
  { id: 'esther', labelEn: 'Esther Uwimana (Demo candidate)', labelFr: 'Esther Uwimana (Candidate fictive)' },
  { id: 'mariam', labelEn: 'Mariam Niyonzima (Verifier)', labelFr: 'Mariam Niyonzima (Vérificatrice)' },
  { id: 'samuel', labelEn: 'Samuel Kato (Cedar Bridge Rep)', labelFr: 'Samuel Kato (Rep. Cedar Bridge)' },
  { id: 'bank-admin', labelEn: 'Patrick Nshimirimana (Employer administrator · Great Lakes Bank)', labelFr: 'Patrick Nshimirimana (Administrateur employeur · Great Lakes Bank)' },
  { id: 'bank-verifier', labelEn: 'Chantal Irakoze (Authorised verifier · Great Lakes Bank)', labelFr: 'Chantal Irakoze (Vérificatrice autorisée · Great Lakes Bank)' },
  { id: 'bank-evaluator', labelEn: 'Yves Hakizimana (Recruitment evaluator · Great Lakes Bank)', labelFr: 'Yves Hakizimana (Évaluateur · Great Lakes Bank)' },
  { id: 'hr', labelEn: 'Claudine Mukamana (HR Cedar / Academic Horizon)', labelFr: 'Claudine Mukamana (RH Cedar / Académique Horizon)' },
  { id: 'academic-admin', labelEn: 'Josephine Auma (Institution administrator · Horizon)', labelFr: 'Josephine Auma (Administratrice · Horizon)' },
  { id: 'academic-registrar', labelEn: 'Dr Peter Ssemwogerere (Authorised registrar · Horizon)', labelFr: 'Dr Peter Ssemwogerere (Secrétaire académique autorisé · Horizon)' },
  { id: 'academic-staff', labelEn: 'Irene Nansubuga (Limited staff · Horizon)', labelFr: 'Irene Nansubuga (Personnel à accès limité · Horizon)' },
  { id: 'academic-dean', labelEn: 'Prof. Agnes Kyomugisha (Representative, no workspace · Horizon)', labelFr: 'Prof. Agnes Kyomugisha (Représentante sans espace · Horizon)' },
  { id: 'agency-admin', labelEn: 'Sarah Namukasa (Agency Administrator · Northfield)', labelFr: 'Sarah Namukasa (Administratrice · Northfield)' },
  { id: 'daniel', labelEn: 'Daniel Okello (Agency member · Northfield)', labelFr: 'Daniel Okello (Membre · Northfield)' },
  { id: 'buyer', labelEn: 'Diane Uwase (Buyer · Chair · GLPA)', labelFr: 'Diane Uwase (Acheteuse · Présidente · GLPA)' },
  { id: 'buyer-evaluator', labelEn: 'Hassan Ndayishimiye (Evaluator · GLPA)', labelFr: 'Hassan Ndayishimiye (Évaluateur · GLPA)' },
  { id: 'buyer-approver', labelEn: 'Solange Iradukunda (Approver · GLPA)', labelFr: 'Solange Iradukunda (Approbatrice · GLPA)' },
  { id: 'bidder', labelEn: 'Eric Mugisha (Bidder · Kigali Advisory)', labelFr: 'Eric Mugisha (Soumissionnaire · Kigali Advisory)' },
];

/** Second-firm seed, claimed candidates and invited staff share the `member-` id space. */
const demoRole = (id: string): [string, string] =>
  id === 'member-801' ? ['Bidder · Nyanza', 'Soumissionnaire · Nyanza'] : id.startsWith('member-9') ? ['Claimed passport', 'Passeport revendiqué'] : ['Invited member', 'Membre invité'];

const DEMO_CLAIM_TOKENS: { token: string; labelEn: string; labelFr: string }[] = [
  {
    token: 'invite-jeanne-single-use-2026',
    labelEn: 'Jeanne (valid)',
    labelFr: 'Jeanne (valide)',
  },
  {
    token: 'invite-kevin-expired-2025',
    labelEn: 'Kevin (expired)',
    labelFr: 'Kevin (expiré)',
  },
  {
    token: 'invite-grace-declined-2026',
    labelEn: 'Grace (declined)',
    labelFr: 'Grace (refusé)',
  },
  {
    token: 'invite-riftvalley-isolated-2026',
    labelEn: 'Isolated partner',
    labelFr: 'Partenaire isolé',
  },
];

export const DemoControlsBar: React.FC<DemoControlsBarProps> = ({
  activePersona,
  registrantName,
  joinedMembers = [],
  language,
  fontPreset,
  isOnline,
  samuelCedarAuthority,
  extra,
  onChangePersona,
  onChangeLanguage,
  onChangeFont,
  onSimulateSamuelAuthority,
  onSelectDemoClaimToken,
  onResetDemo,
  onResetCache,
  t,
}) => {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [showTokens, setShowTokens] = useState(false);

  const seededOptions = registrantName
    ? PERSONA_OPTIONS.map((p) =>
        p.id === 'jeanne'
          ? {
              ...p,
              labelEn: `${registrantName} (New registrant)`,
              labelFr: `${registrantName} (Nouvelle inscription)`,
            }
          : p
      )
    : PERSONA_OPTIONS;
  const personaOptions = [...seededOptions, ...joinedMembers.map((m) => ({ id: m.id, labelEn: `${m.name} (${demoRole(m.id)[0]})`, labelFr: `${m.name} (${demoRole(m.id)[1]})` }))];
  const activeOption = personaOptions.find((p) => p.id === activePersona) ?? personaOptions[0];

  return (
    <div
      className="border-b border-[#D9E0E3] bg-[#F1F4F6] text-xs text-[#101820]"
      role="region"
      aria-label={t('app.demoIndicator')}
    >
      {/* Mobile compact summary row (collapsible so it never obstructs journeys) */}
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium text-[#101820]">
            Demo: {language === 'fr' ? activeOption.labelFr : activeOption.labelEn}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-[#52616B]">
            {isOnline ? (
              <Wifi className="h-3 w-3 text-[#35642B]" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3 w-3 text-[#8A4B00]" aria-hidden="true" />
            )}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangeLanguage(language === 'en' ? 'fr' : 'en')}
            className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-2.5 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8]"
            aria-label="Switch language"
          >
            {language.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={() => setMobileExpanded((prev) => !prev)}
            aria-expanded={mobileExpanded}
            className="inline-flex min-h-[36px] items-center gap-1 rounded border border-[#D9E0E3] bg-white px-2.5 text-xs font-medium text-[#176480]"
          >
            <span>{mobileExpanded ? t('app.demoCollapse') : t('app.demoExpand')}</span>
            {mobileExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Expanded mobile controls OR persistent desktop bar */}
      <div
        className={`${
          mobileExpanded ? 'flex' : 'hidden'
        } flex-col gap-2 border-t border-[#D9E0E3] px-3 py-2 md:flex md:flex-row md:flex-wrap md:items-center md:justify-between md:border-t-0 md:px-6 md:py-1.5`}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="font-medium text-[#52616B]">{t('app.demoIndicator')}</span>
          <span className="hidden text-[#D9E0E3] md:inline" aria-hidden="true">
            |
          </span>
          <label className="flex items-center gap-1.5">
            <span className="text-[#52616B]">{t('app.personaLabel')}:</span>
            <select
              value={activePersona}
              onChange={(e) => onChangePersona(e.target.value as PersonaId)}
              className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-2 py-1 text-xs font-medium text-[#101820]"
            >
              {personaOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {language === 'fr' ? p.labelFr : p.labelEn}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5">
            <span className="text-[#52616B]">{t('app.fontLabel')}:</span>
            <select
              value={fontPreset}
              onChange={(e) => onChangeFont(e.target.value as FontPreset)}
              className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-2 py-1 text-xs font-medium text-[#101820]"
            >
              <option value="instrument-ibm">Instrument Sans + IBM Plex Sans</option>
              <option value="geist">Geist</option>
              <option value="bricolage-inter">Bricolage Grotesque + Inter</option>
            </select>
          </label>

          <label className="flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 text-[#8A4B00]" aria-hidden="true" />
            <span className="text-[#52616B]">Sim Cedar Rep:</span>
            <select
              value={samuelCedarAuthority}
              onChange={(e) =>
                onSimulateSamuelAuthority(e.target.value as RepAuthorityStatus)
              }
              aria-label="Simulate Samuel Cedar Bridge authority"
              className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-2 py-1 text-xs font-medium text-[#101820]"
            >
              <option value="active">{t('org.repStatus.active')}</option>
              <option value="suspended">{t('org.repStatus.suspended')}</option>
              <option value="revoked">{t('org.repStatus.revoked')}</option>
            </select>
          </label>

          {extra}

          <button
            type="button"
            onClick={() => setShowTokens((prev) => !prev)}
            aria-expanded={showTokens}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium ${
              showTokens
                ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5 text-[#176480]" aria-hidden="true" />
            <span>{t('demo.tokensLabel')}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden items-center gap-1 text-[11px] text-[#52616B] lg:inline-flex">
            {isOnline ? (
              <>
                <Wifi className="h-3.5 w-3.5 text-[#35642B]" aria-hidden="true" />
                <span>{t('app.onlineLabel')}</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5 text-[#8A4B00]" aria-hidden="true" />
                <span>{t('app.offlineLabel')}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{PROTOTYPE_VERSION}</span>
          </span>

          <div className="hidden items-center rounded border border-[#D9E0E3] bg-white p-0.5 md:inline-flex">
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`rounded px-2 py-1 text-xs font-medium transition-colors ${
                language === 'en'
                  ? 'bg-[#176480] text-white'
                  : 'text-[#52616B] hover:text-[#101820]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('fr')}
              className={`rounded px-2 py-1 text-xs font-medium transition-colors ${
                language === 'fr'
                  ? 'bg-[#176480] text-white'
                  : 'text-[#52616B] hover:text-[#101820]'
              }`}
            >
              FR
            </button>
          </div>

          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-[#D9E0E3] bg-white px-2.5 py-1 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#52616B]" aria-hidden="true" />
            <span>{t('app.resetDemo')}</span>
          </button>

          <button
            type="button"
            onClick={onResetCache}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-[#D9E0E3] bg-white px-2.5 py-1 text-xs font-medium text-[#176480] hover:bg-[#F8F8F8]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('app.resetCache')}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Fictional Claim Tokens Drawer inside Demo Controls ONLY */}
      {showTokens && (
        <div className="border-t border-[#D9E0E3] bg-[#E8EEF2] px-3 py-2 md:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-[#52616B]">{t('claim.sampleTokensLabel')}:</span>
            {DEMO_CLAIM_TOKENS.map((item) => (
              <button
                key={item.token}
                type="button"
                onClick={() => {
                  onSelectDemoClaimToken(item.token);
                  setShowTokens(false);
                }}
                className="min-h-[32px] rounded border border-[#D9E0E3] bg-white px-2.5 py-1 text-[11px] font-medium text-[#101820] hover:border-[#176480]"
              >
                <span className="tabular-nums text-[#176480]">{item.token}</span> ·{' '}
                <span>{language === 'fr' ? item.labelFr : item.labelEn}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
