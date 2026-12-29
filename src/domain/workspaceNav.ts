import type { WorkspaceMode } from './types';

/** Shared organization workspace navigation. Grouping only: it grants no access of its own. */
export type HubPage = 'overview' | 'organization' | 'workspace' | 'billing';
export type NavSectionId = 'overview' | 'evaluations' | 'organization' | 'workspace' | 'billing' | 'assignments' | 'discover' | 'saved' | 'enquiries' | 'talent' | 'clients' | 'verification' | 'records' | 'graduates' | 'partnerships' | 'opportunities';

/** `id` is `page:<HubPage>` for a shared page, otherwise a tab of the workspace's own view. */
export interface NavEntry {
  id: string;
  en: string;
  fr: string;
}

export interface NavSection {
  id: NavSectionId;
  en: string;
  fr: string;
  entries: NavEntry[];
}

export interface WorkspaceNav {
  sections: NavSection[];
  /** Existing functions specific to one workspace type, listed below the shared destinations. */
  tools: NavEntry[];
}

const entry = (id: string, en: string, fr: string): NavEntry => ({ id, en, fr });
const section = (id: NavSectionId, en: string, fr: string, ...entries: NavEntry[]): NavSection => ({ id, en, fr, entries });

const overview = (id = 'page:overview') =>
  section('overview', 'Overview', 'Vue d’ensemble', entry(id, 'Overview', 'Vue d’ensemble'));
const evaluations = (...entries: NavEntry[]) => section('evaluations', 'Evaluations', 'Évaluations', ...entries);
const organization = (...entries: NavEntry[]) => section('organization', 'Organization', 'Organisation', ...entries);
const profile = () => entry('page:organization', 'Profile and members', 'Profil et membres');
const settingsAndBilling = (): NavSection[] => [
  section('workspace', 'Workspace settings', 'Paramètres de l’espace', entry('page:workspace', 'Workspace settings', 'Paramètres de l’espace')),
  section('billing', 'Usage and billing', 'Utilisation et facturation', entry('page:billing', 'Usage and billing', 'Utilisation et facturation')),
];
const partnerships = entry('partnerships', 'Partnerships', 'Partenariats');
const directory = entry('directory', 'Organisation directory', 'Annuaire des organisations');
const reports = entry('reports', 'Reports and analytics', 'Rapports et analytique');

export function workspaceNav(input: {
  mode: WorkspaceMode;
  orgId?: string;
  /** False for the legacy organisation representative, who has no institutional membership. */
  member: boolean;
  /** A consulting firm with the bidder workspace. */
  bidderFirm?: boolean;
  /** An ordinary employer organisation. */
  employer?: boolean;
}): WorkspaceNav {
  const { mode, member } = input;
  const admin = member ? settingsAndBilling() : [];
  const own = member ? [profile()] : [];

  if (mode === 'organisation' && input.employer) {
    const own = (id: NavSectionId, en: string, fr: string) => section(id, en, fr, entry(id, en, fr));
    const org = section('organization', 'Organisation', 'Organisation', entry('page:organization', 'Organisation', 'Organisation'));
    const verification = own('verification', 'Verification requests', 'Demandes de vérification');
    // A representative without a membership gets the same shell, with only what their authority covers.
    if (!member) return { sections: [overview(), verification, org], tools: [] };
    return {
      sections: [
        overview(), verification, own('opportunities', 'Opportunities', 'Opportunités'), own('assignments', 'Recruitment', 'Recrutement'), own('discover', 'Discover', 'Découvrir'),
        own('saved', 'Saved Work Passports', 'Passeports enregistrés'), own('enquiries', 'Enquiries', 'Demandes'), org, ...settingsAndBilling(),
      ],
      tools: [],
    };
  }

  if (mode === 'organisation' && !member) {
    return {
      sections: [
        overview('overview'),
        organization(entry('settings', 'Profile and verification', 'Profil et vérification'), directory),
      ],
      tools: [
        entry('requests', 'Verification requests', 'Demandes de vérification'),
        entry('offers', 'Record offers', 'Offres de dossiers'),
      ],
    };
  }
  if (mode === 'organisation' && input.bidderFirm) {
    const own = (id: NavSectionId, en: string, fr: string) => section(id, en, fr, entry(id, en, fr));
    return {
      sections: [
        overview(),
        own('assignments', 'Assignments & bids', 'Missions et offres'),
        own('discover', 'Discover', 'Découvrir'),
        own('saved', 'Saved Work Passports', 'Passeports enregistrés'),
        own('enquiries', 'Enquiries', 'Demandes'),
        section('organization', 'Organisation', 'Organisation', entry('page:organization', 'Profile and members', 'Profil et membres')),
        ...settingsAndBilling(),
      ],
      tools: [],
    };
  }
  if (mode === 'organisation') {
    const hr = entry('evaluations', 'HR evaluations and shortlists', 'Évaluations RH et présélection');
    const bid = entry('bidprep', 'Private bid readiness', 'Préparation privée de l’offre');
    return {
      sections: [overview(), evaluations(hr, bid, reports), organization(...own, partnerships, directory), ...admin],
      tools: [],
    };
  }
  if (mode === 'recruitment' && member) {
    const own = (id: NavSectionId, en: string, fr: string) => section(id, en, fr, entry(id, en, fr));
    return {
      sections: [
        overview(),
        own('talent', 'Talent database', 'Base de talents'),
        own('opportunities', 'Opportunities', 'Opportunités'),
        own('assignments', 'Recruitment assignments', 'Missions de recrutement'),
        own('discover', 'Discover', 'Découvrir'),
        own('saved', 'Saved Work Passports', 'Passeports enregistrés'),
        own('enquiries', 'Enquiries', 'Demandes'),
        own('clients', 'Clients', 'Clients'),
        section('organization', 'Organisation', 'Organisation', entry('page:organization', 'Profile and members', 'Profil et membres')),
        ...settingsAndBilling(),
      ],
      tools: [],
    };
  }
  if (mode === 'recruitment') {
    return {
      sections: [
        overview('overview'),
        evaluations(entry('assignments', 'Client assignments and evaluations', 'Missions clients et évaluations'), reports),
        organization(...own, partnerships),
        ...admin,
      ],
      tools: [
        entry('discover', 'Discover talent', 'Découvrir des talents'),
        entry('saved', 'Saved profiles', 'Profils enregistrés'),
        entry('enquiries', 'Enquiries', 'Demandes de contact'),
        entry('onboarding', 'Candidate onboarding', 'Intégration des candidats'),
        entry('invitations', 'Candidate invitations', 'Invitations aux candidats'),
      ],
    };
  }
  if (mode === 'academic') {
    const own = (id: NavSectionId, en: string, fr: string) => section(id, en, fr, entry(id, en, fr));
    return {
      sections: [
        overview(),
        own('verification', 'Verification requests', 'Demandes de vérification'),
        own('records', 'Academic records', 'Dossiers académiques'),
        own('graduates', 'Graduate onboarding', 'Intégration des diplômés'),
        own('partnerships', 'Partnerships', 'Partenariats'),
        own('enquiries', 'Enquiries', 'Demandes'),
        ...(member ? [section('organization', 'Organisation', 'Organisation', entry('page:organization', 'Organisation', 'Organisation'))] : []),
        ...admin,
      ],
      tools: [],
    };
  }
  if (mode === 'procurement') {
    return {
      sections: [
        overview(),
        evaluations(entry('assignment', 'Evaluations', 'Évaluations')),
        ...(member ? [
          section('saved', 'Submitted Work Passports', 'Passeports soumis', entry('register', 'Submitted Work Passports', 'Passeports soumis')),
          section('enquiries', 'Enquiries', 'Demandes', entry('enquiries', 'Enquiries', 'Demandes')),
        ] : []),
        section('organization', 'Organisation', 'Organisation', ...own),
        ...admin,
      ],
      tools: [],
    };
  }
  return { sections: [], tools: [] };
}

/** Where entering a workspace lands: always the Overview. */
export const landingNavId = (nav: WorkspaceNav): string | undefined => nav.sections[0]?.entries[0]?.id;

export const activeNavSection = (nav: WorkspaceNav, activeId: string): NavSection | undefined =>
  nav.sections.find((s) => s.entries.some((e) => e.id === activeId));
