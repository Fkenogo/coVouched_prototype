import React, { useRef, useState, useEffect } from 'react';
import { openSourceRecord, roleLabel, type DemoState, type Language, type PersonaId, type AssignmentRecord, type SourceLink } from '../domain';

interface Props {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  assignment: AssignmentRecord;
  memberKey: string;
  submissionId?: string;
  link?: SourceLink;
}

/** Names the source of a snapshot item and opens it beside, never in place of, the snapshot. */
export const SourceAction: React.FC<Props> = ({ state, lang, actor, assignment, memberKey, submissionId, link }) => {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (open) heading.current?.focus();
  }, [open]);
  if (!link?.itemKey) return null;
  const t = (en: string, fr: string) => (lang === 'fr' ? fr : en);
  // Permission is read again on every render, so an open view closes itself when access goes.
  const source = open ? openSourceRecord(state, actor, assignment.id, memberKey, link.itemKey, submissionId) : null;
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  const rows: [string, string | undefined][] = source
    ? [
        [t('Role', 'Poste'), source.fields.roleTitle],
        [t('Organisation', 'Organisation'), source.fields.organisationName],
        [t('Dates', 'Dates'), `${source.fields.startDate ?? '—'} → ${source.fields.isOngoing ? t('ongoing', 'en cours') : (source.fields.endDate ?? '—')}`],
        [t('Sector', 'Secteur'), source.fields.sector],
        [t('Description', 'Description'), source.fields.description],
        [t('Skills', 'Compétences'), source.fields.skills?.join(', ')],
        [t('Contribution roles', 'Rôles de contribution'), source.fields.contributionRoles?.map((r) => roleLabel(r, lang)).join(', ')],
        [t('Contribution', 'Contribution'), source.fields.contributionDescription],
      ]
    : [];
  return (
    <div className="my-1">
      <p className="break-all text-[#52616B]">
        {t('Source', 'Source')}: {link.recordId}
        {link.recordVersion !== undefined && ` · ${t(`version ${link.recordVersion} in this snapshot`, `version ${link.recordVersion} dans cet instantané`)}`}
        {link.status === 'superseded' && <strong className="text-[#93370D]"> · {t(`superseded: the record is now version ${link.currentVersion}`, `remplacée : l’expérience est désormais en version ${link.currentVersion}`)}</strong>}
      </p>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-3 font-medium text-[#176480] focus-visible:outline-2 focus-visible:outline-[#176480]"
        onClick={() => setOpen(!open)}
      >
        {open ? t('Close source record', 'Fermer l’expérience source') : t('View source record', 'Voir l’expérience source')}
      </button>
      {source && (
        <section data-testid="source-record" className="mt-2 rounded border border-[#176480] bg-[#F5FAFC] p-2" onKeyDown={(e) => e.key === 'Escape' && close()}>
          <h5 ref={heading} tabIndex={-1} className="font-semibold">
            {t(`Current source record, version ${source.currentVersion}`, `Expérience source actuelle, version ${source.currentVersion}`)}
          </h5>
          <p className="text-[#52616B]">
            {t(
              `As the holder shares it on ${source.asOf}. This is not the evaluation snapshot of ${source.snapshotDate} (evaluation v${source.snapshotVersion}), which is unchanged.`,
              `Telle que partagée le ${source.asOf}. Il ne s’agit pas de l’instantané d’évaluation du ${source.snapshotDate} (évaluation v${source.snapshotVersion}), qui reste inchangé.`
            )}
          </p>
          <dl className="mt-1">
            {rows.filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex flex-wrap gap-1">
                <dt className="text-[#52616B]">{k}:</dt>
                <dd className="break-words">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {open && !source && <p role="status" className="text-[#93370D]">{t('This record can no longer be opened.', 'Cette expérience ne peut plus être ouverte.')}</p>}
    </div>
  );
};
