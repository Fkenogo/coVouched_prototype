import { reconcileAuthority } from '../domain/orgAuthority';
import { normaliseOrganisationIdentity, normalisePartnerAccessSuspended } from '../domain/organisationIdentity';
import {
  CACHE_PREF_KEY,
  DEMO_STORAGE_KEY,
  DemoState,
  ORG_ADMIN,
  PROTOTYPE_VERSION,
  createInitialDemoState,
  normalisePassportDraft,
  withDemoPassports,
  withSeededTeamEvaluation,
  withoutSavedFileDetails,
} from '../domain';

/**
 * Saved states predate organisation administration. A seeded administrator gains the permission
 * once; an organisation that has any administrator keeps its saved choices.
 */
function withSeededAdministrators(saved: DemoState['institutional'], seed: DemoState['institutional']) {
  if (!saved) return seed;
  if (saved.memberships.some((m) => m.permissions.includes(ORG_ADMIN))) return saved;
  const admins = new Set(seed!.memberships.filter((m) => m.permissions.includes(ORG_ADMIN)).map((m) => m.id));
  return { ...saved, memberships: saved.memberships.map((m) => (admins.has(m.id) ? { ...m, permissions: [...m.permissions, ORG_ADMIN] } : m)) };
}

/** Saved copies of seeded confirmations take the field scope the seed now records. */
function withSeededScope(saved: DemoState, seed: DemoState): DemoState {
  const scope = new Map(seed.attestations.map((a) => [a.id, a.confirmedFields]));
  return { ...saved, attestations: saved.attestations.map((a) => (a.confirmedFields || !scope.get(a.id) ? a : { ...a, confirmedFields: scope.get(a.id) })) };
}

/** Raised whenever the rules change in a way older saved data cannot be read under. */
export const DATA_REVISION = 'cou-op-align-002-pre-001';

/** The saved text when it predates the current rules. It is left exactly as it is until the reader resets. */
export function staleSave(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as { schemaVersion?: string; dataRevision?: string };
    return saved.schemaVersion === PROTOTYPE_VERSION && saved.dataRevision === DATA_REVISION ? null : raw;
  } catch {
    return raw;
  }
}

export function readStaleSave(): string | null {
  try {
    return staleSave(window.localStorage.getItem(DEMO_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function loadDemoState(): DemoState {
  const seed = createInitialDemoState();
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return seed;
    const parsed = JSON.parse(raw) as Partial<DemoState>;
    // Reset stale prototype revisions cleanly while retaining UI preferences
    if (parsed.schemaVersion !== PROTOTYPE_VERSION) {
      return {
        ...seed,
        language: parsed.language === 'fr' ? 'fr' : seed.language,
        fontPreset:
          parsed.fontPreset === 'geist' ||
          parsed.fontPreset === 'bricolage-inter' ||
          parsed.fontPreset === 'instrument-ibm'
            ? parsed.fontPreset
            : seed.fontPreset,
        offlineCachingEnabled:
          typeof parsed.offlineCachingEnabled === 'boolean'
            ? parsed.offlineCachingEnabled
            : seed.offlineCachingEnabled,
      };
    }

    // COU-OP-TRUST-001 added one synthetic claim; saved demos receive it without a reset.
    const savedOrgs = parsed.organisations ?? seed.organisations;
    const addedOrgs = seed.organisations.filter((o) => o.id === 'org-tanganyika' && !savedOrgs.some((s) => s.id === o.id));

    const normalisedOrgs = normaliseOrganisationIdentity(
      [...savedOrgs, ...addedOrgs].map((org) => {
        const seedOrg = seed.organisations.find((s) => s.id === org.id);
        return {
          ...org,
          representatives: (org.representatives ?? []).map((rep) => {
            const seedRep = seedOrg?.representatives.find((sr) => sr.personId === rep.personId);
            return {
              ...rep,
              canVerifyRecords: rep.canVerifyRecords ?? seedRep?.canVerifyRecords ?? false,
              canIssueOffers: rep.canIssueOffers ?? seedRep?.canIssueOffers ?? false,
              canManageRepresentatives:
                rep.canManageRepresentatives ?? seedRep?.canManageRepresentatives ?? false,
            };
          }),
        };
      }),
      seed.organisations
    );

    const normalisedOperatorOps = parsed.operatorOps?.extended
      ? {
          ...parsed.operatorOps,
          extended: {
            ...parsed.operatorOps.extended,
            partnerAccessSuspended: normalisePartnerAccessSuspended(
              parsed.operatorOps.extended.partnerAccessSuspended ?? [],
              normalisedOrgs
            ),
          },
        }
      : parsed.operatorOps;

    return withoutSavedFileDetails(reconcileAuthority(withSeededScope(withSeededTeamEvaluation(withDemoPassports({
      ...seed,
      ...parsed,
      passportDraft: parsed.passportDraft ? normalisePassportDraft(parsed.passportDraft) : undefined,
      // Without this, a saved state would take the fresh seed's permissions for its own.
      evaluationPermissions: parsed.evaluationPermissions,
      people: parsed.people ? { ...seed.people, ...parsed.people } : seed.people,
      partnerShortlists: parsed.partnerShortlists ?? seed.partnerShortlists,
      institutional: withSeededAdministrators(parsed.institutional, seed.institutional),
      organisations: normalisedOrgs,
      operatorOps: normalisedOperatorOps ?? seed.operatorOps,
    })), seed)));
  } catch {
    return seed;
  }
}

export function saveDemoState(state: DemoState): void {
  try {
    window.localStorage.setItem(
      DEMO_STORAGE_KEY,
      JSON.stringify({ ...state, schemaVersion: PROTOTYPE_VERSION, dataRevision: DATA_REVISION })
    );
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export function resetDemoStorageOnly(): DemoState {
  const fresh = createInitialDemoState();
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify({ ...fresh, schemaVersion: PROTOTYPE_VERSION, dataRevision: DATA_REVISION }));
  } catch {
    // Ignore
  }
  return fresh;
}

export function loadOfflineCachePref(): boolean {
  try {
    const raw = window.localStorage.getItem(CACHE_PREF_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function saveOfflineCachePref(enabled: boolean): void {
  try {
    window.localStorage.setItem(CACHE_PREF_KEY, String(enabled));
  } catch {
    // Ignore
  }
}
