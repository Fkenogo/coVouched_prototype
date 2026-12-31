import { useState, type ReactNode } from 'react';
import type { Language } from '../../domain/types';
import type { OperatorAreaId } from '../../domain/operatorNavigation';
import type { OperatorShellProjection } from '../../domain/operatorProjections';
import { L as tr, StatusBadge } from '../OperatorShared';

export function OperatorP1Shell({
  shell,
  activeArea,
  lang,
  onNavigateArea,
  children,
}: {
  shell: OperatorShellProjection;
  activeArea: OperatorAreaId;
  lang: Language;
  onNavigateArea: (area: OperatorAreaId) => void;
  children: ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryAreas = shell.areas.filter((a) => !a.transitional);
  const existingArea = shell.areas.find((a) => a.transitional);

  const handleSelect = (id: OperatorAreaId) => {
    setMobileMenuOpen(false);
    onNavigateArea(id);
  };

  return (
    <div className="space-y-4 overflow-x-hidden" data-testid="operator-p1-shell">
      <section className="rounded border border-[#D9E0E3] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#176480]">
              {tr(lang, 'coVouched Operator Console · Alternative B', 'Console opérateur coVouched · Alternative B')}
            </p>
            <h1 className="mt-1 text-xl font-semibold text-[#101820] sm:text-2xl">
              {tr(lang, 'Platform operations', 'Opérations plateforme')}
            </h1>
            <p className="mt-1 text-xs text-[#52616B] sm:text-sm">
              {tr(lang, shell.syntheticNoticeEn, shell.syntheticNoticeFr)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="neutral">
              {shell.displayName} · {tr(lang, shell.roleLabelEn, shell.roleLabelFr)}
            </StatusBadge>
            <StatusBadge tone={shell.permissionCount > 0 ? 'ok' : 'danger'}>
              {tr(lang, 'Permissions', 'Autorisations')}: {shell.permissionCount}
            </StatusBadge>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="operator-p1-mobile-nav"
              className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8] md:hidden"
            >
              {mobileMenuOpen
                ? tr(lang, 'Close menu', 'Fermer le menu')
                : tr(lang, 'Console menu', 'Menu console')}
            </button>
          </div>
        </div>
      </section>

      {mobileMenuOpen && (
        <nav
          id="operator-p1-mobile-nav"
          aria-label={tr(lang, 'Mobile operator navigation', 'Navigation mobile opérateur')}
          className="rounded border border-[#D9E0E3] bg-white p-3 md:hidden"
        >
          <p className="px-2 text-[11px] font-semibold uppercase tracking-wide text-[#52616B]">
            {tr(lang, 'Primary areas', 'Espaces principaux')}
          </p>
          <div className="mt-2 space-y-1">
            {primaryAreas.map((area) => {
              const isActive = activeArea === area.id;
              return (
                <button
                  key={area.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleSelect(area.id)}
                  className={`flex min-h-[44px] w-full items-center justify-between rounded px-3 py-2 text-left text-sm font-medium ${
                    isActive
                      ? 'bg-[#EEF6FA] text-[#176480]'
                      : area.phase1Active && area.permitted
                        ? 'text-[#101820] hover:bg-[#F8F8F8]'
                        : 'text-[#52616B] hover:bg-[#F8F8F8]'
                  }`}
                >
                  <span>{tr(lang, area.labelEn, area.labelFr)}</span>
                  {!area.phase1Active ? (
                    <span className="rounded bg-[#F0F3F5] px-1.5 py-0.5 text-[10px] font-normal text-[#52616B]">
                      {tr(lang, 'Later', 'Plus tard')}
                    </span>
                  ) : !area.permitted ? (
                    <span className="rounded bg-[#FDF2F2] px-1.5 py-0.5 text-[10px] font-normal text-[#9B1C1C]">
                      {tr(lang, 'Restricted', 'Restreint')}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {existingArea && (
            <div className="mt-3 border-t border-[#E6ECEF] pt-3">
              <button
                type="button"
                aria-current={activeArea === existingArea.id ? 'page' : undefined}
                onClick={() => handleSelect(existingArea.id)}
                className={`flex min-h-[44px] w-full items-center justify-between rounded px-3 py-2 text-left text-sm font-medium ${
                  activeArea === existingArea.id
                    ? 'bg-[#176480] text-white'
                    : 'border border-[#C9DFE8] bg-[#EEF6FA] text-[#176480]'
                }`}
              >
                <span>{tr(lang, existingArea.labelEn, existingArea.labelFr)}</span>
                <span className="text-[10px] opacity-85">
                  {tr(lang, 'Transitional', 'Transitoire')}
                </span>
              </button>
            </div>
          )}
        </nav>
      )}

      {/* Quick horizontal strip on mobile for active Phase 1 entries */}
      <nav
        aria-label={tr(lang, 'Quick operator navigation', 'Navigation rapide opérateur')}
        className="flex gap-1.5 overflow-x-auto pb-1 md:hidden"
      >
        {shell.areas
          .filter((a) => a.phase1Active)
          .map((area) => {
            const isActive = activeArea === area.id;
            return (
              <button
                key={area.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleSelect(area.id)}
                className={`min-h-[40px] shrink-0 whitespace-nowrap rounded border px-3 py-1.5 text-xs font-medium ${
                  isActive
                    ? 'border-[#176480] bg-[#176480] text-white'
                    : 'border-[#D9E0E3] bg-white text-[#101820]'
                }`}
              >
                {tr(lang, area.labelEn, area.labelFr)}
              </button>
            );
          })}
      </nav>

      <div className="flex flex-col gap-4 md:flex-row md:items-start">
        <aside
          aria-label={tr(lang, 'Alternative B operator navigation', 'Navigation opérateur Alternative B')}
          className="hidden w-60 shrink-0 md:block"
        >
          <nav className="rounded border border-[#D9E0E3] bg-white p-3">
            <p className="px-2 text-[11px] font-semibold uppercase tracking-wide text-[#52616B]">
              {tr(lang, 'Target areas (6)', 'Espaces cibles (6)')}
            </p>
            <div className="mt-2 space-y-1">
              {primaryAreas.map((area) => {
                const isActive = activeArea === area.id;
                return (
                  <button
                    key={area.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleSelect(area.id)}
                    className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded px-2.5 py-2 text-left text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#EEF6FA] text-[#176480]'
                        : area.phase1Active && area.permitted
                          ? 'text-[#101820] hover:bg-[#F8F8F8]'
                          : 'text-[#52616B] hover:bg-[#F8F8F8]'
                    }`}
                  >
                    <span className="truncate">{tr(lang, area.labelEn, area.labelFr)}</span>
                    {!area.phase1Active ? (
                      <span className="shrink-0 rounded bg-[#F0F3F5] px-1.5 py-0.5 text-[10px] font-normal text-[#52616B]">
                        {tr(lang, 'Later', 'Plus tard')}
                      </span>
                    ) : !area.permitted ? (
                      <span className="shrink-0 rounded bg-[#FDF2F2] px-1.5 py-0.5 text-[10px] font-normal text-[#9B1C1C]">
                        {tr(lang, 'Denied', 'Refusé')}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {existingArea && (
              <div className="mt-4 border-t border-[#E6ECEF] pt-3">
                <p className="px-2 text-[11px] font-semibold uppercase tracking-wide text-[#52616B]">
                  {tr(lang, 'Preserved access', 'Accès préservé')}
                </p>
                <button
                  type="button"
                  aria-current={activeArea === existingArea.id ? 'page' : undefined}
                  onClick={() => handleSelect(existingArea.id)}
                  className={`mt-1.5 flex min-h-[40px] w-full items-center justify-between rounded px-2.5 py-2 text-left text-sm font-medium transition-colors ${
                    activeArea === existingArea.id
                      ? 'bg-[#176480] text-white'
                      : 'border border-[#C9DFE8] bg-[#EEF6FA] text-[#176480] hover:bg-[#E1F0F6]'
                  }`}
                >
                  <span>{tr(lang, existingArea.labelEn, existingArea.labelFr)}</span>
                  <span className="text-[10px] opacity-85">{shell.allowedLegacyTabs.length}</span>
                </button>
                <p className="mt-1.5 px-2 text-[11px] text-[#52616B]">
                  {tr(
                    lang,
                    'All 13 legacy operator tabs remain reachable here under existing guards.',
                    'Les 13 onglets opérateur existants restent accessibles ici sous les contrôles actuels.'
                  )}
                </p>
              </div>
            )}
          </nav>
        </aside>

        <div className="min-w-0 flex-1 space-y-4">{children}</div>
      </div>
    </div>
  );
}
