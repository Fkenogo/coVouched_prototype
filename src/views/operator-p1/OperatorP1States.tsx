import type { ReactNode } from 'react';
import type { Language, OrganisationClassification, OrgClaimStatus } from '../../domain/types';
import type {
  AttentionSeverity,
  ProjectedPartnerOperationalAccessStatus,
} from '../../domain/operatorProjections';
import { formatOrgClaimLabel } from '../../domain/operatorProjections';
import { L as tr, StatusBadge } from '../OperatorShared';

export function SeverityBadge({ severity, lang }: { severity: AttentionSeverity; lang: Language }) {
  if (severity === 'action_required') {
    return <StatusBadge tone="danger">{tr(lang, 'Action required', 'Action requise')}</StatusBadge>;
  }
  if (severity === 'warning') {
    return <StatusBadge tone="warn">{tr(lang, 'Warning', 'Alerte')}</StatusBadge>;
  }
  return <StatusBadge tone="neutral">{tr(lang, 'Info', 'Info')}</StatusBadge>;
}

export function ClaimStatusBadge({ status, lang }: { status: OrgClaimStatus; lang: Language }) {
  const tone =
    status === 'approved'
      ? 'ok'
      : status === 'under_review' || status === 'requested'
        ? 'warn'
        : status === 'declined'
          ? 'danger'
          : 'neutral';
  return <StatusBadge tone={tone}>{formatOrgClaimLabel(status, lang)}</StatusBadge>;
}

export function ClassificationBadge({
  classification,
  label,
}: {
  classification: OrganisationClassification;
  label: string;
}) {
  const styles: Record<OrganisationClassification, string> = {
    employer: 'border-[#C9DFE8] bg-[#EEF6FA] text-[#176480]',
    academic: 'border-[#D5E6D8] bg-[#EEF7F0] text-[#1F5E3B]',
    procurement: 'border-[#E0D9F2] bg-[#F4F1FB] text-[#4C3285]',
    bidder: 'border-[#F2DEC0] bg-[#FDF6EA] text-[#7D4B00]',
    recruitment: 'border-[#D8E1E8] bg-[#F2F6F8] text-[#284858]',
  };
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${styles[classification]}`}>
      {label}
    </span>
  );
}

export function PartnerRelationshipBadge({
  relationshipStatus,
  accessStatus,
  lang,
}: {
  relationshipStatus: 'active' | 'none';
  accessStatus: ProjectedPartnerOperationalAccessStatus;
  lang: Language;
}) {
  if (relationshipStatus === 'none') {
    return (
      <span className="inline-flex items-center rounded border border-[#D9E0E3] bg-[#F8F8F8] px-2 py-0.5 text-[11px] font-medium text-[#52616B]">
        {tr(lang, 'No partner relationship', 'Aucune relation partenaire')}
      </span>
    );
  }
  if (accessStatus === 'restricted') {
    return (
      <StatusBadge tone="neutral">
        {tr(lang, 'Partner relationship · Access restricted', 'Relation partenaire · Accès restreint')}
      </StatusBadge>
    );
  }
  if (accessStatus === 'suspended') {
    return (
      <StatusBadge tone="danger">
        {tr(lang, 'Partner relationship · Suspended', 'Relation partenaire · Suspendue')}
      </StatusBadge>
    );
  }
  return (
    <StatusBadge tone="ok">
      {tr(lang, 'Partner relationship · Active', 'Relation partenaire · Active')}
    </StatusBadge>
  );
}

export function P1DeniedState({
  lang,
  title,
  message,
  action,
}: {
  lang: Language;
  title?: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <section
      role="alert"
      className="rounded border border-[#F3C6C6] bg-[#FFF5F5] p-5 text-[#7A271A]"
      data-testid="operator-p1-denied"
    >
      <p className="text-xs font-semibold uppercase tracking-wide">
        {tr(lang, 'Access restricted', 'Accès restreint')}
      </p>
      <h2 className="mt-1 text-base font-semibold">
        {title ?? tr(lang, 'You cannot view this section', 'Vous ne pouvez pas consulter cette section')}
      </h2>
      <p className="mt-1.5 text-sm">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </section>
  );
}

export function P1EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div
      className="rounded border border-dashed border-[#D9E0E3] bg-[#F8FBFC] p-6 text-center"
      data-testid="operator-p1-empty"
    >
      <h3 className="text-sm font-semibold text-[#101820]">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-xs text-[#52616B]">{description}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function P1DeferredAreaNotice({
  lang,
  title,
  description,
  onOpenExisting,
  canOpenExisting,
}: {
  lang: Language;
  title: string;
  description: string;
  onOpenExisting: () => void;
  canOpenExisting: boolean;
}) {
  return (
    <section
      className="rounded border border-[#D9E0E3] bg-white p-6"
      data-testid="operator-p1-deferred"
    >
      <StatusBadge tone="neutral">{tr(lang, 'Deferred · Phase 2+', 'Reporté · Phase 2+')}</StatusBadge>
      <h2 className="mt-2 text-lg font-semibold text-[#101820]">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm text-[#52616B]">{description}</p>
      <p className="mt-2 text-xs text-[#52616B]">
        {tr(
          lang,
          'No placeholder dashboards, fabricated metrics, or non-functional controls are shown here.',
          'Aucun tableau de bord fictif, métrique inventée ni contrôle inactif n’est affiché ici.'
        )}
      </p>
      {canOpenExisting && (
        <div className="mt-4">
          <button
            type="button"
            onClick={onOpenExisting}
            className="min-h-[40px] rounded border border-[#176480] bg-[#EEF6FA] px-3.5 py-2 text-xs font-medium text-[#176480] hover:bg-[#E1F0F6]"
          >
            {tr(lang, 'Open Existing tools', 'Ouvrir Outils existants')}
          </button>
        </div>
      )}
    </section>
  );
}
