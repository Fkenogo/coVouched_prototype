import React, { useId, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { hasSkill, isEnglishOnlySkill, Language, normaliseSkill, relatedSkills, searchSkills, SkillSuggestion } from '../domain';
import { REFINE_COPY } from '../i18n/passportRefine';

/**
 * The one skill selector used everywhere: type to search, keyboard or touch to choose, custom text
 * allowed, no duplicates. `suggestions` must only contain information the viewer may see.
 */
export const SkillCombobox: React.FC<{
  id: string;
  lang: Language;
  label: string;
  selected: string[];
  onAdd: (skill: string) => void;
  onRemove?: (skill: string) => void;
  suggestions?: SkillSuggestion[];
  suggestionsTitle?: string;
  /** Extra searchable labels, e.g. the skills shown on the passport being endorsed. */
  extra?: string[];
  single?: boolean;
  error?: string;
  placeholder?: string;
}> = ({ id, lang, label, selected, onAdd, onRemove, suggestions = [], suggestionsTitle, extra = [], single, error, placeholder }) => {
  const c = REFINE_COPY[lang].skills;
  const listId = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const trimmed = query.trim().replace(/\s+/g, ' ');
  const exclude = single ? [] : selected;
  const matches = searchSkills(query, lang, exclude, 8, extra);
  const canCustom =
    !!trimmed && trimmed.length <= 60 && !hasSkill(exclude, trimmed) && !matches.some((m) => normaliseSkill(m) === normaliseSkill(trimmed));
  const options = [...matches.map((m) => ({ value: m, text: m })), ...(canCustom ? [{ value: trimmed, text: c.custom(trimmed) }] : [])];
  const chips = suggestions.filter((s) => !hasSkill(selected, s.label));
  const related = single ? [] : relatedSkills(selected, lang).filter((r) => !chips.some((s) => hasSkill([s.label], r)));
  /** French screens mark library labels that only exist in English; the saved label is unchanged. */
  const englishTag = (label: string) =>
    lang === 'fr' && isEnglishOnlySkill(label) ? (
      <span className="ml-1.5 text-xs font-normal text-[#52616B]" data-testid="english-label">(en anglais)</span>
    ) : null;

  const pick = (value: string) => {
    onAdd(value);
    setQuery('');
    setOpen(false);
    setActive(0);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((a) => (options.length ? (a + step + options.length) % options.length : 0));
    } else if (e.key === 'Enter') {
      // Never submit the surrounding form from the skill field.
      e.preventDefault();
      if (open && options[active]) pick(options[active].value);
    } else if (e.key === 'Escape' && open) {
      e.stopPropagation();
      setOpen(false);
    }
  };

  const expanded = open && options.length > 0;

  return (
    <div className="text-sm">
      <label htmlFor={id} className="font-medium text-[#101820]">
        {label}
      </label>
      {selected.length > 0 && onRemove && (
        <ul className="mt-1 flex flex-wrap gap-1.5" aria-label={c.selected}>
          {selected.map((s) => (
            <li key={s} data-testid="skill-chip" className="flex items-center rounded-full border border-[#D9E0E3] bg-[#F8F8F8] pl-3 text-sm">
              {s}
              <button type="button" aria-label={c.remove(s)} onClick={() => onRemove(s)} className="ml-0.5 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[#52616B] hover:text-[#B42318]">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <input
          id={id}
          data-testid={id}
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={expanded ? `${listId}-${active}` : undefined}
          aria-invalid={error ? true : undefined}
          autoComplete="off"
          value={query}
          placeholder={placeholder ?? c.placeholder}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKey}
          className={`mt-1 min-h-[44px] w-full rounded border ${error ? 'border-[#B42318] bg-[#FEF2F2]' : 'border-[#D9E0E3] bg-white'} px-3 py-2 text-sm text-[#101820] focus:outline-none focus:ring-2 focus:ring-[#176480]`}
        />
        <ul id={listId} role="listbox" aria-label={label} hidden={!expanded} className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-[#D9E0E3] bg-white shadow-lg">
          {expanded &&
            options.map((o, i) => (
              <li
                key={o.text}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                data-testid="skill-option"
                // Keep focus in the input so a tap selects instead of closing the list.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(o.value)}
                onMouseEnter={() => setActive(i)}
                className={`flex min-h-[44px] cursor-pointer items-center px-3 py-2 ${i === active ? 'bg-[#EEF6FA] text-[#125066]' : 'text-[#101820]'}`}
              >
                <span>
                  {o.text}
                  {o.text === o.value && englishTag(o.value)}
                </span>
              </li>
            ))}
        </ul>
        <span className="sr-only" role="status">
          {expanded ? c.results(options.length) : ''}
        </span>
      </div>
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-[#B42318]">
          {error}
        </p>
      )}
      {chips.length > 0 && (
        <div className="mt-2" data-testid={`${id}-suggestions`}>
          <p className="text-xs text-[#52616B]">{suggestionsTitle ?? c.suggested}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {chips.map((s) => (
              <button
                key={s.label}
                type="button"
                data-testid="skill-suggestion"
                title={s.source ? c.from(s.source) : undefined}
                onClick={() => pick(s.label)}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-dashed border-[#176480] px-3 text-left text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {s.label}
                  {s.source && <span className="font-normal text-[#52616B]"> · {c.from(s.source)}</span>}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {related.length > 0 && (
        <div className="mt-2" data-testid={`${id}-related`}>
          <p className="text-xs text-[#52616B]">{c.related}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {related.map((r) => (
              <button
                key={r}
                type="button"
                data-testid="skill-related"
                onClick={() => pick(r)}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-dashed border-[#D9E0E3] px-3 text-left text-xs font-medium text-[#3A4953] hover:bg-[#EEF6FA]"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {r}
                  {englishTag(r)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
