/**
 * Great Lakes Bank: a fictional employer, unrelated to Great Lakes Procurement Authority.
 * Every person, record, CV and job description here is synthetic.
 */
import type { DemoState, InstitutionMembership, InstitutionalPermission, Person, PersonaId, WorkRecord } from './types';
import { createBidderReport, createIndependentAssignment, firmCan, firmView, getBidderState, saveCvDraft, shortlistCandidate, stripFirmView, teamPlan } from './bidder';
import { findAssignment, getActiveRubric } from './evaluation';
import { addManualDocumentText } from './documentIntake';
import { approveTeamRequirements, draftTeamRequirements, evaluateTeamMember, recordTeamDecision } from './teamEvaluation';
import { parseCv } from './cvIntake';
import { recordOutcome } from './employer';

export const BANK = 'org-glbank';
type Id = Exclude<PersonaId, 'visitor'>;
const AT = '2026-12-19';

const person = (id: Id, fullName: string, headlineEn: string, headlineFr: string): Person => ({
  id, fullName, headlineEn, headlineFr, country: 'Burundi', city: 'Bujumbura', sectorEn: 'Banking', sectorFr: 'Banque', bioEn: 'Synthetic account.', bioFr: 'Compte fictif.',
  availability: 'not_currently_seeking', skills: [], interests: [], personalisationEnabled: false,
  privateEmail: `${id}@example.com`, privatePhone: '', roleSummaryEn: `${headlineEn} · Great Lakes Bank`, roleSummaryFr: `${headlineFr} · Great Lakes Bank`,
});

const RECRUITING: InstitutionalPermission[] = [
  'assignments.manage', 'tor.manage', 'rubric.edit', 'rubric.approve', 'panel.manage', 'passports.intake', 'discovery.search', 'shortlist.manage',
  'evidence.review', 'assessment.record', 'clarification.request', 'clarification.manage', 'decision.record', 'report.create', 'reports.view', 'report.export',
  'opportunities.manage', 'opportunities.publish', 'applications.review', 'services.authorise',
];

const member = (personId: Id, roleTitleEn: string, roleTitleFr: string, permissions: InstitutionalPermission[]): InstitutionMembership => ({
  id: `mem-${personId}`, personId, orgId: BANK, workspaceType: 'organisation', roleTitleEn, roleTitleFr, authorityStatus: 'active', permissions,
  scopeNoteEn: 'Synthetic Great Lakes Bank membership.', scopeNoteFr: 'Adhésion fictive à Great Lakes Bank.', updatedAt: AT,
});

const record = (id: string, ownerId: Id, roleTitle: string, startDate: string, endDate: string | undefined): WorkRecord => ({
  id, ownerId, visibility: 'private', activeVersionId: `${id}-v1`, sharedWithOrgIds: [BANK], sourceOrigin: 'manual',
  versions: [{
    versionId: `${id}-v1`, versionNumber: 1, engagementType: 'employment', organisationId: BANK, organisationName: 'Great Lakes Bank',
    roleTitle, startDate, endDate, isOngoing: !endDate, location: 'Bujumbura', country: 'Burundi', sector: 'Banking',
    description: 'Synthetic employment record sent for confirmation.', skills: [], createdAt: AT,
  }],
});

export const bankPeople = () => ({
  'bank-admin': person('bank-admin', 'Patrick Nshimirimana', 'HR Director', 'Directeur des ressources humaines'),
  'bank-verifier': person('bank-verifier', 'Chantal Irakoze', 'Employment Records Officer', 'Chargée des dossiers d’emploi'),
  'bank-evaluator': person('bank-evaluator', 'Yves Hakizimana', 'Recruitment Evaluator', 'Évaluateur de recrutement'),
});

export function withSeededEmployer(state: DemoState): DemoState {
  if (state.organisations.some((o) => o.id === BANK)) return state;
  return {
    ...state,
    organisations: [...state.organisations, {
      id: BANK, name: 'Great Lakes Bank', workspaceType: 'organisation', typeEn: 'Commercial bank (Fictional)', typeFr: 'Banque commerciale (fictive)',
      country: 'Burundi', city: 'Bujumbura', claimStatus: 'approved', claimSubmittedBy: 'bank-admin',
      claimHistory: [{ id: 'claim-glbank-1', date: AT, action: 'approved', actorName: 'Platform review (synthetic)', note: 'Directory claim approved. Representative authority recorded separately.' }],
      representatives: [{
        personId: 'bank-verifier', personName: 'Chantal Irakoze', roleTitle: 'Employment Records Officer', authorityStatus: 'active',
        canVerifyRecords: true, canIssueOffers: true, canManageRepresentatives: false,
        scopeNote: 'Confirm and issue employment records for Great Lakes Bank (synthetic).', updatedAt: AT,
      }],
    }],
    workRecords: [
      ...state.workRecords,
      record('wr-olivier-glbank', 'olivier', 'Credit Officer', '2019-01', '2023-06'),
      record('wr-esther-glbank', 'esther', 'Customer Experience Lead', '2024-03', undefined),
      record('wr-kevin-glbank', 'kevin', 'Brand Design Intern', '2018-02', '2018-08'),
    ],
    attestations: [
      ...state.attestations,
      {
        id: 'att-kevin-glbank', recordId: 'wr-kevin-glbank', versionId: 'wr-kevin-glbank-v1', sourceType: 'organisation',
        issuerPersonId: 'bank-verifier', issuerName: 'Chantal Irakoze', issuerOrgId: BANK, issuerOrgName: 'Great Lakes Bank',
        relationshipLabel: 'Employment Records Officer', scopeSummary: 'Role title, organisation and dates confirmed (synthetic).',
        confirmedFields: ['roleTitle', 'organisationName', 'dates'], status: 'confirmed', issuedAt: AT,
      },
    ],
    institutional: {
      ...state.institutional!,
      memberships: [
        ...state.institutional!.memberships,
        member('bank-admin', 'HR Director', 'Directeur des RH', ['manage.representatives', 'members.invite', 'verification.view', 'verification.respond', 'records.issue', ...RECRUITING]),
        member('bank-verifier', 'Employment Records Officer', 'Chargée des dossiers d’emploi', ['verification.view', 'verification.respond', 'records.issue']),
        member('bank-evaluator', 'Recruitment Evaluator', 'Évaluateur de recrutement', ['evidence.review', 'assessment.record', 'reports.view']),
      ],
    },
  };
}

// ---------- Walkthrough example ----------

export const EMPLOYER_EXAMPLE_TITLE = 'Communications and Community Engagement Manager';
export const EMPLOYER_CLOSED_TITLE = 'Branch Communications Officer';

const jd = (title: string, years: number) => `Synthetic job description. Fictional employer.
Section 4 Position

Role: ${title}
Responsibilities:
- Lead bilingual campaign delivery and community feedback.
Qualifications:
- Mandatory: Bachelor degree in public health or communications
Experience:
- Mandatory: At least ${years} years of experience in communications
- Desirable: Experience in bilingual campaign delivery
`;

export const EMPLOYER_SAMPLE_JD = jd(EMPLOYER_EXAMPLE_TITLE, 5);

const cv = (name: string, email: string, job: string, from: string, to: string, degree?: string) => `${name}
Email: ${email}
Location: Bujumbura, Burundi
Headline: ${job}

EXPERIENCE
${job} — Lake District Programme (Fictional) | ${from} – ${to} | Bujumbura
- Delivered bilingual campaigns and community feedback for public programmes.
${degree ? `\nEDUCATION\n${degree} — Great Lakes University (Fictional) | 2014\n` : ''}
LANGUAGES
French, Kirundi, English
`;

/** Applicant CVs for an employer walkthrough. The last shares a name with a published Work Passport. */
export const EMPLOYER_SAMPLE_CVS = [
  { id: 'emp-strong', fileName: 'CV_Diane_Kaneza_synthetic.txt', en: 'Synthetic applicant CV — strong match', fr: 'CV fictif — profil solide', text: cv('Diane Kaneza', 'diane.kaneza@example.com', 'Communications Lead', '2016-01', '2025-12', 'Bachelor degree in Communications') },
  { id: 'emp-gap', fileName: 'CV_Eric_Niyongabo_synthetic.txt', en: 'Synthetic applicant CV — missing qualification', fr: 'CV fictif — diplôme manquant', text: cv('Eric Niyongabo', 'eric.niyongabo@example.com', 'Communications Officer', '2022-01', '2025-06') },
  { id: 'emp-namesake', fileName: 'CV_Aline_Ndayizeye_synthetic.txt', en: 'Synthetic applicant CV — namesake of a published Passport', fr: 'CV fictif — homonyme d’un Passeport publié', text: cv('Aline Ndayizeye', 'aline.n.applicant@example.com', 'Communications Officer', '2019-02', '2025-03', 'Bachelor degree in Communications') },
];

type Step = { nextState: DemoState; error?: string; data?: unknown };

/** Calls only the commands the screens call, as the signed-in person. */
export function loadEmployerExample(state: DemoState, actor: PersonaId, orgId: string): Step {
  const needs: InstitutionalPermission[] = ['assignments.manage', 'tor.manage', 'rubric.edit', 'rubric.approve', 'passports.intake', 'shortlist.manage', 'assessment.record', 'report.create', 'decision.record'];
  if (!needs.every((p) => firmCan(state, actor, orgId, p))) return { nextState: state, error: 'institutional_permission_required' };
  if (getBidderState(state).assignments.some((a) => a.orgId === orgId && findAssignment(state, a.id)?.titleEn === EMPLOYER_EXAMPLE_TITLE)) {
    return { nextState: state, error: 'example_already_loaded' };
  }
  const orgName = state.organisations.find((o) => o.id === orgId)!.name;
  let s = state;
  let failed: string | undefined;
  const step = (res: Step) => {
    if (res.error) failed ??= res.error;
    else s = res.nextState;
    return res.data;
  };
  const shared = (run: (view: DemoState) => Step) => {
    const res = run(firmView(s, orgId));
    step(res.error ? res : { ...res, nextState: stripFirmView(res.nextState) });
  };

  const build = (title: string, years: number, deadline: string, cvs: typeof EMPLOYER_SAMPLE_CVS, passports: Id[], review: boolean) => {
    const made = step(createIndependentAssignment(s, actor, { orgId, title, clientName: orgName, clientOrgId: orgId, deadline })) as { assignmentId: string } | undefined;
    if (!made) return undefined;
    const id = made.assignmentId;
    step(addManualDocumentText(s, actor, id, { name: 'Job_description_synthetic.txt', category: 'tor', text: jd(title, years) }));
    if (failed) return undefined;
    step(draftTeamRequirements(s, actor, id, [findAssignment(s, id)!.sourceDocuments!.at(-1)!.id]));
    step(approveTeamRequirements(s, actor, id, { complianceOnly: true, amendmentReason: '' }));
    if (failed) return undefined;
    const roleId = getActiveRubric(findAssignment(s, id)!)!.roles[0].id;
    const applicants: Id[] = [...passports];
    for (const sample of cvs) {
      const { notInterpreted, ...profile } = parseCv(sample.text);
      const held = getBidderState(s).drafts.find((d) => d.orgId === orgId && d.email === profile.email);
      const draftId = held?.id ?? (step(saveCvDraft(s, actor, orgId, { profile, notInterpreted, sourceFile: sample.fileName, keepSeparate: true })) as { draftId: Id } | undefined)?.draftId;
      if (draftId) applicants.push(draftId);
    }
    for (const personId of applicants) {
      step(shortlistCandidate(s, actor, id, roleId, personId));
      const found = teamPlan(s, actor, id)[0]?.candidates.find((c) => c.personId === personId);
      if (!found || failed) return undefined;
      shared((view) => evaluateTeamMember(view, actor, id, found.memberKey));
      if (!review || failed) continue;
      for (const result of findAssignment(s, id)!.teamEvaluations!.at(-1)!.results) {
        shared((view) => recordTeamDecision(view, actor, id, found.memberKey, result.criterionId, { status: result.suggestedStatus, rationale: 'Checked against the CV. Synthetic walkthrough decision.' }));
      }
    }
    return { id, applicants };
  };

  const closed = build(EMPLOYER_CLOSED_TITLE, 3, '2026-11-30', [EMPLOYER_SAMPLE_CVS[0]], [], true);
  if (closed && !failed) {
    step(createBidderReport(s, actor, closed.id, 'internal'));
    step(recordOutcome(s, actor, closed.id, { result: 'selected', personId: closed.applicants[0], note: 'Met every mandatory requirement. Synthetic decision.' }));
  }
  const open = failed ? undefined : build(EMPLOYER_EXAMPLE_TITLE, 5, '2027-01-31', EMPLOYER_SAMPLE_CVS, ['aline'], false);
  return failed || !open ? { nextState: state, error: failed ?? 'example_failed' } : { nextState: s, data: { assignmentId: open.id } };
}
