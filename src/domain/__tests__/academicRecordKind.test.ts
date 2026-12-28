/** COU-WS-ACA-001-CORR-002 (K9): the record type the institution issued survives acceptance. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HORIZON, captureInstitutionalSnapshot, correctRecord, createInitialDemoState, declareQualification, getEvaluationState,
  getShortlistProbe, inviteHolder, issueSingleRecord, respondToRecord, suggestEvidenceMatch, type DemoState,
} from '..';
import { authorisedCredentials } from '../qualificationEvidence';
import type { AcademicKind } from '../academicTypes';

const ok = <T extends { nextState: DemoState; error?: string }>(r: T) => { assert.equal(r.error, undefined); return r.nextState; };
const FRENCH = 'Licence en logistique';

function issue(kind: AcademicKind, title = FRENCH, link?: (s: DemoState) => { s: DemoState; id: string }) {
  let s = createInitialDemoState();
  let linkId: string | undefined;
  if (link) ({ s, id: linkId } = link(s));
  const made = issueSingleRecord(s, 'academic-registrar', {
    orgId: HORIZON, purpose: link ? 'confirm' : 'issue', title, kind, holderName: 'Kevin Mwangi', holderEmail: 'kevin.mwangi@example.com', studentRef: 'K9', awardedDate: '2026-12-01',
  });
  const recordId = made.data!.id!;
  s = ok(inviteHolder(ok(made), 'academic-registrar', recordId));
  const accepted = respondToRecord(s, 'kevin', recordId, true, linkId);
  s = ok(accepted);
  return { s, recordId, id: accepted.data!.id!, cred: s.credentials.find((c) => c.id === accepted.data!.id)! };
}

const evidenced = (s: DemoState, id: string) => authorisedCredentials(s, 'kevin', [id]).find((c) => c.id === id)!;
const declared = (s: DemoState) => {
  const added = declareQualification(s, 'kevin', { title: FRENCH, institutionName: 'Horizon Skills Institute', awardedDate: '2026-12-01' });
  return { s: ok(added), id: added.data!.id! };
};

/** Whether the accepted credential, made public by its holder, satisfies a professional-registration requirement. */
function registration(s: DemoState, id: string) {
  const shared: DemoState = { ...s, credentials: s.credentials.map((c) => (c.id === id ? { ...c, visibility: 'public' } : c)) };
  const assignment = getEvaluationState(shared).assignments.find((a) => a.id === 'asg-cedar-hr-001')!;
  const rubric = assignment.rubricVersions[0];
  const snapshot = captureInstitutionalSnapshot(shared, assignment.id, 'kevin', rubric.id);
  assert.ok(snapshot.items.some((i) => i.refId === id), 'the credential is in the evidence');
  const { submission, nominee } = getShortlistProbe(shared, assignment, {
    id: 'probe', assignmentId: assignment.id, roleId: rubric.roles[0].id, personId: 'kevin', addedByPersonId: 'visitor',
    addedAt: shared.currentReferenceDate, status: 'shortlisted', snapshot, snapshotHistory: [], evidenceDecisions: [],
  }, rubric.id);
  return suggestEvidenceMatch(shared, submission, nominee, {
    ...rubric.criteria[0], id: 'crit-k9', category: 'registration', relevanceKeywords: ['logistique'], keywordMinimum: 1, requiresReview: false,
  });
}

test('A and B: every record type is kept on acceptance, on a new credential and on a confirmed existing one', () => {
  for (const kind of ['degree', 'diploma', 'certificate', 'professional', 'other'] as const) {
    assert.equal(issue(kind).cred.kind, kind, `new ${kind}`);
    assert.equal(issue(kind, FRENCH, declared).cred.kind, kind, `linked ${kind}`);
  }
});

test('C, D and F: a French “Licence” issued as an academic award is not professional registration', () => {
  for (const kind of ['degree', 'diploma', 'certificate', 'other'] as const) {
    const { s, id } = issue(kind);
    assert.equal(evidenced(s, id).academic, true, kind);
    assert.equal(registration(s, id).suggestedStatus, 'not_evidenced', kind);
  }
});

test('a professional qualification is not reclassified as academic', () => {
  const { s, id } = issue('professional', 'Licence en logistique (exercice)');
  assert.notEqual(evidenced(s, id).academic, true);
  assert.equal(registration(s, id).suggestedStatus, 'met');
});

test('E: provenance, awarding identity, status and holder controls are unchanged', () => {
  const { s, recordId, cred, id } = issue('degree');
  assert.deepEqual(
    [cred.ownerId, cred.issuerOrgId, cred.authenticity, cred.validity, cred.visibility],
    ['kevin', HORIZON, 'issuer_signed', 'current', 'private']
  );
  assert.equal(evidenced(s, id).verificationSource, 'independently_confirmed');
  assert.equal(authorisedCredentials(s, 'kevin').some((c) => c.id === id), false, 'private until the holder shares it');
  const corrected = ok(correctRecord(s, 'academic-registrar', recordId, { title: 'Licence en logistique appliquée', awardedDate: '2026-12-01', reason: 'spelling' }));
  assert.equal(corrected.credentials.find((c) => c.id === id)!.kind, 'degree');
});

test('a credential with no recorded type is given none', () => {
  const { s, id } = declared(createInitialDemoState());
  assert.equal(s.credentials.find((c) => c.id === id)!.kind, undefined);
  assert.equal(evidenced(s, id).academic, undefined);
});
