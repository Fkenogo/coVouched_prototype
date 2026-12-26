/**
 * A synthetic worked example for walkthroughs. It only calls the same commands the screens call, as
 * the signed-in person, so it can do nothing they could not do by hand.
 */
import type { DemoState, PersonaId } from './types';
import { createIndependentAssignment, createBidderReport, firmCan, firmView, getBidderState, listEngagements, recordResponse, saveCvDraft, sendCandidateRequest, shortlistCandidate, stripFirmView, teamPlan } from './bidder';
import { findAssignment, getActiveRubric } from './evaluation';
import { addManualDocumentText } from './documentIntake';
import { approveTeamRequirements, draftTeamRequirements, evaluateTeamMember, recordTeamDecision } from './teamEvaluation';
import { SAMPLE_BID_CVS, parseCv } from './cvIntake';
import { TEAM_SAMPLE_TORS } from './teamSamples';

type Id = Exclude<PersonaId, 'visitor'>;
type Step = { nextState: DemoState; error?: string; data?: unknown };

export const EXAMPLE_TITLE = 'Industrial park access works (synthetic example)';

export function loadConsultingExample(state: DemoState, actor: PersonaId, orgId: string): Step {
  if (!(['assignments.manage', 'tor.manage', 'rubric.edit', 'rubric.approve', 'passports.intake', 'shortlist.manage', 'assessment.record', 'report.create', 'clarification.request'] as const).every((p) => firmCan(state, actor, orgId, p))) {
    return { nextState: state, error: 'institutional_permission_required' };
  }
  if (getBidderState(state).assignments.some((a) => a.orgId === orgId && findAssignment(state, a.id)?.titleEn === EXAMPLE_TITLE)) {
    return { nextState: state, error: 'example_already_loaded' };
  }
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

  const made = step(createIndependentAssignment(s, actor, { orgId, title: EXAMPLE_TITLE, clientName: 'Synthetic Development Authority', deadline: '2027-02-15' })) as { assignmentId: string } | undefined;
  if (!made) return { nextState: state, error: failed };
  const id = made.assignmentId;
  const tor = TEAM_SAMPLE_TORS.find((t) => t.id === 'consulting')!;
  step(addManualDocumentText(s, actor, id, { name: tor.name, category: 'tor', text: tor.text }));
  if (failed) return { nextState: state, error: failed };
  step(draftTeamRequirements(s, actor, id, [findAssignment(s, id)!.sourceDocuments!.at(-1)!.id]));
  step(approveTeamRequirements(s, actor, id, { complianceOnly: true, amendmentReason: '' }));
  if (failed) return { nextState: state, error: failed };
  const roles = getActiveRubric(findAssignment(s, id)!)!.roles;

  const picks: [string, RegExp, boolean][] = [['team-lead', /Leader/, false], ['civil', /Civil/, true], ['civil-junior', /Civil/, false], ['environment', /Environmental/, false]];
  for (const [cvId, title, confirm] of picks) {
    const cv = SAMPLE_BID_CVS.find((c) => c.id === cvId)!;
    const { notInterpreted, ...profile } = parseCv(cv.text);
    // A sample CV the firm already added is reused rather than added twice.
    const held = getBidderState(s).drafts.find((d) => d.orgId === orgId && d.email === profile.email);
    const personId = held?.id ?? (step(saveCvDraft(s, actor, orgId, { profile, notInterpreted, sourceFile: cv.fileName })) as { draftId: Id } | undefined)?.draftId;
    if (!personId || failed) break;
    const roleId = roles.find((r) => title.test(r.titleEn))!.id;
    step(shortlistCandidate(s, actor, id, roleId, personId));
    const member = teamPlan(s, actor, id).find((r) => r.role.id === roleId)?.candidates.find((c) => c.personId === personId);
    if (!member || failed) break;
    shared((view) => evaluateTeamMember(view, actor, id, member.memberKey));
    if (failed) break;
    if (!confirm) continue;
    // The reviewer records each suggested outcome as their own decision.
    for (const result of findAssignment(s, id)!.teamEvaluations!.at(-1)!.results) {
      shared((view) => recordTeamDecision(view, actor, id, member.memberKey, result.criterionId, { status: result.suggestedStatus, rationale: 'Checked against the CV. Synthetic walkthrough decision.' }));
    }
    step(sendCandidateRequest(s, actor, id, roleId, personId, { kinds: ['participation'], message: 'Synthetic participation request.' }));
    if (failed) break;
    const engagement = listEngagements(s, actor, orgId).at(-1)!.id;
    step(recordResponse(s, actor, engagement, 'interested', 'Synthetic reply recorded by the firm.'));
    step(recordResponse(s, actor, engagement, 'confirmed', ''));
  }
  step(createBidderReport(s, actor, id, 'internal'));
  return failed ? { nextState: state, error: failed } : { nextState: s, data: { assignmentId: id } };
}
