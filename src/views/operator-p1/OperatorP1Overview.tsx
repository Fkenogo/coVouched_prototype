import { useState } from 'react';
import type { Language } from '../../domain/types';
import type { OperatorRoute } from '../../domain/operatorNavigation';
import type { AttentionSeverity, OperatorOverviewProjection } from '../../domain/operatorProjections';
import { L as tr, StatusBadge } from '../OperatorShared';
import { P1DeniedState, P1EmptyState, SeverityBadge } from './OperatorP1States';

export function OperatorP1Overview({
  projection,
  lang,
  onNavigate,
}: {
  projection: OperatorOverviewProjection;
  lang: Language;
  onNavigate: (route: OperatorRoute) => void;
}) {
  const [severityFilter, setSeverityFilter] = useState<AttentionSeverity | 'all'>('all');

  if (!projection.permitted) {
    return (
      <P1DeniedState
        lang={lang}
        message={tr(
          lang,
          'Overview requires the overview.view permission. Your current operator grant does not include it.',
          'La vue générale requiert l’autorisation overview.view. Votre rôle opérateur actuel ne la détient pas.'
        )}
      />
    );
  }

  const filteredAttention =
    severityFilter === 'all'
      ? projection.attentionItems
      : projection.attentionItems.filter((item) => item.severity === severityFilter);

  return (
    <div className="space-y-4" data-testid="operator-p1-overview">
      <section className="rounded border border-[#D9E0E3] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[#101820]">
              {tr(lang, 'Overview', 'Vue générale')}
            </h2>
            <p className="mt-1 text-xs text-[#52616B] sm:text-sm">
              {tr(lang, projection.syntheticDisclosureEn, projection.syntheticDisclosureFr)}
            </p>
          </div>
          <StatusBadge tone="warn">
            {tr(lang, 'Synthetic data only', 'Données synthétiques uniquement')}
          </StatusBadge>
        </div>

        {projection.summaryCards.length === 0 ? (
          <div className="mt-4">
            <P1EmptyState
              title={tr(lang, 'No summary metrics permitted', 'Aucune métrique autorisée')}
              description={tr(
                lang,
                'Your granted permissions do not expose any operational summary domains.',
                'Vos autorisations actuelles n’ouvrent accès à aucun domaine de synthèse opérationnelle.'
              )}
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {projection.summaryCards.map((card) => (
              <button
                key={card.id}
                type="button"
                disabled={!card.destination}
                onClick={() => card.destination && onNavigate(card.destination)}
                className="flex flex-col justify-between rounded border border-[#D9E0E3] bg-white p-3.5 text-left transition-colors hover:border-[#176480] hover:bg-[#F8FBFC] disabled:cursor-default disabled:hover:border-[#D9E0E3] disabled:hover:bg-white"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium text-[#52616B]">
                    {tr(lang, card.labelEn, card.labelFr)}
                  </span>
                  <StatusBadge tone={card.tone}>
                    {card.tone === 'danger' ? '!' : card.tone === 'warn' ? '·' : '✓'}
                  </StatusBadge>
                </div>
                <p className="mt-2 text-2xl font-semibold text-[#101820]">{card.value}</p>
                <p className="mt-1 text-xs text-[#52616B]">{tr(lang, card.hintEn, card.hintFr)}</p>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="rounded border border-[#D9E0E3] bg-white p-4 sm:p-5" data-testid="operator-p1-attention">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#101820]">
              {tr(lang, 'Needs Attention', 'À traiter')}
              <span className="ml-2 rounded bg-[#EEF6FA] px-2 py-0.5 text-xs font-semibold text-[#176480]">
                {projection.attentionCounts.total}
              </span>
            </h2>
            <p className="mt-1 text-xs text-[#52616B]">
              {tr(
                lang,
                'Deduplicated across canonical organisation and operational records. Filtered to your current permissions.',
                'Dédupliqué entre fiches d’organisations canoniques et dossiers opérationnels. Filtré selon vos autorisations.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={tr(lang, 'Filter attention severity', 'Filtrer par gravité')}>
            {(
              [
                ['all', tr(lang, `All (${projection.attentionCounts.total})`, `Tout (${projection.attentionCounts.total})`)],
                ['action_required', tr(lang, `Action (${projection.attentionCounts.action_required})`, `Action (${projection.attentionCounts.action_required})`)],
                ['warning', tr(lang, `Warning (${projection.attentionCounts.warning})`, `Alerte (${projection.attentionCounts.warning})`)],
                ['info', tr(lang, `Info (${projection.attentionCounts.info})`, `Info (${projection.attentionCounts.info})`)],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={severityFilter === key}
                onClick={() => setSeverityFilter(key)}
                className={`min-h-[36px] rounded border px-2.5 py-1 text-xs font-medium ${
                  severityFilter === key
                    ? 'border-[#176480] bg-[#176480] text-white'
                    : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {filteredAttention.length === 0 ? (
            <P1EmptyState
              title={tr(lang, 'No matching items requiring attention', 'Aucun élément à traiter correspondant')}
              description={tr(
                lang,
                'Try clearing the severity filter or inspect the Organisation Directory directly.',
                'Réinitialisez le filtre de gravité ou consultez directement l’annuaire des organisations.'
              )}
            />
          ) : (
            filteredAttention.map((item) => (
              <article
                key={item.id}
                data-attention-id={item.id}
                data-dedupe-key={item.dedupeKey}
                className="flex flex-col justify-between gap-3 rounded border border-[#D9E0E3] bg-[#FCFDFE] p-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={item.severity} lang={lang} />
                    <span className="text-[11px] font-medium text-[#52616B]">{item.recordLabel}</span>
                    {item.permissionState === 'read_only' && (
                      <span className="rounded border border-[#E3E8EC] bg-[#F4F6F8] px-1.5 py-0.5 text-[10px] font-medium text-[#52616B]">
                        {tr(lang, 'Read-only', 'Lecture seule')}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-[#101820]">
                    {tr(lang, item.titleEn, item.titleFr)}
                  </h3>
                  <p className="text-xs text-[#52616B]">
                    {tr(lang, item.summaryEn, item.summaryFr)}
                  </p>
                  {item.permissionNoteEn && (
                    <p className="text-[11px] text-[#8A4B00]">
                      {tr(lang, item.permissionNoteEn, item.permissionNoteFr ?? item.permissionNoteEn)}
                    </p>
                  )}
                </div>
                {item.destination && (
                  <button
                    type="button"
                    onClick={() => onNavigate(item.destination!)}
                    className="min-h-[40px] shrink-0 rounded border border-[#176480] bg-white px-3 py-1.5 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
                  >
                    {tr(lang, item.destinationLabelEn, item.destinationLabelFr)}
                  </button>
                )}
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
