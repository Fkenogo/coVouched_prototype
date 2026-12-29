import type { DemoState } from './types';
import { getExtendedOperations, isOperatorPersona } from './operatorExtended';
import { hasPartnerRelationship } from './organisationIdentity';

export type ReportingPeriod = 'all' | '90d' | '30d';

export interface RateMeasure {
  numerator: number;
  denominator: number;
  rate: number | null;
  available: boolean;
  window: 'period' | 'snapshot';
}

export interface SupportBacklogMeasure {
  open: number;
  escalated: number;
  averageAgeDays: number | null;
  oldestAgeDays: number | null;
  oldestCaseId: string | null;
}

export interface OperatorAnalytics {
  period: ReportingPeriod;
  endDate: string;
  startDate: string | null;
  passportActivation: RateMeasure;
  verificationCompletion: RateMeasure;
  organisationClaimProcessing: RateMeasure;
  partnerInvitationAcceptance: RateMeasure;
  privateEnquiryResponses: RateMeasure;
  supportBacklog: SupportBacklogMeasure;
  unavailable: string[];
}

export const SUPPORT_BACKLOG_UNAVAILABLE = [
  'search_to_enquiry_conversion',
  'live_traffic',
  'production_uptime',
  'revenue_and_billing',
  'verification_turnaround_by_source',
  'partner_import_error_rate',
];

function parseDate(date: string): number {
  return Date.parse(`${date}T00:00:00Z`);
}

function shiftDate(date: string, days: number): string {
  const dt = new Date(parseDate(date));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function getPeriodStart(endDate: string, period: ReportingPeriod): string | null {
  if (period === 'all') return null;
  return shiftDate(endDate, period === '90d' ? -90 : -30);
}

export function isWithinPeriod(date: string | undefined, startDate: string | null): boolean {
  if (!startDate) return true;
  if (!date) return false;
  return date >= startDate;
}

function rate(numerator: number, denominator: number): RateMeasure {
  return {
    numerator,
    denominator,
    rate: denominator > 0 ? numerator / denominator : null,
    available: denominator > 0,
    window: 'period',
  };
}

export function getOperatorAnalytics(state: DemoState, period: ReportingPeriod = 'all'): OperatorAnalytics {
  const endDate = state.currentReferenceDate;
  const startDate = getPeriodStart(endDate, period);
  const ext = getExtendedOperations(state);

  // Passport activation is a point-in-time snapshot. Inactive records carry no creation date.
  const accountPassports = state.passports.filter((p) => {
    if (isOperatorPersona(p.ownerId)) return false;
    const person = state.people[p.ownerId];
    return Boolean(person);
  });
  const activePassports = accountPassports.filter((p) => p.status === 'active').length;
  const passportActivation: RateMeasure = {
    numerator: activePassports,
    denominator: accountPassports.length,
    rate: accountPassports.length > 0 ? activePassports / accountPassports.length : null,
    available: accountPassports.length > 0,
    window: 'snapshot',
  };

  const invitations = state.invitations.filter((i) => isWithinPeriod(i.createdAt, startDate));
  const verificationCompletion = rate(
    invitations.filter((i) => ['confirmed', 'declined', 'clarification_requested'].includes(i.status)).length,
    invitations.length
  );

  const nonPartnerOrgs = state.organisations.filter((o) => !hasPartnerRelationship(o));
  const submittedOrgs = nonPartnerOrgs.filter((o) => {
    const submitted = [...(o.claimHistory ?? [])]
      .reverse()
      .find((h) => h.action === 'submitted' || h.action === 'appealed');
    if (o.claimStatus === 'unclaimed' || !submitted) return false;
    return isWithinPeriod(submitted.date, startDate);
  });
  const decidedOrgs = submittedOrgs.filter((o) => {
    if (o.claimStatus !== 'approved' && o.claimStatus !== 'declined') return false;
    const decided = [...(o.claimHistory ?? [])]
      .reverse()
      .find((h) => h.action === 'approved' || h.action === 'declined');
    return decided ? isWithinPeriod(decided.date, startDate) : false;
  });
  const organisationClaimProcessing = rate(decidedOrgs.length, submittedOrgs.length);

  const batchDates = new Map(state.partnerBatches.map((b) => [b.id, b.createdAt]));
  const draftsInPeriod = state.partnerDrafts.filter((d) => {
    if (d.deletedAt) return false;
    return isWithinPeriod(batchDates.get(d.batchId), startDate);
  });
  const issuedInvites = draftsInPeriod.filter((d) =>
    ['sent', 'claimed', 'declined', 'expired'].includes(d.invitationStatus)
  );
  const acceptedInvites = draftsInPeriod.filter((d) => d.invitationStatus === 'claimed').length;
  const partnerInvitationAcceptance = rate(acceptedInvites, issuedInvites.length);

  const enquiries = state.enquiries.filter((e) => isWithinPeriod(e.createdAt, startDate));
  const privateEnquiryResponses = rate(
    enquiries.filter((e) => ['accepted', 'declined', 'ignored'].includes(e.status)).length,
    enquiries.length
  );

  const openCases = ext.cases.filter((c) => c.status !== 'resolved');
  const ages = openCases.map((c) => ({
    id: c.id,
    days: Math.max(0, Math.floor((parseDate(endDate) - parseDate(c.createdAt)) / 86400000)),
  }));
  const oldest = ages.slice().sort((a, b) => b.days - a.days)[0];
  const supportBacklog: SupportBacklogMeasure = {
    open: openCases.length,
    escalated: openCases.filter((c) => c.status === 'escalated').length,
    averageAgeDays: ages.length ? Math.round((ages.reduce((sum, a) => sum + a.days, 0) / ages.length) * 10) / 10 : null,
    oldestAgeDays: oldest ? oldest.days : null,
    oldestCaseId: oldest ? oldest.id : null,
  };

  return {
    period,
    endDate,
    startDate,
    passportActivation,
    verificationCompletion,
    organisationClaimProcessing,
    partnerInvitationAcceptance,
    privateEnquiryResponses,
    supportBacklog,
    unavailable: SUPPORT_BACKLOG_UNAVAILABLE,
  };
}
