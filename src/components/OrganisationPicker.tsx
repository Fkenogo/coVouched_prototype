import React, { useId, useState } from 'react';
import { Building2, CheckCircle2, Info } from 'lucide-react';
import { Country, Language, Organisation } from '../domain';
import { directoryStanding, findOrganisationByName, searchOrganisations } from '../domain/personalWorkspace';

const COPY = {
  en: {
    suggestions: 'Matching organisations in the shared directory',
    selected: 'Using existing directory entry',
    change: 'Choose a different one',
    standing: {
      unclaimed: 'Unclaimed. Added by members, ownership not verified',
      pending: 'Claim under review',
      verified: 'Claimed and verified by its organisation',
      declined: 'Claim declined. Treated as unclaimed',
    },
    noMatch: (n: string) =>
      `No match for “${n}”. It will be added to the shared directory as an unclaimed organisation.`,
    noMatchNote:
      'Adding an organisation gives you no authority over it and does not verify this record. Only the organisation can claim its entry, from its own workspace.',
    reuse: (n: string) => `This matches “${n}” already in the directory. It will be reused, not duplicated.`,
    empty: 'The shared directory has no organisations yet. The first one you add starts it, as an unclaimed entry.',
    hint: 'Start typing to search the directory.',
  },
  fr: {
    suggestions: 'Organisations correspondantes dans l’annuaire partagé',
    selected: 'Entrée d’annuaire existante utilisée',
    change: 'En choisir une autre',
    standing: {
      unclaimed: 'Non revendiquée. Ajoutée par des membres, propriété non vérifiée',
      pending: 'Revendication en cours d’examen',
      verified: 'Revendiquée et vérifiée par son organisation',
      declined: 'Revendication refusée. Traitée comme non revendiquée',
    },
    noMatch: (n: string) =>
      `Aucune correspondance pour « ${n} ». Elle sera ajoutée à l’annuaire partagé comme organisation non revendiquée.`,
    noMatchNote:
      'Ajouter une organisation ne vous donne aucune autorité sur elle et ne vérifie pas cette fiche. Seule l’organisation peut revendiquer son entrée, depuis son propre espace.',
    reuse: (n: string) => `Correspond à « ${n} », déjà dans l’annuaire. Elle sera réutilisée, pas dupliquée.`,
    empty: 'L’annuaire partagé ne contient pas encore d’organisation. La première que vous ajoutez le démarre, comme entrée non revendiquée.',
    hint: 'Commencez à saisir pour chercher dans l’annuaire.',
  },
} as const;

const BADGE: Record<string, string> = {
  unclaimed: 'border-[#D9E0E3] bg-[#F1F4F6] text-[#52616B]',
  pending: 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]',
  verified: 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]',
  declined: 'border-[#D9E0E3] bg-[#F1F4F6] text-[#52616B]',
};

export const OrganisationPicker: React.FC<{
  lang: Language;
  organisations: Organisation[];
  label: string;
  value: string;
  selectedId?: string;
  optionalHint?: string;
  onChange: (name: string, id?: string, country?: Country) => void;
  inputClassName?: string;
  compact?: boolean;
}> = ({ lang, organisations, label, value, selectedId, optionalHint, onChange, inputClassName, compact }) => {
  const c = COPY[lang];
  const uid = useId();
  const [open, setOpen] = useState(false);
  const selected = selectedId ? organisations.find((o) => o.id === selectedId) : undefined;
  const matches = selected ? [] : searchOrganisations(organisations, value);
  const exact = !selected ? findOrganisationByName(organisations, value) : undefined;
  const typed = value.trim();
  const showNew = !selected && typed.length >= 2 && matches.length === 0;
  const showEmpty = organisations.length === 0 && !typed;

  return (
    <div className="space-y-1.5">
      <label className="block text-sm" htmlFor={`${uid}-input`}>
        <span className="font-medium text-[#101820]">{label}</span>
      </label>
      {selected ? (
        <div className="rounded border border-[#BCD8E5] bg-[#EEF6FA] p-2.5 text-xs" data-testid="org-selected">
          <p className="flex items-center gap-1.5 font-medium text-[#125066]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {c.selected}
          </p>
          <p className="mt-1 text-sm font-semibold text-[#101820]">{selected.name}</p>
          <p className="text-[#52616B]">
            {selected.city && selected.city !== selected.country ? `${selected.city}, ${selected.country}` : selected.country}
          </p>
          <span className={`mt-1.5 inline-block rounded border px-2 py-0.5 text-[11px] font-medium ${BADGE[directoryStanding(selected)]}`}>
            {c.standing[directoryStanding(selected)]}
          </span>
          <div>
            <button
              type="button"
              onClick={() => onChange('', undefined)}
              className="mt-2 min-h-[32px] text-xs font-medium text-[#176480] underline"
            >
              {c.change}
            </button>
          </div>
        </div>
      ) : (
        <input
          id={`${uid}-input`}
          type="text"
          role="combobox"
          aria-expanded={open && matches.length > 0}
          aria-controls={`${uid}-list`}
          aria-autocomplete="list"
          autoComplete="off"
          value={value}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onChange={(e) => onChange(e.target.value, undefined)}
          className={
            inputClassName ??
            'mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm text-[#101820]'
          }
        />
      )}
      {optionalHint && !selected && <p className="text-xs text-[#52616B]">{optionalHint}</p>}

      {!selected && matches.length > 0 && (
        <ul
          id={`${uid}-list`}
          role="listbox"
          aria-label={c.suggestions}
          className="space-y-1 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2"
        >
          {matches.map((org) => {
            const st = directoryStanding(org);
            return (
              <li key={org.id} role="option" aria-selected={false}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onChange(org.name, org.id, org.country)}
                  className="flex w-full flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] bg-white px-2.5 py-2 text-left text-xs hover:border-[#176480]"
                >
                  <span>
                    <span className="flex items-center gap-1.5 text-sm font-medium text-[#101820]">
                      <Building2 className="h-3.5 w-3.5 text-[#176480]" aria-hidden="true" />
                      {org.name}
                    </span>
                    <span className="text-[#52616B]">
                      {org.city && org.city !== org.country ? `${org.city}, ${org.country}` : org.country}
                    </span>
                  </span>
                  <span className={`rounded border px-2 py-0.5 text-[11px] font-medium ${BADGE[st]}`}>
                    {c.standing[st]}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {!selected && exact && matches.length === 0 && (
        <p className="text-xs text-[#52616B]">{c.reuse(exact.name)}</p>
      )}

      {showNew && !exact && (
        <div role="status" className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2.5 text-xs text-[#3A4953]" data-testid="org-new">
          <p className="flex items-start gap-1.5 font-medium text-[#101820]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#176480]" aria-hidden="true" />
            {c.noMatch(typed)}
          </p>
          {!compact && <p className="mt-1 text-[#52616B]">{c.noMatchNote}</p>}
        </div>
      )}
      {showEmpty && <p className="text-xs text-[#52616B]" data-testid="org-empty">{c.empty}</p>}
      {!selected && !typed && !showEmpty && <p className="text-xs text-[#52616B]">{c.hint}</p>}
    </div>
  );
};
