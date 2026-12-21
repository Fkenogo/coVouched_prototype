import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  ORG_OPTIONAL_TYPES,
  Country,
  EngagementType,
  Organisation,
  VisibilityLevel,
  WorkRecordInput,
  suggestMatchingOrganisations,
  validateWorkRecordInput,
} from '../domain';

interface WorkRecordFormModalProps {
  title: string;
  initialValue?: Partial<WorkRecordInput>;
  isEditing?: boolean;
  organisations: Organisation[];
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

export const WorkRecordFormModal: React.FC<WorkRecordFormModalProps> = ({
  title,
  initialValue,
  isEditing,
  organisations,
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
  const [skillsText, setSkillsText] = useState((initialValue?.skills ?? []).join(', '));
  const [visibility, setVisibility] = useState<VisibilityLevel>(
    initialValue?.visibility ?? 'private'
  );
  const [materialChangeNote, setMaterialChangeNote] = useState('');
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const orgMatches = suggestMatchingOrganisations(organisations, organisationName);

  const orgOptional = ORG_OPTIONAL_TYPES.includes(engagementType);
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
      skills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      visibility,
      materialChangeNote,
    };

    const validationError = validateWorkRecordInput(input);
    if (validationError) {
      setErrorKey(validationError);
      return;
    }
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
          {errorKey && (
            <div
              role="alert"
              className="rounded border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-2 text-sm text-[#B42318]"
            >
              {t(errorKey)}
            </div>
          )}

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
          </div>

          <label className="block text-sm">
            <span className="font-medium text-[#101820]">{t('form.roleTitle')}</span>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm text-[#101820]"
            />
          </label>

          <div className="space-y-1.5">
            <label className="block text-sm">
              <span className="font-medium text-[#101820]">
                {t('form.organisation')}
                {orgOptional && (
                  <span className="ml-1 font-normal text-[#52616B]">({t('form.optional')})</span>
                )}
              </span>
              <input
                type="text"
                value={organisationName}
                onChange={(e) => {
                  setOrganisationName(e.target.value);
                  setOrganisationId(undefined);
                }}
                className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm text-[#101820]"
              />
              {orgOptional && (
                <span className="mt-1 block text-xs text-[#52616B]">{t('form.orgOptionalHint')}</span>
              )}
            </label>
            {orgMatches.length > 0 && (
              <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2">
                <p className="text-[11px] font-medium text-[#52616B]">
                  {t('form.orgSuggestions')}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {orgMatches.map((org) => (
                    <button
                      key={org.id}
                      type="button"
                      onClick={() => {
                        setOrganisationId(org.id);
                        setOrganisationName(org.name);
                        setCountry(org.country);
                      }}
                      className={`min-h-[34px] rounded border px-2.5 py-1 text-xs font-medium ${
                        organisationId === org.id
                          ? 'border-[#176480] bg-[#176480] text-white'
                          : 'border-[#D9E0E3] bg-white text-[#101820] hover:border-[#176480]'
                      }`}
                    >
                      {org.name} ({t(`org.claimStatus.${org.claimStatus}`)})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-medium text-[#101820]">{t('form.startDate')}</span>
              <input
                type="text"
                placeholder="2024-03"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm tabular-nums text-[#101820]"
              />
            </label>

            <label className="block text-sm">
              <span className="font-medium text-[#101820]">{t('form.endDate')}</span>
              <input
                type="text"
                placeholder="2025-11"
                disabled={isOngoing}
                value={isOngoing ? '' : endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm tabular-nums text-[#101820] disabled:bg-[#F1F4F6]"
              />
            </label>
          </div>

          <label className="inline-flex min-h-[44px] items-center gap-2 text-sm text-[#101820]">
            <input
              type="checkbox"
              checked={isOngoing}
              onChange={(e) => setIsOngoing(e.target.checked)}
              className="h-4 w-4 accent-[#176480]"
            />
            <span>{t('form.ongoing')}</span>
          </label>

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
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm text-[#101820]"
            />
          </label>

          <label className="block text-sm">
            <span className="font-medium text-[#101820]">{t('form.skills')}</span>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm text-[#101820]"
            />
          </label>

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
