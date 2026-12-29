/** Synthetic opportunities and two applications for the walkthrough. */
import type { DemoState } from './types';
import { recordStamp } from './evaluation';
import type { Application, NeedLevel, Posting, PostingInput, Requirement, RequirementKind } from './opportunityTypes';
import { groupOf } from './opportunityRequirements';

const req = (kind: RequirementKind, value: string, mandatory = true, level?: string, need?: NeedLevel): Requirement => ({
  id: '', kind, value, mandatory, level, ...(need ? { need } : {}), group: groupOf({ kind }),
});

const posting = (id: string, orgId: string, status: Posting['status'], input: Partial<PostingInput> & Pick<PostingInput, 'title' | 'description' | 'requirements' | 'closingDate'>): Posting => ({
  type: 'employment', country: 'Burundi', city: 'Bujumbura', arrangement: 'onsite', network: true, ...input,
  requirements: input.requirements.map((r, i) => ({ ...r, id: `req-${i + 1}` })),
  id, orgId, status, createdAt: '2026-12-01', createdByPersonId: orgId === 'org-northfield' ? 'agency-admin' : 'bank-admin',
  publishedAt: status === 'draft' ? undefined : '2026-12-02', closedAt: status === 'closed' ? '2026-12-12' : undefined,
  version: 1, requirementVersion: 1,
});

const application = (state: DemoState, id: string, p: Posting, personId: Application['personId'], recordIds: string[], credentialIds: string[], message: string): Application => ({
  id, postingId: p.id, orgId: p.orgId, personId, status: 'received', message, shared: { recordIds, credentialIds, contact: false, recordVersions: Object.fromEntries(recordIds.map((r) => [r, recordStamp(state, r)])) },
  consentAt: '2026-12-10', history: [{ at: '2026-12-10', status: 'received', byPersonId: personId }],
});

export function withSeededOpportunities(state: DemoState): DemoState {
  if (state.opportunityHub) return state;
  const engagement = posting('post-bank-engagement', 'org-glbank', 'published', {
    title: 'Community Engagement Officer', description: 'Plan and deliver community outreach for new savings services. Synthetic opportunity.',
    arrangement: 'hybrid', closingDate: '2027-01-31', startDate: '2027-03-01', remuneration: 'According to the bank’s salary scale',
    requirements: [req('qualification', 'bachelor'), req('field', 'Communications'), req('skill', 'Community Outreach'), req('skill', 'Stakeholder Communications', false), req('language', 'French', false, 'Professional'), req('experience', '3', false)],
  });
  const logistics = posting('post-northfield-logistics', 'org-northfield', 'published', {
    title: 'Regional Logistics Coordinator', description: 'Coordinate cross-border field operations for our client. Synthetic opportunity.',
    type: 'consultancy', country: 'Rwanda', city: 'Kigali', duration: '9 months', closingDate: '2027-01-15',
    clientId: 'client-1', confidential: false, clientAuthorised: true,
    requirements: [req('skill', 'Field Operations'), req('sector', 'Logistics'), req('certification', 'Supply-Chain', false)],
  });
  const grants = posting('post-northfield-grants', 'org-northfield', 'published', {
    title: 'Grants and Donor Reporting Lead', description: 'Lead donor reporting for a health programme. The hiring organisation is confidential. Synthetic opportunity.',
    type: 'project', arrangement: 'remote', duration: '12 months', closingDate: '2027-02-10',
    clientId: 'client-2', confidential: true, clientAuthorised: true,
    requirements: [req('skill', 'Grant Reporting'), req('experience', '5', false), req('skill', 'Bilingual Editorial (FR/EN)', false)],
  });
  const mel = posting('post-bank-mel', 'org-glbank', 'published', {
    title: 'Monitoring, Evaluation and Reporting Officer',
    description: 'Design baseline surveys, track programme results and prepare donor reports. Synthetic multi-group opportunity used for the structured requirements walkthrough.',
    type: 'project', country: 'Kenya', city: 'Nairobi', arrangement: 'hybrid', closingDate: '2027-02-20', startDate: '2027-04-01', duration: '12 months',
    requirements: [
      req('experience', '3', true, undefined, 'mandatory'),
      req('qualification', 'bachelor', true, undefined, 'mandatory'),
      req('field', 'Communications', false, undefined, 'desirable'),
      req('role', 'Monitoring and Evaluation Officer', false, undefined, 'desirable'),
      req('skill', 'Grant Reporting', true, undefined, 'mandatory'),
      req('skill', 'Stakeholder Communications', false, undefined, 'desirable'),
      req('skill', 'Workshop Facilitation', true, undefined, 'not_specified'),
      req('language', 'English', true, 'professional', 'mandatory'),
      req('project', 'Baseline survey', false, undefined, 'desirable'),
      req('contribution_role', 'specialist', false, undefined, 'desirable'),
      req('evidence', 'certificate', false, undefined, 'desirable'),
      req('verification', 'confirmed_record', false, undefined, 'desirable'),
      req('availability', 'open_to_consultancy', false, undefined, 'desirable'),
      req('engagement', 'project', false, undefined, 'desirable'),
      req('available_from', '2027-02-01', false, undefined, 'desirable'),
    ],
  });
  const designer = posting('post-bank-designer', 'org-glbank', 'draft', {
    title: 'Digital Product Designer', description: 'Design mobile banking screens. Synthetic draft.', closingDate: '2027-03-01',
    requirements: [req('skill', 'Mobile UI Design')],
  });
  const records = posting('post-bank-records', 'org-glbank', 'closed', {
    title: 'Branch Records Assistant', description: 'Maintain branch records. Synthetic closed opportunity.', type: 'temporary', closingDate: '2026-12-11',
    requirements: [req('role', 'Records Assistant')],
  });
  return {
    ...state,
    opportunityHub: {
      postings: [engagement, logistics, grants, mel, designer, records],
      applications: [
        application(state, 'app-olivier-engagement', engagement, 'olivier', ['wr-olivier-confirmed', 'wr-olivier-declared'], ['cred-olivier-degree'], 'I have led community programmes in Bujumbura. Synthetic message.'),
        application(state, 'app-grace-logistics', logistics, 'grace', ['wr-grace-lakeview'], ['cred-grace-registration'], 'Available from March. Synthetic message.'),
      ],
      saved: [],
      recommendationsOff: [],
      handovers: [],
    },
  };
}
