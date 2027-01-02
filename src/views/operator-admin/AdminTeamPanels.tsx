// COU-OP-ADM-001: Operator team detail, simulated invitation flow, and Suspend/Restore sheets.
import { useState } from 'react';
import type { DemoState, Language, PersonaId } from '../../domain/types';
import { canOperate, type OperatorCommand } from '../../domain/operator';
import {
  ALL_OPERATOR_PERMISSIONS,
  OPERATOR_PERMISSION_GROUPS,
  ROLE_PERMISSIONS,
  operatorPermissions,
  type OperatorPermission,
  type StaffInvitation,
  type StaffRole,
} from '../../domain/operatorExtended';
import {
  ADMIN_ROLE_DESCRIPTIONS,
  ADMIN_ROLE_LABELS,
  projectAdminAuditEntries,
  type AdminOperatorRowDTO,
} from '../../domain/operatorAdmin';
import {
  ConfirmCheckbox,
  L as tr,
  Notice,
  StatusBadge,
  btnCls,
  btnDangerCls,
  btnSecondaryCls,
  inputCls,
  mutedCls,
  panelCls,
  tinyCls,
} from '../OperatorShared';

export const AREA_LABELS: Record<string, [string, string]> = {
  overview: ['Overview', 'Vue générale'],
  accounts: ['Platform accounts', 'Comptes plateforme'],
  operators: ['Operator directory', 'Annuaire opérateurs'],
  organisations: ['Organisations', 'Organisations'],
  partners: ['Partners', 'Partenaires'],
  onboarding: ['Onboarding', 'Intégration'],
  analytics: ['Analytics', 'Analyses'],
  evaluations: ['Evaluations (metadata)', 'Évaluations (métadonnées)'],
  support: ['Support', 'Assistance'],
  commercial: ['Commercial', 'Commercial'],
  health: ['Health & release', 'Santé et version'],
  audit: ['Audit', 'Audit'],
  configuration: ['Configuration', 'Configuration'],
};

export const PERMISSION_LABELS: Record<OperatorPermission, [string, string]> = {
  'overview.view': ['View overview', 'Voir la vue générale'],
  'accounts.view': ['View platform accounts', 'Voir les comptes plateforme'],
  'accounts.suspend': ['Suspend and restore accounts', 'Suspendre et rétablir des comptes'],
  'operators.view': ['View operator directory', 'Voir l’annuaire opérateurs'],
  'operators.manage': ['Manage operator roles and permissions', 'Gérer rôles et autorisations opérateur'],
  'organisations.view': ['View organisations', 'Voir les organisations'],
  'organisations.review': ['Review organisation claims', 'Examiner les demandes d’organisation'],
  'organisations.authority': ['Manage representative authority', 'Gérer l’autorité des représentants'],
  'partners.view': ['View partners', 'Voir les partenaires'],
  'partners.access': ['Manage partner operational access', 'Gérer l’accès opérationnel partenaire'],
  'onboarding.view': ['View onboarding readiness', 'Voir l’état de l’intégration'],
  'onboarding.assist': ['Create assisted onboarding cases', 'Créer des dossiers d’aide à l’intégration'],
  'analytics.view': ['View synthetic analytics', 'Voir les analyses synthétiques'],
  'evaluations.view': ['View evaluation metadata', 'Voir les métadonnées d’évaluation'],
  'evaluations.flag': ['Flag evaluations for review', 'Signaler des évaluations pour revue'],
  'support.view': ['View support cases', 'Voir les dossiers d’assistance'],
  'support.manage': ['Manage support cases', 'Gérer les dossiers d’assistance'],
  'commercial.view': ['View commercial proposals', 'Voir les propositions commerciales'],
  'commercial.propose': ['Edit service proposals', 'Modifier les propositions de service'],
  'commercial.decide': ['Decide commercial requests', 'Décider des demandes commerciales'],
  'health.view': ['View health and release', 'Voir la santé et la version'],
  'health.manage': ['Update incidents and simulate release', 'Mettre à jour les incidents et simuler la version'],
  'audit.view': ['View audit history', 'Voir le journal d’audit'],
  'configuration.view': ['View configuration', 'Voir la configuration'],
  'configuration.manage': ['Change configuration', 'Modifier la configuration'],
};

export function AdminInviteOperatorPanel({
  state,
  actor,
  lang,
  onCommand,
  onClose,
}: {
  state: DemoState;
  actor: PersonaId;
  lang: Language;
  onCommand: (command: OperatorCommand) => boolean;
  onClose: () => void;
}) {
  const roleKeys = Object.keys(ROLE_PERMISSIONS) as StaffRole[];
  const [displayName, setDisplayName] = useState('');
  const [syntheticEmail, setSyntheticEmail] = useState('');
  const [role, setRole] = useState<StaffRole>('support');
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const actorPerms = operatorPermissions(state, actor);
  const selectedPerms = ROLE_PERMISSIONS[role];
  const unheldPerms = selectedPerms.filter((p) => !actorPerms.includes(p));
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(syntheticEmail.trim());
  const canSubmit =
    Boolean(displayName.trim()) &&
    validEmail &&
    Boolean(reason.trim()) &&
    confirmed &&
    unheldPerms.length === 0;

  const submit = () => {
    const ok = onCommand({
      kind: 'staffInvite',
      displayName: displayName.trim(),
      syntheticEmail: syntheticEmail.trim(),
      role,
      permissions: [...selectedPerms],
      reason: reason.trim(),
    });
    if (ok) {
      onClose();
    }
  };

  return (
    <section
      className="space-y-4 rounded-lg border border-[#176480]/40 bg-white p-4 sm:p-5"
      data-testid="admin-invite-panel"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#101820]">
            {tr(lang, 'Invite internal operator (simulated)', 'Inviter un opérateur interne (simulé)')}
          </h3>
          <p className={`mt-1 ${mutedCls}`}>
            {tr(
              lang,
              'Demonstrates the bounded internal invitation flow without sending emails or provisioning real accounts.',
              'Illustre le flux d’invitation interne encadré sans envoi d’e-mail ni création de compte réel.'
            )}
          </p>
        </div>
        <button type="button" className={btnSecondaryCls} onClick={onClose}>
          {tr(lang, 'Cancel', 'Annuler')}
        </button>
      </div>

      <Notice tone="warn">
        <strong>{tr(lang, 'Simulation notice:', 'Avis de simulation :')}</strong>{' '}
        {tr(
          lang,
          'No email is sent. No real identity is provisioned. No credentials are created. No production access is granted. Pending invitations cannot sign in, do not count as active operators or administrators, and cannot be assigned support cases.',
          'Aucun e-mail n’est envoyé. Aucune identité réelle n’est provisionnée. Aucun identifiant n’est créé. Aucun accès de production n’est accordé. Les invitations en attente ne permettent aucune connexion et ne comptent pas comme opérateurs actifs.'
        )}
      </Notice>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-medium text-[#101820]">
            {tr(lang, 'Display name (required)', 'Nom affiché (requis)')}
          </span>
          <input
            className={`${inputCls} mt-1 block w-full`}
            placeholder={tr(lang, 'e.g. Claire Uwimana', 'ex. Claire Uwimana')}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="font-medium text-[#101820]">
            {tr(lang, 'Synthetic work email (required)', 'E-mail professionnel synthétique (requis)')}
          </span>
          <input
            type="email"
            className={`${inputCls} mt-1 block w-full`}
            placeholder="claire.uwimana@demo.covouched.invalid"
            value={syntheticEmail}
            onChange={(e) => setSyntheticEmail(e.target.value)}
          />
        </label>
      </div>

      <label className="block text-sm">
        <span className="font-medium text-[#101820]">
          {tr(lang, 'Role template', 'Modèle de rôle')}
        </span>
        <select
          className={`${inputCls} mt-1 block w-full max-w-sm`}
          value={role}
          onChange={(e) => setRole(e.target.value as StaffRole)}
        >
          {roleKeys.map((r) => (
            <option key={r} value={r}>
              {tr(lang, ADMIN_ROLE_LABELS[r].en, ADMIN_ROLE_LABELS[r].fr)} ({ROLE_PERMISSIONS[r].length}{' '}
              {tr(lang, 'permissions', 'autorisations')})
            </option>
          ))}
        </select>
      </label>

      <div className="rounded border border-[#D9E0E3] bg-[#F8FAFB] p-3">
        <p className="text-xs font-semibold text-[#101820]">
          {tr(lang, 'Assigned responsibilities & template permissions', 'Responsabilités et autorisations du modèle')}
        </p>
        <p className={`mt-1 ${tinyCls}`}>
          {tr(lang, ADMIN_ROLE_DESCRIPTIONS[role].en, ADMIN_ROLE_DESCRIPTIONS[role].fr)}
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          {selectedPerms.map((p) => (
            <span
              key={p}
              className="rounded bg-white px-1.5 py-0.5 text-[11px] text-[#176480] ring-1 ring-[#D9E0E3]"
            >
              {p}
            </span>
          ))}
        </div>
        {unheldPerms.length > 0 && (
          <p className="mt-2 text-xs font-medium text-[#B42318]">
            {tr(
              lang,
              'Anti-escalation guard: you cannot invite with permissions you do not hold.',
              'Garde anti-élévation : vous ne pouvez pas inviter avec des autorisations que vous ne détenez pas.'
            )}
          </p>
        )}
      </div>

      <label className="block text-sm">
        <span className="font-medium text-[#101820]">
          {tr(lang, 'Administrative reason (required)', 'Motif administratif (requis)')}
        </span>
        <input
          className={`${inputCls} mt-1 block w-full`}
          placeholder={tr(lang, 'Explain why this operator is being invited', 'Expliquez le motif de cette invitation')}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>

      <ConfirmCheckbox
        checked={confirmed}
        onChange={setConfirmed}
        label={tr(
          lang,
          'I confirm this simulated invitation creates a pending demo record only — no email or access is issued.',
          'Je confirme que cette invitation simulée crée uniquement un enregistrement démo en attente — sans e-mail ni accès.'
        )}
      />

      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnCls} disabled={!canSubmit} onClick={submit}>
          {tr(lang, 'Confirm simulated invitation', 'Confirmer l’invitation simulée')}
        </button>
        <button type="button" className={btnSecondaryCls} onClick={onClose}>
          {tr(lang, 'Cancel', 'Annuler')}
        </button>
      </div>
    </section>
  );
}

export function AdminInvitationDetail({
  invitation,
  state,
  lang,
  onBack,
}: {
  invitation: StaffInvitation;
  state: DemoState;
  lang: Language;
  onBack: () => void;
}) {
  const inviterName = state.people[invitation.invitedBy]?.fullName ?? invitation.invitedBy;
  return (
    <section className={panelCls} data-testid="admin-invitation-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <button type="button" className="text-xs font-medium text-[#176480] hover:underline" onClick={onBack}>
            ← {tr(lang, 'Back to operator team', 'Retour à l’équipe opérateur')}
          </button>
          <h3 className="mt-1 text-lg font-semibold text-[#101820]">{invitation.displayName}</h3>
          <p className="text-sm text-[#52616B]">
            {invitation.syntheticEmail} · {invitation.id}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge tone="warn">{tr(lang, 'Pending invitation', 'Invitation en attente')}</StatusBadge>
          <StatusBadge tone="neutral">
            {tr(lang, ADMIN_ROLE_LABELS[invitation.role].en, ADMIN_ROLE_LABELS[invitation.role].fr)}
          </StatusBadge>
        </div>
      </div>

      <div className="mt-3">
        <Notice tone="warn">
          {tr(
            lang,
            'Simulated pending invitation. No email was sent, no real identity or credentials exist, and zero permissions are active. It does not count as an active operator or administrator and cannot be assigned support cases.',
            'Invitation simulée en attente. Aucun e-mail envoyé, aucune identité ni identifiant réel, aucune autorisation active. Ne compte pas comme opérateur ou administrateur actif.'
          )}
        </Notice>
      </div>

      <dl className="mt-3 grid gap-2 text-xs text-[#52616B] sm:grid-cols-2">
        <div>
          <dt className="font-medium text-[#101820]">{tr(lang, 'Invited by', 'Invité par')}</dt>
          <dd>{inviterName}</dd>
        </div>
        <div>
          <dt className="font-medium text-[#101820]">{tr(lang, 'Recorded date', 'Date d’enregistrement')}</dt>
          <dd>{invitation.invitedAt}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="font-medium text-[#101820]">{tr(lang, 'Administrative reason', 'Motif administratif')}</dt>
          <dd>{invitation.reason}</dd>
        </div>
      </dl>

      <div className="mt-4">
        <p className="text-xs font-semibold text-[#101820]">
          {tr(lang, 'Proposed role template permissions (inactive)', 'Autorisations proposées du modèle (inactives)')}
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {invitation.permissions.map((p) => (
            <span
              key={p}
              className="rounded bg-[#F8FAFB] px-1.5 py-0.5 text-[11px] text-[#52616B] ring-1 ring-[#D9E0E3]"
            >
              {p}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AdminOperatorDetail({
  operator,
  state,
  actor,
  lang,
  onCommand,
  onBack,
}: {
  operator: AdminOperatorRowDTO;
  state: DemoState;
  actor: PersonaId;
  lang: Language;
  onCommand: (command: OperatorCommand) => boolean;
  onBack: () => void;
}) {
  const canManage = canOperate(state, actor, 'operators.manage');
  const editable = canManage && !operator.isSelf;
  const actorPerms = operatorPermissions(state, actor);
  const roleKeys = Object.keys(ROLE_PERMISSIONS) as StaffRole[];

  const [roleDraft, setRoleDraft] = useState<StaffRole>(operator.role);
  const [permsDraft, setPermsDraft] = useState<OperatorPermission[]>([...operator.permissions]);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const [statusSheetOpen, setStatusSheetOpen] = useState(false);
  const [statusReason, setStatusReason] = useState('');
  const [statusConfirmed, setStatusConfirmed] = useState(false);

  const permsChanged =
    roleDraft !== operator.role ||
    permsDraft.length !== operator.permissions.length ||
    operator.permissions.some((p) => !permsDraft.includes(p));

  const canViewAudit = canOperate(state, actor, 'audit.view');
  const operatorHistory = canViewAudit
    ? projectAdminAuditEntries(state, actor)
        .filter((e) => !e.redacted && (e.target === operator.id || e.actorId === operator.id))
        .slice(0, 6)
    : [];

  const togglePermission = (permission: OperatorPermission) => {
    setPermsDraft((prev) =>
      prev.includes(permission) ? prev.filter((p) => p !== permission) : [...prev, permission]
    );
  };

  const savePermissions = () => {
    const ordered = ALL_OPERATOR_PERMISSIONS.filter((p) => permsDraft.includes(p));
    const ok = onCommand({
      kind: 'staff',
      id: operator.id,
      role: roleDraft,
      enabled: operator.enabled,
      permissions: ordered,
      reason: reason.trim(),
    });
    if (ok) {
      setReason('');
      setConfirmed(false);
    }
  };

  const applyStatusChange = () => {
    const ok = onCommand({
      kind: 'staff',
      id: operator.id,
      role: operator.role,
      enabled: !operator.enabled,
      permissions: [...operator.permissions],
      reason: statusReason.trim(),
    });
    if (ok) {
      setStatusSheetOpen(false);
      setStatusReason('');
      setStatusConfirmed(false);
    }
  };

  return (
    <section className={panelCls} data-testid="admin-operator-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <button type="button" className="text-xs font-medium text-[#176480] hover:underline" onClick={onBack}>
            ← {tr(lang, 'Back to operator team', 'Retour à l’équipe opérateur')}
          </button>
          <h3 className="mt-1 text-xl font-semibold text-[#101820]">{operator.displayName}</h3>
          <p className="text-sm text-[#52616B]">
            {tr(lang, operator.headlineEn, operator.headlineFr)} · {operator.id}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge tone={operator.enabled ? 'ok' : 'danger'}>
            {operator.enabled ? tr(lang, 'Active', 'Actif') : tr(lang, 'Suspended', 'Suspendu')}
          </StatusBadge>
          <StatusBadge tone="neutral">
            {tr(lang, ADMIN_ROLE_LABELS[operator.role].en, ADMIN_ROLE_LABELS[operator.role].fr)}
          </StatusBadge>
          {operator.isTemplateMatch ? (
            <StatusBadge tone="neutral">{tr(lang, 'Role template', 'Modèle de rôle')}</StatusBadge>
          ) : (
            <StatusBadge tone="warn">
              {tr(lang, 'Delegated access exception', 'Exception d’accès délégué')}
            </StatusBadge>
          )}
        </div>
      </div>

      {operator.updatedAt && (
        <p className={`mt-2 ${tinyCls}`}>
          {tr(lang, 'Last updated', 'Dernière mise à jour')}: {operator.updatedAt}
        </p>
      )}

      {operator.isSelf && (
        <div className="mt-3">
          <Notice tone="warn">
            {tr(
              lang,
              'Self-modification protection: you cannot change your own role, status or permissions. Another authorised administrator must perform this change.',
              'Protection contre l’auto-modification : vous ne pouvez pas modifier votre propre rôle, statut ou autorisations. Un autre administrateur autorisé doit effectuer ce changement.'
            )}
          </Notice>
        </div>
      )}
      {operator.isLastAdmin && (
        <div className="mt-3">
          <Notice tone="warn">
            {tr(
              lang,
              'Last administrator protection: this is the only enabled operator holding operator-management access. It cannot be suspended or have that permission removed.',
              'Protection du dernier administrateur : c’est le seul opérateur actif disposant de la gestion des opérateurs. Il ne peut être suspendu ni privé de cette autorisation.'
            )}
          </Notice>
        </div>
      )}
      {!canManage && !operator.isSelf && (
        <div className="mt-3">
          <Notice tone="neutral">
            {tr(
              lang,
              'Read-only operator detail. Managing access or suspending operators requires operators.manage permission.',
              'Détail opérateur en lecture seule. La gestion des accès ou la suspension requiert l’autorisation operators.manage.'
            )}
          </Notice>
        </div>
      )}

      {/* Dedicated Suspend / Restore action sheet (D-A05) */}
      <div className="mt-4 rounded border border-[#D9E0E3] bg-[#F8FAFB] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-[#101820]">
              {tr(lang, 'Internal operator access status', 'Statut d’accès de l’opérateur interne')}
            </h4>
            <p className={`mt-0.5 ${tinyCls}`}>
              {tr(
                lang,
                'Distinct from customer account suspension and partner operational access restrictions.',
                'Distinct de la suspension de compte client et des restrictions d’accès partenaire.'
              )}
            </p>
          </div>
          {canManage && !statusSheetOpen && (
            <button
              type="button"
              className={operator.enabled ? btnDangerCls : btnCls}
              disabled={operator.isSelf || (operator.enabled && operator.isLastAdmin)}
              onClick={() => setStatusSheetOpen(true)}
            >
              {operator.enabled
                ? tr(lang, 'Suspend operator…', 'Suspendre l’opérateur…')
                : tr(lang, 'Restore operator…', 'Rétablir l’opérateur…')}
            </button>
          )}
        </div>

        {statusSheetOpen && (
          <div
            className="mt-3 space-y-2.5 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3"
            data-testid="admin-status-sheet"
          >
            <p className="text-sm font-semibold text-[#8A4B00]">
              {operator.enabled
                ? tr(lang, `Suspend internal operator access for ${operator.displayName}`, `Suspendre l’accès interne de ${operator.displayName}`)
                : tr(lang, `Restore internal operator access for ${operator.displayName}`, `Rétablir l’accès interne de ${operator.displayName}`)}
            </p>
            <div className="grid gap-2 text-xs sm:grid-cols-2">
              <div className="rounded bg-white p-2 ring-1 ring-[#F2D3A8]">
                <span className="block text-[#52616B]">{tr(lang, 'Current status', 'Statut actuel')}</span>
                <strong className="text-[#101820]">
                  {operator.enabled ? tr(lang, 'Active', 'Actif') : tr(lang, 'Suspended', 'Suspendu')}
                </strong>
              </div>
              <div className="rounded bg-white p-2 ring-1 ring-[#F2D3A8]">
                <span className="block text-[#52616B]">{tr(lang, 'Proposed status', 'Statut proposé')}</span>
                <strong className="text-[#101820]">
                  {operator.enabled ? tr(lang, 'Suspended', 'Suspendu') : tr(lang, 'Active', 'Actif')}
                </strong>
              </div>
            </div>
            <p className="text-xs text-[#8A4B00]">
              <strong>{tr(lang, 'Impact:', 'Impact :')}</strong>{' '}
              {operator.enabled
                ? tr(
                    lang,
                    'Blocks this operator’s simulated console access immediately. Historical audit entries and support case assignment history remain intact. Customer accounts and partner access are unaffected.',
                    'Bloque immédiatement l’accès simulé de cet opérateur à la console. L’historique d’audit et les assignations de dossiers restent intacts. Les comptes clients et partenaires ne sont pas affectés.'
                  )
                : tr(
                    lang,
                    'Restores simulated console access with the operator’s existing role and permissions. Recorded in the canonical audit trail.',
                    'Rétablit l’accès simulé à la console avec le rôle et les autorisations existants. Enregistré dans le journal d’audit.'
                  )}
            </p>
            <label className="block text-sm">
              <span className="font-medium text-[#101820]">
                {tr(lang, 'Reason (required, recorded in audit)', 'Motif (requis, enregistré dans l’audit)')}
              </span>
              <input
                className={`${inputCls} mt-1 block w-full bg-white`}
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
              />
            </label>
            <ConfirmCheckbox
              checked={statusConfirmed}
              onChange={setStatusConfirmed}
              label={tr(
                lang,
                'I confirm this internal operator access status change.',
                'Je confirme ce changement de statut d’accès opérateur interne.'
              )}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={operator.enabled ? btnDangerCls : btnCls}
                disabled={!statusReason.trim() || !statusConfirmed}
                onClick={applyStatusChange}
              >
                {operator.enabled
                  ? tr(lang, 'Confirm suspension', 'Confirmer la suspension')
                  : tr(lang, 'Confirm restoration', 'Confirmer le rétablissement')}
              </button>
              <button
                type="button"
                className={btnSecondaryCls}
                onClick={() => {
                  setStatusSheetOpen(false);
                  setStatusReason('');
                  setStatusConfirmed(false);
                }}
              >
                {tr(lang, 'Cancel', 'Annuler')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Role & effective permissions management */}
      <div className="mt-5 space-y-3 border-t border-[#E6ECEF] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-[#101820]">
              {tr(lang, 'Assigned role & effective permissions', 'Rôle attribué et autorisations effectives')}
            </h4>
            <p className={tinyCls}>
              {operator.permissions.length} / {ALL_OPERATOR_PERMISSIONS.length}{' '}
              {tr(lang, 'permissions active', 'autorisations actives')}
              {!operator.isTemplateMatch &&
                ` · +${operator.addedPermissions.length} / -${operator.removedPermissions.length} ${tr(
                  lang,
                  'vs role template',
                  'vs modèle de rôle'
                )}`}
            </p>
          </div>
          <label className="text-xs font-medium text-[#101820]">
            {tr(lang, 'Role template', 'Modèle de rôle')}:{' '}
            <select
              className={`${inputCls} ml-1`}
              value={roleDraft}
              disabled={!editable}
              onChange={(e) => {
                const nextRole = e.target.value as StaffRole;
                setRoleDraft(nextRole);
                setPermsDraft([...ROLE_PERMISSIONS[nextRole]]);
              }}
            >
              {roleKeys.map((r) => (
                <option key={r} value={r}>
                  {tr(lang, ADMIN_ROLE_LABELS[r].en, ADMIN_ROLE_LABELS[r].fr)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-2 md:grid-cols-2">
          {OPERATOR_PERMISSION_GROUPS.map((group) => (
            <fieldset key={group.area} className="rounded border border-[#D9E0E3] p-2.5">
              <legend className="px-1 text-xs font-semibold text-[#101820]">
                {tr(lang, ...(AREA_LABELS[group.area] ?? [group.area, group.area]))}
              </legend>
              <div className="space-y-1.5">
                {group.read.map((permission) => (
                  <label key={permission} className="flex items-start gap-2 text-xs">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4"
                      checked={permsDraft.includes(permission)}
                      disabled={!editable || !actorPerms.includes(permission)}
                      onChange={() => togglePermission(permission)}
                    />
                    <span>
                      <span className="font-medium text-[#176480]">{tr(lang, 'Read', 'Lecture')}</span> ·{' '}
                      {tr(lang, ...PERMISSION_LABELS[permission])}
                    </span>
                  </label>
                ))}
                {group.action.map((permission) => (
                  <label key={permission} className="flex items-start gap-2 text-xs">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4"
                      checked={permsDraft.includes(permission)}
                      disabled={!editable || !actorPerms.includes(permission)}
                      onChange={() => togglePermission(permission)}
                    />
                    <span>
                      <span className="font-medium text-[#8A4B00]">{tr(lang, 'Action', 'Action')}</span> ·{' '}
                      {tr(lang, ...PERMISSION_LABELS[permission])}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>

        {editable && (
          <div className="space-y-2 rounded border border-[#D9E0E3] p-3">
            <label className="block text-sm">
              {tr(lang, 'Permission change reason (required)', 'Motif du changement d’autorisation (requis)')}
              <input
                className={`${inputCls} mt-1 block w-full`}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <ConfirmCheckbox
              checked={confirmed}
              onChange={setConfirmed}
              label={tr(
                lang,
                'I confirm this operator access change.',
                'Je confirme cette modification d’accès opérateur.'
              )}
            />
            <button
              type="button"
              className={btnCls}
              disabled={!reason.trim() || !confirmed || !permsChanged}
              onClick={savePermissions}
            >
              {tr(lang, 'Save operator permissions', 'Enregistrer les autorisations')}
            </button>
            {!permsChanged && (
              <p className={tinyCls}>
                {tr(lang, 'No permission change is pending.', 'Aucun changement d’autorisation en attente.')}
              </p>
            )}
          </div>
        )}
      </div>

      {operatorHistory.length > 0 && (
        <div className="mt-5 border-t border-[#E6ECEF] pt-4">
          <h4 className="text-sm font-semibold text-[#101820]">
            {tr(lang, 'Recent administrative activity', 'Activité administrative récente')}
          </h4>
          <ul className="mt-2 space-y-1.5 text-xs text-[#52616B]">
            {operatorHistory.map((e) => (
              <li key={e.id} className="rounded border border-[#E6ECEF] p-2">
                <strong className="text-[#101820]">{e.action}</strong> · {e.date} {e.time} · {e.reason}
                {e.detail && <span className="mt-0.5 block">{e.detail}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
