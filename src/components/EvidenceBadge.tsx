import { sourceLabel, sourceOf } from '../domain/contribution';
import React from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  History,
  ShieldAlert,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { EffectiveEvidenceCategory, EffectiveRecordEvidence, Language } from '../domain';
import { formatFullDate } from '../i18n/dictionary';

interface EvidenceBadgeProps {
  category: EffectiveEvidenceCategory;
  needsReconfirm?: boolean;
  t: (k: string) => string;
}

export const EvidenceBadge: React.FC<EvidenceBadgeProps> = ({
  category,
  needsReconfirm,
  t,
}) => {
  if (needsReconfirm) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-2 py-0.5 text-xs font-medium text-[#8A4B00]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{t('evidence.needsReconfirm')}</span>
      </span>
    );
  }

  switch (category) {
    case 'organisation_confirmed':
      return (
        <span className="inline-flex items-center gap-1.5 rounded border border-[#C5DEC0] bg-[#EEF5EC] px-2 py-0.5 text-xs font-medium text-[#35642B]">
          <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t('term.orgConfirmed')}</span>
        </span>
      );
    case 'supervisor_confirmed':
      return (
        <span className="inline-flex items-center gap-1.5 rounded border border-[#C5DEC0] bg-[#EEF5EC] px-2 py-0.5 text-xs font-medium text-[#35642B]">
          <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t('term.supervisorConfirmed')}</span>
        </span>
      );
    case 'peer_confirmed':
      return (
        <span className="inline-flex items-center gap-1.5 rounded border border-[#C5DEC0] bg-[#EEF5EC] px-2 py-0.5 text-xs font-medium text-[#35642B]">
          <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t('term.peerConfirmed')}</span>
        </span>
      );
    case 'document_supported':
      return (
        <span className="inline-flex items-center gap-1.5 rounded border border-[#D9E0E3] bg-[#F1F4F6] px-2 py-0.5 text-xs font-medium text-[#101820]">
          <FileText className="h-3.5 w-3.5 shrink-0 text-[#176480]" aria-hidden="true" />
          <span>{t('term.documentSupported')}</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded border border-[#D9E0E3] bg-[#F8F8F8] px-2 py-0.5 text-xs font-medium text-[#52616B]">
          <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t('term.selfDeclared')}</span>
        </span>
      );
  }
};

interface AttestationBreakdownProps {
  evidence: EffectiveRecordEvidence;
  lang: Language;
  t: (k: string) => string;
}

export const AttestationBreakdown: React.FC<AttestationBreakdownProps> = ({
  evidence,
  lang,
  t,
}) => {
  if (evidence.resolvedAttestations.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 space-y-2 border-t border-[#D9E0E3] pt-2.5">
      {evidence.resolvedAttestations.map(({ attestation, lifecycleState, statusReasonKey }) => {
        const isCurrent = lifecycleState === 'current';
        const isWarning =
          lifecycleState === 'historical_version' ||
          lifecycleState === 'expired' ||
          lifecycleState === 'clarification_requested';
        const isInvalid =
          lifecycleState === 'revoked' ||
          lifecycleState === 'authority_invalidated' ||
          lifecycleState === 'declined';

        const Icon = isCurrent
          ? CheckCircle2
          : lifecycleState === 'historical_version'
            ? History
            : lifecycleState === 'expired'
              ? Clock
              : isInvalid
                ? XCircle
                : ShieldAlert;

        const textColor = isCurrent
          ? 'text-[#35642B]'
          : isWarning
            ? 'text-[#8A4B00]'
            : 'text-[#B42318]';

        return (
          <div key={attestation.id} className="text-xs leading-relaxed text-[#52616B]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className={`inline-flex items-center gap-1 font-medium ${textColor}`}>
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t(`evidence.lifecycle.${lifecycleState}`)}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#101820]">
                {attestation.issuerOrgName ?? attestation.issuerName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{attestation.relationshipLabel}</span>
              <span aria-hidden="true">·</span>
              <span data-testid="source-label">{sourceLabel(sourceOf(attestation), lang)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatFullDate(attestation.issuedAt, lang)}</span>
            </div>
            <p className="mt-0.5 text-[11px] text-[#52616B]">
              {attestation.scopeSummary} — {t(statusReasonKey)}
            </p>
            {attestation.comment && (
              <p className="mt-0.5 italic text-[11px] text-[#52616B]">“{attestation.comment}”</p>
            )}
          </div>
        );
      })}
    </div>
  );
};
