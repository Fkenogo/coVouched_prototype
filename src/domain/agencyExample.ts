/** Synthetic walkthrough material, created through the same commands the screens use. */
import type { DemoState, PersonaId } from './types';
import { createIndependentAssignment, getBidderState, shortlistCandidate } from './bidder';
import { importBatch, inviteDrafts } from './agency';
import { findAssignment, getActiveRubric } from './evaluation';
import { addManualDocumentText } from './documentIntake';
import { approveTeamRequirements, draftTeamRequirements } from './teamEvaluation';
import { SAMPLE_BID_CVS, parseCv } from './cvIntake';
import { TEAM_SAMPLE_TORS } from './teamSamples';

export const AGENCY_EXAMPLE_TITLE = 'Programme delivery lead (synthetic example)';

export const sampleImportRows = () => SAMPLE_BID_CVS.map((cv) => {
  const { notInterpreted, ...profile } = parseCv(cv.text);
  return { sourceFile: cv.fileName, profile, notInterpreted };
});

/** Imports the sample CVs, invites two, and prepares one client assignment with a shortlist. */
export function loadRecruitmentExample(state: DemoState, actor: PersonaId, orgId: string): { nextState: DemoState; error?: string; data?: unknown } {
  if (getBidderState(state).assignments.some((a) => a.orgId === orgId && findAssignment(state, a.id)?.titleEn === AGENCY_EXAMPLE_TITLE)) {
    return { nextState: state, error: 'example_already_loaded' };
  }
  let s = state;
  let failed: string | undefined;
  const step = (res: { nextState: DemoState; error?: string; data?: unknown }) => {
    if (res.error) failed ??= res.error;
    else s = res.nextState;
    return res.data;
  };
  step(importBatch(s, actor, orgId, { name: 'Synthetic CV collection', source: 'cv_collection', rows: sampleImportRows() }));
  const drafts = getBidderState(s).drafts.filter((d) => d.orgId === orgId && d.status === 'draft' && d.email);
  if (drafts.length) step(inviteDrafts(s, actor, orgId, drafts.slice(0, 2).map((d) => d.id)));

  const made = step(createIndependentAssignment(s, actor, { orgId, title: AGENCY_EXAMPLE_TITLE, clientName: 'Lakeshore Health Trust', deadline: '2027-02-15' })) as { assignmentId: string } | undefined;
  if (!made || failed) return { nextState: state, error: failed };
  const id = made.assignmentId;
  const tor = TEAM_SAMPLE_TORS.find((t) => t.id === 'consulting')!;
  step(addManualDocumentText(s, actor, id, { name: tor.name, category: 'tor', text: tor.text }));
  step(draftTeamRequirements(s, actor, id, [findAssignment(s, id)!.sourceDocuments!.at(-1)!.id]));
  step(approveTeamRequirements(s, actor, id, { complianceOnly: true, amendmentReason: '' }));
  if (failed) return { nextState: state, error: failed };
  const role = getActiveRubric(findAssignment(s, id)!)!.roles[0].id;
  const picks: PersonaId[] = ['aline', 'grace', ...(drafts[0] ? [drafts[0].id] : [])];
  for (const personId of picks) if (personId !== 'visitor') step(shortlistCandidate(s, actor, id, role, personId));
  return failed ? { nextState: state, error: failed } : { nextState: s, data: { assignmentId: id } };
}
