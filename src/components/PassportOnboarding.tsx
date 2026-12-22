import React, { useState } from 'react';
import { presentLabel } from '../i18n/passportRefine';
import { CheckCircle2, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import {
  Language,
  Person,
  VerificationInvitation,
  VisibilityLevel,
  WorkRecord,
  WorkRecordVersion,
} from '../domain';
import { formatMonthYear } from '../i18n/dictionary';

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);

/* ------------------------------------------------------------ Trust explainer */

export const TrustExplainer: React.FC<{ lang: Language; defaultOpen?: boolean }> = ({
  lang,
  defaultOpen,
}) => (
  <details
    open={defaultOpen}
    className="rounded-lg border border-[#D9E0E3] bg-white px-4 py-1 text-sm"
  >
    <summary className="flex min-h-[44px] cursor-pointer items-center gap-2 font-semibold text-[#101820]">
      <ShieldCheck className="h-4 w-4 text-[#176480]" aria-hidden="true" />
      {L(lang, 'How confirmation works (optional)', 'Comment fonctionne la confirmation (facultatif)')}
    </summary>
    <div className="space-y-2 pb-3 text-[#101820]">
      <p>
        {L(
          lang,
          'Every record starts as self-declared. That is fine: you can activate your passport without any confirmation and ask for it later.',
          'Chaque élément commence comme déclaré. C’est normal : vous pouvez activer votre passeport sans confirmation et en demander plus tard.'
        )}
      </p>
      <ul className="list-disc space-y-1 pl-5 text-[#52616B]">
        <li>
          {L(
            lang,
            'You can invite a colleague, supervisor, client or institution to confirm one specific record. They confirm only what they personally know, and can decline or ask for clarification.',
            'Vous pouvez inviter un collègue, un responsable, un client ou une institution à confirmer un élément précis. Cette personne ne confirme que ce qu’elle connaît personnellement, et peut refuser ou demander des précisions.'
          )}
        </li>
        <li>
          {L(
            lang,
            'A professional connection alone does not verify any work.',
            'Une relation professionnelle seule ne vérifie aucun travail.'
          )}
        </li>
        <li>
          {L(
            lang,
            'Verification (a record is confirmed), skill endorsement and recommendation are three different things and are shown separately.',
            'Vérification (un élément est confirmé), appui à une compétence et recommandation sont trois choses distinctes, affichées séparément.'
          )}
        </li>
        <li>
          {L(
            lang,
            'Confirmation requests become available once your passport is active.',
            'Les demandes de confirmation sont disponibles dès que votre passeport est actif.'
          )}
        </li>
      </ul>
    </div>
  </details>
);

/* ---------------------------------------------------- Invitation status chips */

const STATUS_LABEL: Record<string, [string, string, string]> = {
  pending: ['Confirmation requested · pending', 'Confirmation demandée · en attente', 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]'],
  confirmed: ['Confirmed', 'Confirmé', 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'],
  declined: ['Declined by the person asked', 'Refusé par la personne sollicitée', 'border-[#D9E0E3] bg-[#F1F4F6] text-[#52616B]'],
  clarification_requested: ['Clarification requested', 'Précisions demandées', 'border-[#BCD8E5] bg-[#EEF6FA] text-[#125066]'],
  expired: ['Request expired', 'Demande expirée', 'border-[#D9E0E3] bg-[#F1F4F6] text-[#52616B]'],
  cancelled: ['Request cancelled', 'Demande annulée', 'border-[#D9E0E3] bg-[#F1F4F6] text-[#52616B]'],
};

export const InvitationStatusList: React.FC<{
  lang: Language;
  invitations: VerificationInvitation[];
}> = ({ lang, invitations }) =>
  invitations.length === 0 ? null : (
    <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={L(lang, 'Confirmation requests', 'Demandes de confirmation')}>
      {invitations.map((inv) => {
        const meta = STATUS_LABEL[inv.status] ?? STATUS_LABEL.pending;
        return (
          <li
            key={inv.id}
            className={`rounded border px-2 py-0.5 text-xs font-medium ${meta[2]}`}
          >
            {lang === 'fr' ? meta[1] : meta[0]} · {inv.intendedVerifierName}
          </li>
        );
      })}
    </ul>
  );

/* ------------------------------------------------------- Build-your-passport */

export const BuildPassportCard: React.FC<{
  lang: Language;
  recordCount: number;
  onAdd: () => void;
  onImport: () => void;
  onPreview: () => void;
  onClaim: () => void;
}> = ({ lang, recordCount, onAdd, onImport, onPreview, onClaim }) => (
  <div className="mt-4 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-4">
    <h2 className="text-sm font-semibold text-[#101820]">
      {L(lang, 'Your passport is a private draft', 'Votre passeport est un brouillon privé')}
    </h2>
    <p className="mt-1 text-xs text-[#52616B]">
      {L(
        lang,
        'Nothing is public yet. Add your work, projects and qualifications, including freelance, consultancy, internship and volunteer experience. A formal employer is not required for every record.',
        'Rien n’est public pour l’instant. Ajoutez votre travail, vos projets et vos qualifications, y compris freelance, conseil, stages et bénévolat. Un employeur formel n’est pas exigé pour chaque élément.'
      )}
    </p>
    <ol className="mt-3 space-y-1.5 text-xs text-[#101820]">
      <li className="flex items-center gap-2">
        <span className={recordCount > 0 ? 'text-[#35642B]' : 'text-[#52616B]'}>{recordCount > 0 ? '✓' : '1'}</span>
        {L(lang, `Add records (${recordCount} so far)`, `Ajouter des éléments (${recordCount} pour l’instant)`)}
      </li>
      <li className="flex items-center gap-2">
        <span className="text-[#52616B]">2</span>
        {L(lang, 'Preview, then choose what is public and what stays private', 'Prévisualiser, puis choisir ce qui est public et ce qui reste privé')}
      </li>
      <li className="flex items-center gap-2">
        <span className="text-[#52616B]">3</span>
        {L(lang, 'Optional: ask people to confirm specific records, later', 'Facultatif : demander à des personnes de confirmer des éléments précis, plus tard')}
      </li>
    </ol>
    <div className="mt-3 flex flex-wrap gap-2">
      <button
        type="button"
        onClick={onAdd}
        className="min-h-[44px] rounded bg-[#176480] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#125066]"
      >
        {L(lang, 'Add a record', 'Ajouter un élément')}
      </button>
      <button
        type="button"
        onClick={onImport}
        className="min-h-[44px] rounded border border-[#D9E0E3] bg-white px-3.5 py-1.5 text-xs font-medium text-[#101820]"
      >
        {L(lang, 'Import a CV', 'Importer un CV')}
      </button>
      {recordCount === 0 && (
        <button
          type="button"
          onClick={onClaim}
          className="min-h-[44px] rounded border border-[#D9E0E3] bg-white px-3.5 py-1.5 text-xs font-medium text-[#176480]"
        >
          {L(lang, 'Claim a partner invitation', 'Réclamer une invitation de partenaire')}
        </button>
      )}
      <button
        type="button"
        onClick={onPreview}
        disabled={recordCount === 0}
        className="min-h-[44px] rounded bg-[#487838] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#35642B] disabled:cursor-not-allowed disabled:bg-[#9DB4A0]"
      >
        {L(lang, 'Preview & activate passport', 'Prévisualiser et activer')}
      </button>
    </div>
  </div>
);

/* ----------------------------------------------------- Activation preview modal */

export interface PreviewRecord {
  record: WorkRecord;
  version: WorkRecordVersion;
}

export const ActivationPreviewModal: React.FC<{
  lang: Language;
  person: Person;
  records: PreviewRecord[];
  engagementLabel: (type: string) => string;
  onToggleRecord: (recordId: string, visibility: VisibilityLevel) => void;
  onConfirm: (visibility: VisibilityLevel) => void;
  onClose: () => void;
}> = ({ lang, person, records, engagementLabel, onToggleRecord, onConfirm, onClose }) => {
  const [choice, setChoice] = useState<VisibilityLevel | null>(null);
  const publicCount = records.filter((r) => r.record.visibility === 'public').length;
  const privateCount = records.length - publicCount;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#101820]/45 md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activation-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-t-2xl border border-[#D9E0E3] bg-white p-5 md:rounded-xl">
        <div>
          <h2 id="activation-title" className="text-lg font-semibold text-[#101820]">
            {L(lang, 'Preview before you activate', 'Prévisualisation avant activation')}
          </h2>
          <p className="mt-1 text-sm text-[#52616B]">
            {L(
              lang,
              'Choose, record by record, what could be seen publicly. Then choose how your passport is activated. Nothing is made public until you confirm.',
              'Choisissez, élément par élément, ce qui pourrait être vu publiquement. Puis choisissez comment activer votre passeport. Rien n’est rendu public avant votre confirmation.'
            )}
          </p>
        </div>

        <div className="rounded-lg border border-[#D9E0E3] bg-[#F8F8F8] p-3">
          <p className="text-sm font-semibold text-[#101820]">{person.fullName}</p>
          <p className="text-xs text-[#52616B]">{lang === 'fr' ? person.headlineFr : person.headlineEn}</p>
          <ul className="mt-3 space-y-2">
            {records.map(({ record, version }) => {
              const isPublic = record.visibility === 'public';
              return (
                <li
                  key={record.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] bg-white px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#101820]">{version.roleTitle}</p>
                    <p className="text-xs text-[#52616B]">
                      {engagementLabel(version.engagementType)} · {version.organisationName} ·{' '}
                      {formatMonthYear(version.startDate, lang)} –{' '}
                      {version.isOngoing ? presentLabel(lang) : formatMonthYear(version.endDate, lang)}
                    </p>
                    <p className="text-xs text-[#52616B]">{L(lang, 'Self-declared', 'Déclaré par la personne')}</p>
                  </div>
                  <button
                    type="button"
                    aria-pressed={isPublic}
                    onClick={() => onToggleRecord(record.id, isPublic ? 'private' : 'public')}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold ${
                      isPublic
                        ? 'border-[#176480] bg-[#EEF6FA] text-[#125066]'
                        : 'border-[#D9E0E3] bg-white text-[#52616B]'
                    }`}
                  >
                    {isPublic ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
                    {isPublic ? L(lang, 'Public', 'Public') : L(lang, 'Private', 'Privé')}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs font-medium text-[#101820]" aria-live="polite">
            {L(
              lang,
              `${publicCount} public · ${privateCount} private`,
              `${publicCount} public · ${privateCount} privé`
            )}
          </p>
        </div>

        <div className="flex gap-2 rounded border border-[#D9E0E3] bg-white p-3 text-xs text-[#52616B]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#52616B]" aria-hidden="true" />
          <p>
            {L(
              lang,
              'Always private: your email and phone, private records, private credentials and verification correspondence. People can ask for access to private records and you decide.',
              'Toujours privé : votre e-mail et téléphone, vos éléments privés, vos titres privés et la correspondance de vérification. Les personnes peuvent demander l’accès et vous décidez.'
            )}
          </p>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-[#101820]">
            {L(lang, 'How should your passport be activated?', 'Comment activer votre passeport ?')}
          </legend>
          {(
            [
              [
                'public',
                L(lang, 'Activate as Public', 'Activer en Public'),
                L(
                  lang,
                  'Your passport can appear in public search. Only the records marked Public above are visible.',
                  'Votre passeport peut apparaître dans la recherche publique. Seuls les éléments marqués Public ci-dessus sont visibles.'
                ),
              ],
              [
                'private',
                L(lang, 'Activate as Private', 'Activer en Privé'),
                L(
                  lang,
                  'Your passport is not in public search. You can share selected records later with a link you control.',
                  'Votre passeport n’apparaît pas dans la recherche publique. Vous pourrez partager des éléments choisis plus tard avec un lien que vous contrôlez.'
                ),
              ],
            ] as [VisibilityLevel, string, string][]
          ).map(([value, label, help]) => (
            <label
              key={value}
              className={`flex min-h-[56px] cursor-pointer items-start gap-3 rounded-lg border p-3 ${
                choice === value ? 'border-[#176480] bg-[#EEF6FA]' : 'border-[#D9E0E3] bg-white'
              }`}
            >
              <input
                type="radio"
                name="passport-visibility"
                checked={choice === value}
                onChange={() => setChoice(value)}
                className="mt-1 h-4 w-4 accent-[#176480]"
              />
              <span>
                <span className="block text-sm font-semibold text-[#101820]">{label}</span>
                <span className="block text-xs text-[#52616B]">{help}</span>
              </span>
            </label>
          ))}
          {choice === 'public' && publicCount === 0 && (
            <p role="status" className="text-xs font-medium text-[#8A4B00]">
              {L(
                lang,
                'No record is marked Public, so your public passport would show no work history yet.',
                'Aucun élément n’est marqué Public : votre passeport public n’afficherait encore aucun parcours.'
              )}
            </p>
          )}
        </fieldset>

        <p className="text-xs text-[#52616B]">
          {L(
            lang,
            'Confirmation by others is optional and can be requested after activation. You can change visibility at any time.',
            'La confirmation par d’autres personnes est facultative et peut être demandée après l’activation. Vous pouvez modifier la visibilité à tout moment.'
          )}
        </p>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded border border-[#D9E0E3] px-4 py-2 text-sm font-medium text-[#101820]"
          >
            {L(lang, 'Back to editing', 'Retour à la modification')}
          </button>
          <button
            type="button"
            disabled={!choice}
            onClick={() => choice && onConfirm(choice)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-[#35642B] px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-[#9DB4A0]"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {L(lang, 'Activate my passport', 'Activer mon passeport')}
          </button>
        </div>
      </div>
    </div>
  );
};
