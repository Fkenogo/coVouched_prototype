// COU-OP-OPS-001: Detail and prototype-action panels for Service delivery, Onboarding, Incidents, and Service notices.
import { useState } from 'react';
import type { DemoState, Language, PersonaId } from '../../domain/types';
import { canOperate, type IncidentStatus, type OperatorCommand } from '../../domain/operator';
import type { OperatorRoute } from '../../domain/operatorNavigation';
import type {
  DeliveryExceptionRow,
  OnboardingBlockerRow,
  OpsIncidentRow,
  ServiceHealthRow,
  ServiceNoticeFixture,
  ServiceNoticeStatus,
  ServiceNoticeType,
} from '../../domain/operatorOps';
import {
  btnCls,
  btnDangerCls,
  btnSecondaryCls,
  inputCls,
  L as tr,
  mutedCls,
  Notice,
  panelCls,
  StatusBadge,
  tinyCls,
} from '../OperatorShared';

const PRIORITY_LABEL = {
  high: ['High', 'Élevée'],
  normal: ['Normal', 'Normale'],
  low: ['Low', 'Faible'],
} as const;

const DELIVERY_STATUS_LABEL = {
  failed: ['Failed', 'Échec'],
  delayed: ['Delayed', 'Retardé'],
  incomplete: ['Incomplete', 'Incomplet'],
  investigating: ['Investigating', 'En cours d’enquête'],
  resolved: ['Resolved', 'Résolu'],
} as const;

const ONBOARDING_STATUS_LABEL = {
  blocked: ['Blocked', 'Bloqué'],
  pending: ['Pending', 'En attente'],
  in_progress: ['In progress', 'En cours'],
  resolved: ['Resolved', 'Résolu'],
} as const;

const NOTICE_STATUS_LABEL = {
  draft: ['Draft', 'Brouillon'],
  scheduled: ['Scheduled', 'Planifié'],
  published: ['Published', 'Publié'],
  withdrawn: ['Withdrawn', 'Retiré'],
} as const;

export function DeliveryDetailPanel({
  item,
  state,
  actor,
  lang,
  onClose,
  onNavigate,
  onOpenOpsRef,
  onCommand,
}: {
  item: DeliveryExceptionRow;
  state: DemoState;
  actor: PersonaId;
  lang: Language;
  onClose: () => void;
  onNavigate: (route: OperatorRoute) => void;
  onOpenOpsRef: (tab: 'incidents' | 'support', ref: string) => void;
  onCommand: (command: OperatorCommand) => boolean;
}) {
  const canManage = canOperate(state, actor, 'support.manage');
  const [reason, setReason] = useState('');
  const [nextStatus, setNextStatus] = useState<'investigating' | 'resolved'>(
    item.status === 'investigating' ? 'resolved' : 'investigating'
  );

  return (
    <section className={panelCls} data-testid="ops-delivery-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={tinyCls}>{item.ref} · {tr(lang, item.category.en, item.category.fr)}</p>
          <h3 className="text-lg font-semibold text-[#101820]">{tr(lang, item.subject.en, item.subject.fr)}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={item.status === 'resolved' ? 'ok' : item.status === 'failed' ? 'danger' : 'warn'}>
            {tr(lang, DELIVERY_STATUS_LABEL[item.status][0], DELIVERY_STATUS_LABEL[item.status][1])}
          </StatusBadge>
          <button type="button" className={btnSecondaryCls} onClick={onClose}>
            {tr(lang, 'Close', 'Fermer')}
          </button>
        </div>
      </div>

      <p className="mt-2 text-sm text-[#101820]">{tr(lang, item.summary.en, item.summary.fr)}</p>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <span className="rounded bg-[#F0F3F5] px-2 py-1 text-[#52616B]">
          {tr(lang, 'Priority', 'Priorité')}: {tr(lang, PRIORITY_LABEL[item.priority][0], PRIORITY_LABEL[item.priority][1])}
        </span>
        <span className="rounded bg-[#F0F3F5] px-2 py-1 text-[#52616B]">
          {tr(lang, 'Raised', 'Signalé')}: {item.raisedAt}
        </span>
        {item.orgName && (
          <button
            type="button"
            className="rounded border border-[#C9DFE8] bg-[#EEF6FA] px-2 py-1 font-medium text-[#176480] hover:bg-[#E1F0F6]"
            onClick={() =>
              onNavigate(
                item.partnerOrgId
                  ? { area: 'directory', segment: 'partners', partnerOrgId: item.partnerOrgId, partnerTab: 'summary' }
                  : { area: 'directory', segment: 'organisations', orgId: item.orgId, orgTab: 'summary' }
              )
            }
          >
            {item.partnerOrgId ? tr(lang, 'Partner 360', 'Partenaire 360') : tr(lang, 'Organisation 360', 'Organisation 360')}: {item.orgName} ↗
          </button>
        )}
        {item.relatedIncidentId && canOperate(state, actor, 'health.view') && (
          <button
            type="button"
            className="rounded border border-[#C9DFE8] bg-[#EEF6FA] px-2 py-1 font-medium text-[#176480] hover:bg-[#E1F0F6]"
            onClick={() => onOpenOpsRef('incidents', item.relatedIncidentId!)}
          >
            {tr(lang, 'Incident', 'Incident')}: {item.relatedIncidentId} ↗
          </button>
        )}
        {item.relatedCaseId && canOperate(state, actor, 'support.view') && (
          <button
            type="button"
            className="rounded border border-[#C9DFE8] bg-[#EEF6FA] px-2 py-1 font-medium text-[#176480] hover:bg-[#E1F0F6]"
            onClick={() => onOpenOpsRef('support', item.relatedCaseId!)}
          >
            {tr(lang, 'Support case', 'Dossier d’assistance')}: {item.relatedCaseId} ↗
          </button>
        )}
      </div>

      <div className="mt-3 rounded border border-[#E6ECEF] bg-[#F8FAFB] p-3">
        <p className="text-xs font-semibold text-[#52616B]">{tr(lang, 'History', 'Historique')}</p>
        <ul className="mt-1 space-y-1 text-xs text-[#52616B]">
          {item.history.map((h, i) => (
            <li key={i}>
              <span className="font-medium text-[#101820]">{h.date}</span> — {tr(lang, h.text.en, h.text.fr)}
            </li>
          ))}
        </ul>
      </div>

      {canManage ? (
        <div className="mt-3 rounded border border-[#D9E0E3] p-3">
          <p className="text-xs font-semibold text-[#101820]">
            {tr(lang, 'Record simulated disposition (prototype only)', 'Enregistrer un suivi simulé (prototype uniquement)')}
          </p>
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <label className="text-xs">
              {tr(lang, 'Status', 'Statut')}
              <select
                className={`${inputCls} mt-1 block`}
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as 'investigating' | 'resolved')}
              >
                <option value="investigating">{tr(lang, 'Investigating', 'En cours d’enquête')}</option>
                <option value="resolved">{tr(lang, 'Resolved', 'Résolu')}</option>
              </select>
            </label>
            <label className="min-w-[180px] flex-1 text-xs">
              {tr(lang, 'Audit reason (required)', 'Motif d’audit (requis)')}
              <input
                className={`${inputCls} mt-1 block w-full`}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={tr(lang, 'Describe operational follow-up', 'Décrire le suivi opérationnel')}
              />
            </label>
            <button
              type="button"
              className={btnCls}
              disabled={!reason.trim() || item.status === nextStatus}
              onClick={() => {
                if (onCommand({ kind: 'opsDeliveryOutcome', ref: item.ref, status: nextStatus, reason })) {
                  setReason('');
                }
              }}
            >
              {tr(lang, 'Record update', 'Enregistrer')}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3">
          <Notice tone="neutral">
            {tr(lang, 'Read-only view. Updating delivery exceptions requires support management permission.', 'Vue en lecture seule. La mise à jour exige l’autorisation de gestion de l’assistance.')}
          </Notice>
        </div>
      )}
    </section>
  );
}

export function OnboardingDetailPanel({
  item,
  state,
  actor,
  lang,
  onClose,
  onNavigate,
  onOpenOpsRef,
  onCommand,
}: {
  item: OnboardingBlockerRow;
  state: DemoState;
  actor: PersonaId;
  lang: Language;
  onClose: () => void;
  onNavigate: (route: OperatorRoute) => void;
  onOpenOpsRef: (tab: 'support', ref: string) => void;
  onCommand: (command: OperatorCommand) => boolean;
}) {
  const canAssist = canOperate(state, actor, 'onboarding.assist');
  const [reason, setReason] = useState('');
  const [nextStatus, setNextStatus] = useState<'in_progress' | 'resolved'>(
    item.status === 'in_progress' ? 'resolved' : 'in_progress'
  );

  return (
    <section className={panelCls} data-testid="ops-onboarding-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={tinyCls}>{item.ref} · {item.segment}</p>
          <h3 className="text-lg font-semibold text-[#101820]">{tr(lang, item.subject.en, item.subject.fr)}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={item.status === 'resolved' ? 'ok' : item.status === 'blocked' ? 'danger' : 'warn'}>
            {tr(lang, ONBOARDING_STATUS_LABEL[item.status][0], ONBOARDING_STATUS_LABEL[item.status][1])}
          </StatusBadge>
          <button type="button" className={btnSecondaryCls} onClick={onClose}>
            {tr(lang, 'Close', 'Fermer')}
          </button>
        </div>
      </div>

      <p className="mt-2 text-sm text-[#101820]">{tr(lang, item.summary.en, item.summary.fr)}</p>
      <p className={`mt-1 ${mutedCls}`}>
        <strong>{tr(lang, 'Next action:', 'Action suivante :')}</strong> {tr(lang, item.nextAction.en, item.nextAction.fr)}
      </p>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {item.orgName && (
          <button
            type="button"
            className="rounded border border-[#C9DFE8] bg-[#EEF6FA] px-2 py-1 font-medium text-[#176480] hover:bg-[#E1F0F6]"
            onClick={() =>
              onNavigate(
                item.partnerOrgId
                  ? { area: 'directory', segment: 'partners', partnerOrgId: item.partnerOrgId, partnerTab: 'datasets' }
                  : { area: 'directory', segment: 'organisations', orgId: item.orgId, orgTab: 'summary' }
              )
            }
          >
            {item.partnerOrgId ? tr(lang, 'Partner 360', 'Partenaire 360') : tr(lang, 'Organisation 360', 'Organisation 360')}: {item.orgName} ↗
          </button>
        )}
        {item.personId && canOperate(state, actor, 'accounts.view') && (
          <button
            type="button"
            className="rounded border border-[#C9DFE8] bg-[#EEF6FA] px-2 py-1 font-medium text-[#176480] hover:bg-[#E1F0F6]"
            onClick={() =>
              onNavigate({ area: 'directory', segment: 'individuals', individualAccountRef: item.personId })
            }
          >
            {tr(lang, 'Account summary', 'Résumé du compte')}: {item.personLabel ?? item.personId} ↗
          </button>
        )}
        {item.relatedCaseId && canOperate(state, actor, 'support.view') && (
          <button
            type="button"
            className="rounded border border-[#C9DFE8] bg-[#EEF6FA] px-2 py-1 font-medium text-[#176480] hover:bg-[#E1F0F6]"
            onClick={() => onOpenOpsRef('support', item.relatedCaseId!)}
          >
            {tr(lang, 'Open canonical support case', 'Ouvrir le dossier canonique')}: {item.relatedCaseId} ↗
          </button>
        )}
      </div>

      {item.source === 'support_case' ? (
        <div className="mt-3">
          <Notice tone="info">
            {tr(
              lang,
              'This item references a canonical support case. Manage status and notes inside Customer support to avoid duplicate records.',
              'Cet élément référence un dossier d’assistance canonique. Gérez son statut et ses notes dans Assistance client.'
            )}
          </Notice>
        </div>
      ) : canAssist ? (
        <div className="mt-3 rounded border border-[#D9E0E3] p-3">
          <p className="text-xs font-semibold text-[#101820]">
            {tr(lang, 'Record onboarding assistance (prototype only)', 'Enregistrer un appui à l’intégration (prototype uniquement)')}
          </p>
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <label className="text-xs">
              {tr(lang, 'Status', 'Statut')}
              <select
                className={`${inputCls} mt-1 block`}
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as 'in_progress' | 'resolved')}
              >
                <option value="in_progress">{tr(lang, 'In progress', 'En cours')}</option>
                <option value="resolved">{tr(lang, 'Resolved', 'Résolu')}</option>
              </select>
            </label>
            <label className="min-w-[180px] flex-1 text-xs">
              {tr(lang, 'Audit reason (required)', 'Motif d’audit (requis)')}
              <input
                className={`${inputCls} mt-1 block w-full`}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={tr(lang, 'Note guidance shared', 'Noter l’accompagnement fourni')}
              />
            </label>
            <button
              type="button"
              className={btnCls}
              disabled={!reason.trim() || item.status === nextStatus}
              onClick={() => {
                if (onCommand({ kind: 'opsOnboardingOutcome', ref: item.ref, status: nextStatus, reason })) {
                  setReason('');
                }
              }}
            >
              {tr(lang, 'Record update', 'Enregistrer')}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3">
          <Notice tone="neutral">
            {tr(lang, 'Read-only onboarding view. Recording assistance requires onboarding.assist permission.', 'Vue d’intégration en lecture seule. L’enregistrement exige onboarding.assist.')}
          </Notice>
        </div>
      )}
    </section>
  );
}

export function IncidentDetailPanel({
  item,
  services,
  state,
  actor,
  lang,
  onClose,
  onOpenOpsRef,
  onCommand,
}: {
  item: OpsIncidentRow;
  services: { id: string; name: { en: string; fr: string } }[];
  state: DemoState;
  actor: PersonaId;
  lang: Language;
  onClose: () => void;
  onOpenOpsRef: (tab: 'delivery' | 'notices', ref: string) => void;
  onCommand: (command: OperatorCommand) => boolean;
}) {
  const canManage = canOperate(state, actor, 'health.manage');
  const [status, setStatus] = useState<IncidentStatus>(item.status);
  const [reason, setReason] = useState('');

  return (
    <section className={panelCls} data-testid="ops-incident-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={tinyCls}>{item.id} · {tr(lang, 'Severity', 'Gravité')}: {tr(lang, PRIORITY_LABEL[item.severity][0], PRIORITY_LABEL[item.severity][1])}</p>
          <h3 className="text-lg font-semibold text-[#101820]">{lang === 'fr' ? item.titleFr : item.titleEn}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={item.status === 'resolved' ? 'ok' : item.status === 'open' ? 'danger' : 'warn'}>
            {item.status === 'resolved'
              ? tr(lang, 'Resolved', 'Résolu')
              : item.status === 'investigating'
                ? tr(lang, 'Investigating', 'En cours d’enquête')
                : tr(lang, 'Open', 'Ouvert')}
          </StatusBadge>
          <button type="button" className={btnSecondaryCls} onClick={onClose}>
            {tr(lang, 'Close', 'Fermer')}
          </button>
        </div>
      </div>

      <p className="mt-2 text-sm text-[#101820]">{tr(lang, item.impact.en, item.impact.fr)}</p>
      <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#52616B]">
        <span>{tr(lang, 'Observed', 'Observé')}: {item.openedAt ?? '—'}</span>
        <span>·</span>
        <span>
          {tr(lang, 'Affected services', 'Services affectés')}:{' '}
          {item.affectedServiceIds
            .map((id) => {
              const svc = services.find((s) => s.id === id);
              return svc ? tr(lang, svc.name.en, svc.name.fr) : id;
            })
            .join(', ') || item.service}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {canOperate(state, actor, 'support.view') && item.relatedDeliveryRefs.map((ref) => (
          <button
            key={ref}
            type="button"
            className="rounded border border-[#C9DFE8] bg-[#EEF6FA] px-2 py-1 font-medium text-[#176480] hover:bg-[#E1F0F6]"
            onClick={() => onOpenOpsRef('delivery', ref)}
          >
            {tr(lang, 'Delivery exception', 'Exception de livraison')}: {ref} ↗
          </button>
        ))}
        {canOperate(state, actor, 'configuration.view') && item.relatedNoticeRefs.map((ref) => (
          <button
            key={ref}
            type="button"
            className="rounded border border-[#C9DFE8] bg-[#EEF6FA] px-2 py-1 font-medium text-[#176480] hover:bg-[#E1F0F6]"
            onClick={() => onOpenOpsRef('notices', ref)}
          >
            {tr(lang, 'Service notice', 'Avis de service')}: {ref} ↗
          </button>
        ))}
      </div>

      <div className="mt-3 rounded border border-[#E6ECEF] bg-[#F8FAFB] p-3">
        <p className="text-xs font-semibold text-[#52616B]">{tr(lang, 'Incident history', 'Historique de l’incident')}</p>
        <ul className="mt-1 space-y-1 text-xs text-[#52616B]">
          {item.history.map((h, i) => (
            <li key={i}>
              <span className="font-medium text-[#101820]">{h.date}</span> — {tr(lang, h.text.en, h.text.fr)}
            </li>
          ))}
        </ul>
      </div>

      {canManage ? (
        <div className="mt-3 rounded border border-[#D9E0E3] p-3">
          <p className="text-xs font-semibold text-[#101820]">
            {tr(lang, 'Update simulated incident status (no live monitoring)', 'Mettre à jour le statut simulé (aucune surveillance réelle)')}
          </p>
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <label className="text-xs">
              {tr(lang, 'Status', 'Statut')}
              <select
                className={`${inputCls} mt-1 block`}
                value={status}
                onChange={(e) => setStatus(e.target.value as IncidentStatus)}
              >
                <option value="open">{tr(lang, 'Open', 'Ouvert')}</option>
                <option value="investigating">{tr(lang, 'Investigating', 'En cours d’enquête')}</option>
                <option value="resolved">{tr(lang, 'Resolved', 'Résolu')}</option>
              </select>
            </label>
            <label className="min-w-[180px] flex-1 text-xs">
              {tr(lang, 'Audit reason (required)', 'Motif d’audit (requis)')}
              <input
                className={`${inputCls} mt-1 block w-full`}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={tr(lang, 'Reason for status transition', 'Motif du changement de statut')}
              />
            </label>
            <button
              type="button"
              className={btnCls}
              disabled={!reason.trim() || status === item.status}
              onClick={() => {
                if (onCommand({ kind: 'incident', id: item.id, status, reason })) {
                  setReason('');
                }
              }}
            >
              {tr(lang, 'Update incident', 'Mettre à jour')}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3">
          <Notice tone="neutral">
            {tr(lang, 'Read-only incident record. Changing status requires health.manage permission.', 'Incident en lecture seule. La modification exige health.manage.')}
          </Notice>
        </div>
      )}
    </section>
  );
}

export function NoticeDetailPanel({
  item,
  services,
  state,
  actor,
  lang,
  onClose,
  onOpenOpsRef,
  onCommand,
}: {
  item: ServiceNoticeFixture;
  services: { id: string; name: { en: string; fr: string } }[];
  state: DemoState;
  actor: PersonaId;
  lang: Language;
  onClose: () => void;
  onOpenOpsRef: (tab: 'incidents', ref: string) => void;
  onCommand: (command: OperatorCommand) => boolean;
}) {
  const canManage = canOperate(state, actor, 'configuration.manage');
  const [reason, setReason] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const serviceName = (() => {
    const svc = services.find((s) => s.id === item.affectedServiceId);
    return svc ? tr(lang, svc.name.en, svc.name.fr) : item.affectedServiceId;
  })();

  const transition = (status: ServiceNoticeStatus) => {
    if (onCommand({ kind: 'opsNoticeUpdate', ref: item.ref, status, reason })) {
      setReason('');
    }
  };

  return (
    <section className={panelCls} data-testid="ops-notice-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={tinyCls}>{item.ref} · {item.type} · {serviceName}</p>
          <h3 className="text-lg font-semibold text-[#101820]">{tr(lang, item.title.en, item.title.fr)}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={item.status === 'published' ? 'warn' : item.status === 'scheduled' ? 'neutral' : item.status === 'withdrawn' ? 'neutral' : 'ok'}>
            {tr(lang, NOTICE_STATUS_LABEL[item.status][0], NOTICE_STATUS_LABEL[item.status][1])}
          </StatusBadge>
          <button type="button" className={btnSecondaryCls} onClick={() => setPreviewOpen((v) => !v)}>
            {previewOpen ? tr(lang, 'Hide preview', 'Masquer l’aperçu') : tr(lang, 'Preview', 'Aperçu')}
          </button>
          <button type="button" className={btnSecondaryCls} onClick={onClose}>
            {tr(lang, 'Close', 'Fermer')}
          </button>
        </div>
      </div>

      <p className={`mt-1 ${tinyCls}`}>
        {tr(lang, 'Audience:', 'Public :')} {tr(lang, item.audience.en, item.audience.fr)} · {tr(lang, 'Updated:', 'Mis à jour :')} {item.updatedAt}
      </p>

      {previewOpen ? (
        <div className="mt-3 rounded border border-[#176480] bg-[#EEF6FA] p-3" data-testid="ops-notice-preview">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#176480]">
            {tr(lang, 'Simulated customer preview — no external message sent', 'Aperçu client simulé — aucun message externe envoyé')}
          </p>
          <p className="mt-1 font-semibold text-[#101820]">{tr(lang, item.title.en, item.title.fr)}</p>
          <p className="mt-1 text-sm text-[#101820]">{tr(lang, item.message.en, item.message.fr)}</p>
        </div>
      ) : (
        <p className="mt-2 text-sm text-[#101820]">{tr(lang, item.message.en, item.message.fr)}</p>
      )}

      {item.relatedIncidentId && canOperate(state, actor, 'health.view') && (
        <div className="mt-2">
          <button
            type="button"
            className="rounded border border-[#C9DFE8] bg-[#EEF6FA] px-2 py-1 text-xs font-medium text-[#176480] hover:bg-[#E1F0F6]"
            onClick={() => onOpenOpsRef('incidents', item.relatedIncidentId!)}
          >
            {tr(lang, 'Related incident', 'Incident lié')}: {item.relatedIncidentId} ↗
          </button>
        </div>
      )}

      {canManage ? (
        <div className="mt-3 rounded border border-[#D9E0E3] p-3">
          <p className="text-xs font-semibold text-[#101820]">
            {tr(lang, 'Simulated notice lifecycle (no email, SMS or push sent)', 'Cycle de vie simulé (aucun e-mail, SMS ni notification envoyé)')}
          </p>
          <label className="mt-2 block text-xs">
            {tr(lang, 'Audit reason (required)', 'Motif d’audit (requis)')}
            <input
              className={`${inputCls} mt-1 block w-full`}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={tr(lang, 'Reason for simulated state change', 'Motif du changement simulé')}
            />
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {item.status !== 'published' && (
              <button type="button" className={btnCls} disabled={!reason.trim()} onClick={() => transition('published')}>
                {tr(lang, 'Simulate publish', 'Simuler la publication')}
              </button>
            )}
            {item.status === 'draft' && (
              <button type="button" className={btnSecondaryCls} disabled={!reason.trim()} onClick={() => transition('scheduled')}>
                {tr(lang, 'Mark scheduled', 'Planifier')}
              </button>
            )}
            {item.status !== 'withdrawn' && (
              <button type="button" className={btnDangerCls} disabled={!reason.trim()} onClick={() => transition('withdrawn')}>
                {tr(lang, 'Withdraw', 'Retirer')}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-3">
          <Notice tone="neutral">
            {tr(lang, 'Read-only notice. Publishing or withdrawing requires configuration.manage permission.', 'Avis en lecture seule. La publication ou le retrait exige configuration.manage.')}
          </Notice>
        </div>
      )}
    </section>
  );
}

export function NewNoticeDraftForm({
  services,
  incidents,
  lang,
  onCommand,
}: {
  services: { id: string; name: { en: string; fr: string } }[];
  incidents: OpsIncidentRow[];
  lang: Language;
  onCommand: (command: OperatorCommand) => boolean;
}) {
  const [open, setOpen] = useState(false);
  const [noticeType, setNoticeType] = useState<ServiceNoticeType>('update');
  const [title, setTitle] = useState('');
  const [audience, setAudience] = useState('All organisations');
  const [affectedServiceId, setAffectedServiceId] = useState(services[0]?.id ?? 'work-passport');
  const [relatedIncidentId, setRelatedIncidentId] = useState('');
  const [message, setMessage] = useState('');
  const [reason, setReason] = useState('');

  if (!open) {
    return (
      <button type="button" className={btnSecondaryCls} onClick={() => setOpen(true)}>
        + {tr(lang, 'Prepare draft notice', 'Préparer un brouillon d’avis')}
      </button>
    );
  }

  return (
    <div className="mt-3 rounded border border-[#D9E0E3] bg-[#F8FAFB] p-3" data-testid="ops-new-notice-form">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[#101820]">
          {tr(lang, 'New draft service notice (simulated)', 'Nouveau brouillon d’avis (simulé)')}
        </p>
        <button type="button" className={btnSecondaryCls} onClick={() => setOpen(false)}>
          {tr(lang, 'Cancel', 'Annuler')}
        </button>
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <label className="text-xs">
          {tr(lang, 'Type', 'Type')}
          <select className={`${inputCls} mt-1 block w-full`} value={noticeType} onChange={(e) => setNoticeType(e.target.value as ServiceNoticeType)}>
            <option value="disruption">{tr(lang, 'Disruption', 'Perturbation')}</option>
            <option value="maintenance">{tr(lang, 'Scheduled maintenance', 'Maintenance planifiée')}</option>
            <option value="restoration">{tr(lang, 'Restoration', 'Rétablissement')}</option>
            <option value="update">{tr(lang, 'Operational update', 'Mise à jour opérationnelle')}</option>
          </select>
        </label>
        <label className="text-xs">
          {tr(lang, 'Affected service', 'Service affecté')}
          <select className={`${inputCls} mt-1 block w-full`} value={affectedServiceId} onChange={(e) => setAffectedServiceId(e.target.value)}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>{tr(lang, s.name.en, s.name.fr)}</option>
            ))}
          </select>
        </label>
        <label className="text-xs">
          {tr(lang, 'Title', 'Titre')}
          <input className={`${inputCls} mt-1 block w-full`} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="text-xs">
          {tr(lang, 'Audience', 'Public')}
          <input className={`${inputCls} mt-1 block w-full`} value={audience} onChange={(e) => setAudience(e.target.value)} />
        </label>
        <label className="text-xs sm:col-span-2">
          {tr(lang, 'Related incident (optional)', 'Incident lié (facultatif)')}
          <select className={`${inputCls} mt-1 block w-full`} value={relatedIncidentId} onChange={(e) => setRelatedIncidentId(e.target.value)}>
            <option value="">{tr(lang, 'None', 'Aucun')}</option>
            {incidents.map((i) => (
              <option key={i.id} value={i.id}>{i.id} — {lang === 'fr' ? i.titleFr : i.titleEn}</option>
            ))}
          </select>
        </label>
        <label className="text-xs sm:col-span-2">
          {tr(lang, 'Message', 'Message')}
          <textarea className={`${inputCls} mt-1 block min-h-[64px] w-full`} value={message} onChange={(e) => setMessage(e.target.value)} />
        </label>
        <label className="text-xs sm:col-span-2">
          {tr(lang, 'Audit reason (required)', 'Motif d’audit (requis)')}
          <input className={`${inputCls} mt-1 block w-full`} value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
      </div>
      <div className="mt-2">
        <button
          type="button"
          className={btnCls}
          disabled={!title.trim() || !audience.trim() || !message.trim() || !reason.trim()}
          onClick={() => {
            if (
              onCommand({
                kind: 'opsNoticeDraft',
                noticeType,
                title,
                audience,
                affectedServiceId,
                message,
                relatedIncidentId: relatedIncidentId || undefined,
                reason,
              })
            ) {
              setTitle('');
              setMessage('');
              setReason('');
              setOpen(false);
            }
          }}
        >
          {tr(lang, 'Save draft', 'Enregistrer le brouillon')}
        </button>
      </div>
    </div>
  );
}
