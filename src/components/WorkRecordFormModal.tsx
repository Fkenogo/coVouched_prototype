import React, { useState } from 'react';
import { X } from 'lucide-react';
import { OrganisationPicker } from './OrganisationPicker';
import { SkillCombobox } from './SkillCombobox';
import { ContributionFields, ContributionValue } from './Contribution';
import { MonthYearPicker, EndDateField } from './DatePickers';
import {
  ORG_OPTIONAL_TYPES,
  Country,
  EngagementType,
  Language,
  Organisation,
  SkillSuggestion,
  VisibilityLevel,
  WorkRecordInput,
  uniqueSkills,
  validateWorkRecordInput,
} from '../domain';

interface WorkRecordFormModalProps {
  title: string;
  initialValue?: Partial<WorkRecordInput>;
  isEditing?: boolean;
  organisations: Organisation[];
  lang?: Language;
  /** Passport creation decides visibility at the final step, so the field is hidden there. */
  hideVisibility?: boolean;
  /** Suggestions from the owner's own information. Never pass another person's private data. */
  skillSuggestions?: SkillSuggestion[];
  /** Returns true when the input repeats an existing record. Shown beside the title field. */
  checkDuplicate?: (input: WorkRecordInput) => boolean;
  onSubmit: (input: WorkRecordInput) => void;
  onClose: () => void;
  t: (k: string) => string;
}

const ENGAGEMENT_TYPES: EngagementType[] = [
  'employment',
  'contract',
  'consultancy',
  'freelance',
  'project',
  'internship',
  'volunteer',
  'learning',
];

const COUNTRIES: Country[] = ['Uganda', 'Kenya', 'Rwanda', 'Burundi'];

/** Which field each validation message belongs beside. */
const ERROR_FIELD: Record<string, string> = {
  'validation.roleRequired': 'roleTitle',
  'validation.duplicateRecord': 'roleTitle',
  'validation.orgRequired': 'organisation',
  'validation.startDateRequired': 'startDate',
  'validation.dateOrderInvalid': 'endDate',
  'validation.endDateRequired': 'endDate',
  'validation.descriptionRequired': 'description',
};

export const WorkRecordFormModal: React.FC<WorkRecordFormModalProps> = ({
  title,
  initialValue,
  isEditing,
  organisations,
  lang = 'en',
  hideVisibility,
  checkDuplicate,
  skillSuggestions,
  onSubmit,
  onClose,
  t,
}) => {
  const [engagementType, setEngagementType] = useState<EngagementType>(
    initialValue?.engagementType ?? 'employment'
  );
  const [organisationId, setOrganisationId] = useState<string | undefined>(
    initialValue?.organisationId
  );
  const [organisationName, setOrganisationName] = useState(
    initialValue?.organisationName ?? ''
  );
  const [roleTitle, setRoleTitle] = useState(initialValue?.roleTitle ?? '');
  const [startDate, setStartDate] = useState(initialValue?.startDate ?? '');
  const [endDate, setEndDate] = useState(initialValue?.endDate ?? '');
  const [isOngoing, setIsOngoing] = useState(initialValue?.isOngoing ?? false);
  const [location, setLocation] = useState(initialValue?.location ?? '');
  const [country, setCountry] = useState<Country>(initialValue?.country ?? 'Burundi');
  const [sector, setSector] = useState(initialValue?.sector ?? '');
  const [description, setDescription] = useState(initialValue?.description ?? '');
  const [skills, setSkills] = useState<string[]>(initialValue?.skills ?? []);
  const [visibility, setVisibility] = useState<VisibilityLevel>(
    initialValue?.visibility ?? 'private'
  );
  const [contribution, setContribution] = useState<ContributionValue>({
    contributionRole: initialValue?.contributionRole,
    additionalContributionRoles: initialValue?.additionalContributionRoles,
    contributionDescription: initialValue?.contributionDescription,
  });
  const [materialChangeNote, setMaterialChangeNote] = useState('');
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const orgOptional = ORG_OPTIONAL_TYPES.includes(engagementType);
  const errField = errorKey ? ERROR_FIELD[errorKey] : undefined;
  const fieldErr = (name: string) =>
    errField === name && errorKey ? (
      <p role="alert" className="mt-1 text-xs font-medium text-[#B42318]">
        {t(errorKey)}
      </p>
    ) : null;
  const errCls = (name: string) => (errField === name ? 'border-[#B42318] bg-[#FEF2F2]' : 'border-[#D9E0E3] bg-white');
  const independentLabel = t('form.independentOrg');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const input: WorkRecordInput = {
      engagementType,
      organisationId,
      organisationName:
        organisationName.trim() === '' && orgOptional ? independentLabel : organisationName,
      roleTitle,
      startDate,
      endDate: isOngoing ? undefined : endDate,
      isOngoing,
      location,
      country,
      sector,
      description,
      skills,
      visibility,
      materialChangeNote,
      // Always present, so clearing a role is saved as a removal.
      contributionRole: contribution.contributionRole,
      additionalContributionRoles: contribution.additionalContributionRoles,
      contributionDescription: contribution.contributionDescription,
    };

    const validationError =
      validateWorkRecordInput(input) ??
      (checkDuplicate && checkDuplicate(input) ? 'validation.duplicateRecord' : null);
    if (validationError) {
      setErrorKey(validationError);
      // Move focus to the field the message belongs to.
      setTimeout(() => {
        const target = document.querySelector<HTMLElement>(`[data-field="${ERROR_FIELD[validationError]}"]`);
        target?.focus();
      }, 0);
      return;
    }
    setErrorKey(null);
    onSubmit(input);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#101820]/45 md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-[#D9E0E3] bg-white p-4 md:rounded-xl md:p-6">
        <div className="flex items-center justify-between border-b border-[#D9E0E3] pb-3">
          <h2 id="record-modal-title" className="text-lg font-semibold text-[#101820]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded text-[#52616B] hover:bg-[#F1F4F6] hover:text-[#101820]"
            aria-label={t('app.close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-medium text-[#101820]">{t('form.engagementType')}</span>
              <select
                value={engagementType}
                onChange={(e) => setEngagementType(e.target.value as EngagementType)}
                className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm text-[#101820]"
              >
                {ENGAGEMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(`engagement.${type}`)}
                  </option>
                ))}
              </select>
            </label>

            {!hideVisibility && (
            <label className="block text-sm">
              <span className="font-medium text-[#101820]">{t('form.visibility')}</span>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as VisibilityLevel)}
                className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm text-[#101820]"
              >
                <option value="private">{t('term.private')}</option>
                <option value="public">{t('term.public')}</option>
              </select>
              <span className="mt-1 block text-xs text-[#52616B]">{t('form.visibilityHint')}</span>
            </label>
            )}
          </div>

          <label className="block text-sm">
            <span className="font-medium text-[#101820]">{t('form.roleTitle')}</span>
            <input
              type="text"
              value={roleTitle}
              data-field="roleTitle"
              aria-invalid={errField === 'roleTitle'}
              onChange={(e) => setRoleTitle(e.target.value)}
              className={`mt-1 min-h-[44px] w-full rounded border ${errCls('roleTitle')} px-3 py-2 text-sm text-[#101820]`}
            />
            {fieldErr('roleTitle')}
          </label>

          <OrganisationPicker
            lang={lang}
            organisations={organisations}
            label={`${t('form.organisation')}${orgOptional ? ` (${t('form.optional')})` : ''}`}
            value={organisationName}
            selectedId={organisationId}
            optionalHint={orgOptional ? t('form.orgOptionalHint') : undefined}
            onChange={(name, id, ctry) => {
              setOrganisationName(name);
              setOrganisationId(id);
              if (ctry) setCountry(ctry);
            }}
          />
          <div data-field="organisation" tabIndex={-1}>
            {fieldErr('organisation')}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div data-field="startDate" tabIndex={-1}>
              <MonthYearPicker
                id="wr-startDate"
                lang={lang}
                label={t('form.startDate')}
                value={startDate}
                maxYear={new Date().getFullYear()}
                error={errField === 'startDate'}
                onChange={setStartDate}
              />
              {fieldErr('startDate')}
            </div>
            <div data-field="endDate" tabIndex={-1}>
              <EndDateField
                id="wr-endDate"
                lang={lang}
                label={t('form.endDate')}
                endDate={endDate}
                isOngoing={isOngoing}
                maxYear={new Date().getFullYear()}
                error={errField === 'endDate'}
                onChange={(next) => {
                  setIsOngoing(next.isOngoing);
                  setEndDate(next.endDate ?? '');
                }}
              />
              {fieldErr('endDate')}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-medium text-[#101820]">{t('form.country')}</span>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value as Country)}
                className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm text-[#101820]"
              >
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm">
              <span className="font-medium text-[#101820]">{t('form.location')}</span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm text-[#101820]"
              />
            </label>
          </div>

          <label className="block text-sm">
            <span className="font-medium text-[#101820]">{t('form.description')}</span>
            <textarea
              rows={3}
              value={description}
              data-field="description"
              aria-invalid={errField === 'description'}
              onChange={(e) => setDescription(e.target.value)}
              className={`mt-1 w-full rounded border ${errCls('description')} px-3 py-2 text-sm text-[#101820]`}
            />
            {fieldErr('description')}
          </label>

          <ContributionFields lang={lang} title={roleTitle} description={description} value={contribution} onChange={setContribution} />

          <SkillCombobox
            id="wr-skills"
            lang={lang}
            label={t('form.skills')}
            selected={skills}
            onAdd={(sk) => setSkills((list) => uniqueSkills([...list, sk]))}
            onRemove={(sk) => setSkills((list) => list.filter((x) => x !== sk))}
            suggestions={skillSuggestions}
          />

          {isEditing && (
            <label className="block text-sm">
              <span className="font-medium text-[#8A4B00]">{t('form.materialNote')}</span>
              <input
                type="text"
                value={materialChangeNote}
                onChange={(e) => setMaterialChangeNote(e.target.value)}
                placeholder="e.g. Updated role title or dates"
                className="mt-1 min-h-[44px] w-full rounded border border-[#F2D3A8] bg-[#FDF4E7] px-3 py-2 text-sm text-[#101820]"
              />
            </label>
          )}

          <div className="flex flex-wrap justify-end gap-2 border-t border-[#D9E0E3] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded border border-[#D9E0E3] bg-white px-4 py-2 text-sm font-medium text-[#101820] hover:bg-[#F8F8F8]"
            >
              {t('form.cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded bg-[#176480] px-4 py-2 text-sm font-medium text-white hover:bg-[#125066]"
            >
              {t('form.saveRecord')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
