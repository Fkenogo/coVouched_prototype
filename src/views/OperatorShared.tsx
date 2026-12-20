import type { ReactNode } from 'react';
import type { DemoState, Language, OperatorCommand, PersonaId } from '../domain';

export const panelCls = 'rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5';
export const inputCls = 'min-h-[42px] rounded border border-[#BFCBD0] bg-white px-3 py-2 text-sm text-[#101820]';
export const btnCls = 'min-h-[42px] rounded bg-[#176480] px-3 py-2 text-sm font-medium text-white disabled:opacity-50';
export const btnSecondaryCls = 'min-h-[42px] rounded border border-[#BFCBD0] bg-white px-3 py-2 text-sm font-medium text-[#101820] disabled:opacity-50';
export const btnDangerCls = 'min-h-[42px] rounded border border-[#B42318] bg-white px-3 py-2 text-sm font-medium text-[#B42318] disabled:opacity-50';
export const titleCls = 'text-lg font-semibold text-[#101820]';
export const mutedCls = 'text-sm text-[#52616B]';
export const tinyCls = 'text-xs text-[#52616B]';

export type PanelProps = {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  execute: (command: OperatorCommand) => boolean;
};

export const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'neutral' | 'ok' }) {
  const cls =
    tone === 'warn'
      ? 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]'
      : tone === 'ok'
        ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
      : tone === 'neutral'
        ? 'border-[#D9E0E3] bg-[#F8F8F8] text-[#52616B]'
        : 'border-[#C9DFE8] bg-[#EEF6FA] text-[#176480]';
  return <div className={`rounded border px-3 py-2 text-xs ${cls}`}>{children}</div>;
}

export function StatusBadge({ tone, children }: { tone: 'ok' | 'warn' | 'danger' | 'neutral'; children: ReactNode }) {
  const cls =
    tone === 'ok'
      ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
      : tone === 'warn'
        ? 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]'
        : tone === 'danger'
          ? 'border-[#F3C6C2] bg-[#FDF1F0] text-[#B42318]'
          : 'border-[#D9E0E3] bg-[#F8F8F8] text-[#52616B]';
  return <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${cls}`}>{children}</span>;
}

export function ConfirmCheckbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex items-start gap-2 text-sm text-[#101820]">
      <input type="checkbox" className="mt-0.5 h-4 w-4" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export function formatRate(rate: number | null): string {
  if (rate === null) return '—';
  return `${Math.round(rate * 1000) / 10}%`;
}

export const STAFF_ID_LABELS: Record<string, string> = {
  operator: 'Alex Nkurunziza',
  'operator-support': 'Maya Niyonzima',
  'operator-commercial': 'David Mugisha',
};
