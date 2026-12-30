import React from 'react';
import { Lock, PencilLine } from 'lucide-react';
import {
  CREATION_OWNER,
  CreationStep,
  DemoState,
  ItemKind,
  Language,
  PassportField,
  ensurePassportDraft,
  evidenceFor,
  getActiveVersion,
  itemVisibilityChoice,
  passportVisibilityChoice,
  photoSrc,
  qualificationTrust,
  recordTrust,
  setFieldVisibility,
  setItemVisibility,
  setPassportVisibilityChoice,
} from '../../domain';
import { CreationCopy } from '../../i18n/passportCreation';
import { formatPartialDate, REFINE_COPY } from '../../i18n/passportRefine';
import { ReviewLine, TrustChip } from '../../components/TrustChip';
import { VisibilityToggle } from '../../components/VisibilityToggle';
import { OtherSkillsCard } from './OtherSkillsCard';
import { Apply, Card, btnGhost } from './shared';

/** Labels of everything a stranger would see with the current choices. Empty when private. */
export function visibleItems(state: DemoState, lang: Language, c: CreationCopy): string[] {
  const t0 = REFINE_COPY[lang];
  const me = ensurePassportDraft(state).passportDraft!.profile;
  // The summary card is discoverable for public and private passports alike.
  const summary = [t0.publish.name, state.people[CREATION_OWNER].photoData || photoSrc(me.photoId) ? t0.publish.photo : '', c.review.headline, c.review.location].filter(Boolean);
  if (passportVisibilityChoice(state) !== 'public') return summary;
  const draft = ensurePassportDraft(state).passportDraft!;
  const r = c.review;
  const t = REFINE_COPY[lang];
  const p = draft.profile;
  const on = (f: PassportField) => draft.fields[f] === 'public';
  const shown = (k: ItemKind, id: string) => itemVisibilityChoice(state, k, id) === 'public';
  const records = state.workRecords.filter((x) => x.ownerId === CREATION_OWNER && shown('work_record', x.id));
  return [
    ...summary,
    p.summary.trim() && on('summary') ? r.summary : '',
    p.telephone.trim() && on('telephone') ? r.telephone : '',
    p.dateOfBirth && on('dob') ? (p.dobDisplay === 'age' ? t.vis.ageShown : r.dob) : '',
    ...records.map((x) => getActiveVersion(x).roleTitle),
    ...draft.qualifications.filter((q) => shown('qualification', q.id)).map((q) => q.title),
    draft.skills.length && on('skills') ? t.other.title : '',
    ...draft.languages.filter((l) => shown('language', l.id)).map((l) => l.name),
  ].filter(Boolean);
}

/**
 * Every eligible field and record with its Public/Private control beside it. Used for the final
 * review and, after publication, to change visibility again.
 */
export const VisibilityList: React.FC<{
  state: DemoState;
  lang: Language;
  c: CreationCopy;
  apply: Apply;
  goTo?: (s: CreationStep) => void;
}> = ({ state, lang, c, apply, goTo }) => {
  const r = c.review;
  const t = REFINE_COPY[lang];
  const draft = ensurePassportDraft(state).passportDraft!;
  const p = draft.profile;
  const person = state.people[CREATION_OWNER];
  const records = state.workRecords.filter((x) => x.ownerId === CREATION_OWNER);
  const photo = person.photoData || photoSrc(p.photoId);
  const dob = /^\d{4}-\d{2}-\d{2}$/.test(p.dateOfBirth) ? formatPartialDate(p.dateOfBirth, lang) : '';

  const field = (f: PassportField, subject: string) => (
    <VisibilityToggle lang={lang} subject={subject} value={draft.fields[f]} testId={`vis-${f}`}
      onChange={(v) => apply((s) => setFieldVisibility(s, f, v))} />
  );
  const item = (kind: ItemKind, id: string, subject: string, testId: string) => (
    <VisibilityToggle lang={lang} subject={subject} value={itemVisibilityChoice(state, kind, id)} testId={testId}
      onChange={(v) => apply((s) => setItemVisibility(s, kind, id, v))} />
  );
  const skillLine = (list: string[]) =>
    list.length ? <p className="mt-1 text-xs text-[#3A4953]" data-testid="record-skills">{list.join(' · ')}</p> : null;
  const head = (title: string, step: CreationStep, testId: string = step) => (
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-base font-semibold text-[#101820]">{title}</h3>
      {goTo && (
        <button type="button" onClick={() => goTo(step)} className={btnGhost} data-testid={`edit-${testId}`}>
          <PencilLine className="h-4 w-4" aria-hidden="true" />
          {r.editSection}
        </button>
      )}
    </div>
  );
  const row = (key: string, label: string, value: React.ReactNode, control: React.ReactNode, note?: string) => (
    <div key={key} data-testid={`row-${key}`} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF1F3] py-2 text-sm first:border-t-0">
      <div className="min-w-0 flex-1 basis-40">
        {label && <p className="text-xs font-medium text-[#52616B]">{label}</p>}
        <div className="break-words text-[#101820]">{value}</div>
        {note && <p className="mt-0.5 text-xs font-medium text-[#8A4B00]">{note}</p>}
      </div>
      {control}
    </div>
  );
  const locked = (
    <span className="inline-flex items-center gap-1 rounded border border-[#D9E0E3] bg-[#F1F4F6] px-2 py-1 text-xs font-medium text-[#52616B]">
      <Lock className="h-3 w-3" aria-hidden="true" />
      {t.vis.alwaysPrivate}
    </span>
  );
  const always = (f: PassportField) => (
    <span data-testid={`vis-${f}`} className="rounded border border-[#D9E0E3] bg-[#F1F4F6] px-2 py-1 text-xs font-medium text-[#52616B]">
      {lang === 'fr' ? 'Toujours dans le résumé' : 'Always in the summary'}
    </span>
  );
  const evidenceNote = (kind: 'work_record' | 'qualification', id: string) => {
    const n = evidenceFor(state, kind, id).length;
    return n ? (
      <span className="inline-flex items-center gap-1 text-xs text-[#52616B]">
        <Lock className="h-3 w-3" aria-hidden="true" />
        {t.ev.title}: {n}
      </span>
    ) : null;
  };

  return (
    <div className="space-y-4">
      <Card>
        {head(r.profileTitle, 'profile')}
        <div className="mt-2">
          {row('passport', t.publish.modeLabel, <>
              <p>{person.fullName}</p>
              <p className="text-xs text-[#52616B]">{t.publish.modeHint}</p>
            </>,
            <VisibilityToggle lang={lang} subject={t.publish.modeLabel} value={passportVisibilityChoice(state)} testId="vis-passport"
              onChange={(v) => apply((s) => setPassportVisibilityChoice(s, v))} />)}
          {photo && row('photo', t.publish.photo, <img src={photo} alt={t.photo.preview} className="h-12 w-12 rounded-full" />, always('photo'))}
          {row('headline', r.headline, p.headline || r.notProvided, always('headline'))}
          {row('location', r.location, [p.city, p.country].filter(Boolean).join(', ') || r.notProvided, always('location'))}
          {row('summary', r.summary, p.summary || r.notProvided, field('summary', r.summary))}
          {row('telephone', r.telephone, p.telephone || r.notProvided, field('telephone', r.telephone),
            draft.fields.telephone === 'public' ? t.vis.phoneWarn : undefined)}
          {row('dob', r.dob, dob ? `${dob}${p.dobDisplay === 'age' ? ` · ${t.vis.ageShown}` : ''}` : r.notProvided, field('dob', r.dob),
            draft.fields.dob === 'public' ? t.vis.dobWarn : undefined)}
          {row('email', r.email, state.registrant?.email ?? person.privateEmail, locked)}
        </div>
      </Card>

      <Card>
        {head(r.languages, 'profile', 'languages')}
        <div className="mt-2" data-testid="review-languages">
          {draft.languages.length === 0 && <p className="text-sm text-[#52616B]">{r.none}</p>}
          {draft.languages.map((l, i) =>
            row(`language-${i}`, '', `${l.name} (${c.skills.levels[l.proficiency]})`, item('language', l.id, l.name, `vis-language-${i}`)))}
        </div>
      </Card>

      <Card>
        {head(`${r.workTitle} (${records.length})`, 'experience')}
        <div className="mt-2" data-testid="review-work">
          {records.length === 0 && <p className="text-sm text-[#52616B]">{draft.skipped.includes('experience') ? r.skipped : r.none}</p>}
          {records.map((rec, i) => {
            const v = getActiveVersion(rec);
            return row(`record-${i}`, '', <>
              <p className="font-semibold">{v.roleTitle}</p>
              <p className="text-[#3A4953]">{v.organisationName || c.exp.independent}</p>
              <p className="text-xs tabular-nums text-[#52616B]">
                {formatPartialDate(v.startDate, lang)} – {v.isOngoing ? c.exp.ongoing : formatPartialDate(v.endDate ?? '', lang)}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-2"><TrustChip lang={lang} status={recordTrust(state, rec.id)} />{evidenceNote('work_record', rec.id)}</p>
              {skillLine(v.skills)}
            </>, item('work_record', rec.id, v.roleTitle, `vis-record-${i}`));
          })}
        </div>
      </Card>

      <Card>
        {head(`${r.eduTitle} (${draft.qualifications.length})`, 'education')}
        <div className="mt-2" data-testid="review-edu">
          {draft.qualifications.length === 0 && <p className="text-sm text-[#52616B]">{draft.skipped.includes('education') ? r.skipped : r.none}</p>}
          {draft.qualifications.map((q, i) => {
            const trust = qualificationTrust(state, q.id);
            return row(`qualification-${i}`, '', <>
              <p className="font-semibold">{q.title}</p>
              <p className="text-[#3A4953]">{q.institutionName} · {c.edu.kinds[q.kind]} · {c.edu.statuses[q.status]}</p>
              <p className="mt-1 flex flex-wrap items-center gap-2"><TrustChip lang={lang} status={trust.trust} />{evidenceNote('qualification', q.id)}</p>
              <ReviewLine lang={lang} review={trust.review} />
              {skillLine(q.skills ?? [])}
            </>, item('qualification', q.id, q.title, `vis-qualification-${i}`));
          })}
        </div>
      </Card>

      <OtherSkillsCard state={state} lang={lang} c={c} apply={apply} t={(k) => k} />
    </div>
  );
};
