/**
 * The seeded buyer walkthrough: one fictional team evaluation built with the same commands the
 * screens use, so its results, permissions and history are real ones.
 */
import { assignPanelMember, declareConflict, findAssignment, getEvaluationState } from './evaluation';
import {
  addManualDocumentText,
  approveTeamRequirements,
  createTeamEvaluation,
  draftTeamRequirements,
  invitePrivatePassport,
  saveTeamDraft,
  nominateTeamMember,
  recordTeamDecision,
  requestPassportAccess,
  respondToTeamShare,
  setEvaluationPermission,
  teamMembers,
} from './index';
import type { EvaluationResult } from './evaluation';
import type { DemoState, PersonaId, WorkRecord } from './types';

export const SEEDED_TEAM_REFERENCE = 'DEMO-WALKTHROUGH';

const role = (title: string, points: number, criteria: string) => `Role: ${title} (${points} points)\n${criteria}\n`;
const TOR = [
  'Synthetic Terms of Reference. Fictional assignment.',
  role('Communications Lead', 30, 'Qualifications:\n- Mandatory: Bachelor degree in public health or communications (40%)\nExperience:\n- Mandatory: At least 5 years of experience in communications (30%)\n- Mandatory: At least 3 years leading communications work (30%)'),
  role('Logistics Specialist', 25, 'Experience:\n- Mandatory: At least 5 years of experience in logistics (100%)'),
  role('Community Engagement Specialist', 20, 'Experience:\n- Mandatory: At least 2 years of experience in communications (100%)'),
  role('Data Protection Adviser', 15, 'Experience:\n- Mandatory: At least 3 years of experience in data protection (100%)'),
  role('Information Design Specialist', 10, 'Qualifications:\n- Mandatory: Degree in information design (100%)'),
].join('\n');

const PRIVATE_RECORD: WorkRecord = {
  id: 'wr-mariam-private',
  ownerId: 'mariam',
  visibility: 'private',
  activeVersionId: 'wr-mariam-private-v1',
  sharedWithOrgIds: [],
  sourceOrigin: 'manual',
  versions: [
    {
      versionId: 'wr-mariam-private-v1',
      versionNumber: 1,
      engagementType: 'employment',
      organisationName: 'Lake Region Data Office (Fictional)',
      roleTitle: 'Data Protection Officer',
      startDate: '2019-01',
      isOngoing: true,
      location: 'Kigali',
      country: 'Rwanda',
      sector: 'Data protection',
      description: 'Fictional. Led data protection reviews.',
      skills: [],
      createdAt: '2026-01-10',
    },
  ],
};

export function withSeededTeamEvaluation(initial: DemoState): DemoState {
  if (getEvaluationState(initial).assignments.some((a) => a.externalReference === SEEDED_TEAM_REFERENCE)) return initial;
  let state = initial;
  const failed: string[] = [];
  const apply = (res: EvaluationResult) => {
    if (res.error) failed.push(res.error);
    else state = res.nextState;
    return res;
  };

  const created = apply(
    createTeamEvaluation(state, 'buyer', {
      orgId: 'org-glpa',
      workspaceType: 'procurement',
      title: 'Walkthrough: public health communications team (fictional)',
      externalReference: SEEDED_TEAM_REFERENCE,
    })
  );
  if (failed.length) return initial;
  const id = (created.data as { assignmentId: string }).assignmentId;
  apply(addManualDocumentText(state, 'buyer', id, { name: 'TOR_walkthrough.txt', category: 'tor', text: TOR }));
  apply(draftTeamRequirements(state, 'buyer', id, [findAssignment(state, id)!.sourceDocuments!.at(-1)!.id]));
  // The walkthrough's source lets a reviewer accept related experience for the lead's duration.
  const draft = findAssignment(state, id)!.teamDraft!;
  apply(
    saveTeamDraft(state, 'buyer', id, {
      ...draft,
      roles: draft.roles.map((r, i) => ({ ...r, criteria: r.criteria.map((c) => (i === 0 && c.text.includes('5 years') ? { ...c, allowRelatedExperience: true } : c)) })),
    })
  );
  apply(approveTeamRequirements(state, 'buyer', id, { complianceOnly: false }));
  for (const [person, panelRole] of [['buyer', 'chair'], ['buyer-approver', 'approver']] as const) {
    apply(assignPanelMember(state, 'buyer', id, person, panelRole));
    apply(declareConflict(state, person, id, false, 'No interest in any fictional candidate (seeded walkthrough).'));
  }
  const roles = findAssignment(state, id)!.rubricVersions.at(-1)!.roles.map((r) => r.id);

  // Saved states may already hold the holder's own choice; it is never overwritten.
  for (const holder of ['olivier', 'esther'] as PersonaId[]) {
    if (!(state.evaluationPermissions ?? []).some((p) => p.personId === holder)) apply(setEvaluationPermission(state, holder, true));
  }
  if (failed.length) return initial;

  // From here a holder's own choice may refuse a step. That position is then left vacant rather
  // than losing the whole example.
  apply(nominateTeamMember(state, 'buyer', id, roles[0], 'olivier'));
  apply(nominateTeamMember(state, 'buyer', id, roles[1], 'esther'));
  // Aline has given no standing permission, so this one goes through a request and a grant.
  apply(requestPassportAccess(state, 'buyer', id, 'aline', roles[2]));
  const share = getEvaluationState(state).candidateShares.filter((s) => s.assignmentId === id && s.personId === 'aline').at(-1);
  if (share) apply(respondToTeamShare(state, 'aline', share.id, 'granted'));
  // Mariam's passport is private; these give the holder something to choose when answering.
  if (!state.workRecords.some((r) => r.ownerId === 'mariam')) state = { ...state, workRecords: [...state.workRecords, PRIVATE_RECORD] };
  apply(invitePrivatePassport(state, 'buyer', id, roles[3], state.people.mariam.privateEmail));

  const decide = (roleId: string, status: 'met' | 'pending_verification', rationale: string, score: number) => {
    const assignment = findAssignment(state, id)!;
    const member = teamMembers(state, assignment).find((m) => m.roleId === roleId);
    if (!member) return;
    for (const c of assignment.rubricVersions.at(-1)!.criteria.filter((x) => x.roleId === roleId)) {
      apply(recordTeamDecision(state, 'buyer', id, member.key, c.id, { status, rationale, score }));
    }
  };
  decide(roles[0], 'met', 'Degree and dated experience checked against the confirmed record.', 85);
  decide(roles[2], 'pending_verification', 'Relevant work is listed; waiting for the organisation to confirm the dates.', 60);

  return state;
}
