import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialDemoState } from '../index';
import { applyOperatorCommand } from '../operator';
import { ALTERNATIVE_B_AREAS, resolveOperatorRoute } from '../operatorNavigation';
import {
  COMMERCIAL_TABS,
  computeCommercialSummaryMetrics,
  deriveCommercialAttentionItems,
  evaluatePaymentApprovalEligibility,
  formatMinorMoney,
  getCommercialPricingVersions,
  getCommercialServices,
  multiplyMinorUnits,
  parseStrictNonZeroInteger,
  parseStrictPositiveInteger,
  projectBillingDocuments,
  projectCommercialRequests,
  projectConsumptionEvents,
  projectCustomerCommercialContext,
  projectEntitlements,
  projectPaymentDestinations,
  projectPayments,
  resolveDefaultPaymentCurrency,
  sumMoneyInCurrency,
} from '../operatorCommercial';

const asActor = (actor: 'operator' | 'operator-commercial' | 'operator-support') => ({
  ...createInitialDemoState(),
  activePersona: actor,
});

test('COU-OP-COM-001-P1: six primary areas preserved with Commercial activated and 8 tabs', () => {
  const primary = ALTERNATIVE_B_AREAS.filter((a) => !a.transitional);
  assert.deepEqual(
    primary.map((a) => a.id),
    ['overview', 'directory', 'trust', 'operations', 'commercial', 'admin']
  );
  const com = primary.find((a) => a.id === 'commercial')!;
  assert.equal(com.phase1Active, true);
  assert.equal(com.requiredPermission, 'commercial.view');
  assert.equal(COMMERCIAL_TABS.length, 8);
});

test('COU-OP-COM-001-P1: route access respects commercial.view permission', () => {
  const admin = asActor('operator');
  const commercial = asActor('operator-commercial');
  const support = asActor('operator-support');

  assert.equal(resolveOperatorRoute(admin, 'operator', { area: 'commercial' }).allowed, true);
  assert.equal(resolveOperatorRoute(commercial, 'operator-commercial', { area: 'commercial', commercialTab: 'billing', commercialRef: 'BILL-001' }).allowed, true);
  const denied = resolveOperatorRoute(support, 'operator-support', { area: 'commercial' });
  assert.equal(denied.allowed, false);
  assert.equal(denied.deniedReason, 'area_denied');
});

test('COU-OP-COM-001-P1: exact integer minor-unit arithmetic and currency separation', () => {
  assert.equal(multiplyMinorUnits(25000, 10), 250000);
  assert.equal(sumMoneyInCurrency([{ amountMinor: 100, currency: 'BIF' }, { amountMinor: 250, currency: 'BIF' }], 'BIF').amountMinor, 350);
  assert.throws(
    () => sumMoneyInCurrency([{ amountMinor: 100, currency: 'BIF' }, { amountMinor: 100, currency: 'USD' }], 'BIF'),
    /unlike currencies/i
  );
  assert.equal(formatMinorMoney(45000, 'USD', 'en'), '450.00 USD');
  assert.equal(formatMinorMoney(45000, 'USD', 'fr'), '450,00 USD');
  assert.equal(formatMinorMoney(150000, 'BIF', 'en'), '150,000 BIF');
});

test('COU-OP-COM-001-P1: free core preserved and unpriced services supported', () => {
  const services = getCommercialServices();
  const core = services.find((s) => s.id === 'svc-core-passport')!;
  const unpriced = services.find((s) => s.id === 'svc-assisted-verification')!;
  assert.equal(core.isCoreFree, true);
  assert.deepEqual(core.chargingModels, ['free']);
  assert.equal(unpriced.activePricingVersionId, null);
  assert.deepEqual(unpriced.chargingModels, ['unpriced']);
});

test('COU-OP-COM-001-P1: summary indicators agree with destination records and stay currency-specific', () => {
  const state = asActor('operator');
  const bif = computeCommercialSummaryMetrics(state, 'operator', 'BIF', 'en');
  const usd = computeCommercialSummaryMetrics(state, 'operator', 'USD', 'en');

  assert.equal(bif.pendingRequests, projectCommercialRequests(state, 'en').filter((r) => r.status === 'pending' || r.status === 'reviewed').length);
  assert.equal(bif.activeEntitlements, projectEntitlements(state, 'en').filter((e) => e.status === 'active_demo' || e.status === 'low_units').length);
  assert.equal(bif.consumptionExceptions, projectConsumptionEvents(state, 'en').filter((c) => c.status === 'exception_open').length);
  assert.equal(bif.outstandingAmountMinor, 300000);
  assert.equal(bif.confirmedPaymentsAmountMinor, 150000);
  assert.equal(usd.outstandingAmountMinor, 45000);
  assert.equal(usd.confirmedPaymentsAmountMinor, 0);

  const attention = deriveCommercialAttentionItems(state, 'operator', 'BIF', 'en');
  assert.ok(attention.length > 0 && attention.length <= 8);
  assert.equal(new Set(attention.map((a) => a.key)).size, attention.length);
});

test('COU-OP-COM-001-P1: multiple concurrent entitlements & prepaid unit tracking', () => {
  const state = asActor('operator');
  const ents = projectEntitlements(state, 'en');
  assert.ok(ents.filter((e) => e.customer.id === 'org-glpa').length >= 2);
  assert.ok(ents.filter((e) => e.customer.id === 'org-northfield').length >= 2);

  const ent1 = ents.find((e) => e.id === 'ENT-001')!;
  assert.equal(ent1.allocatedUnits, 10);
  assert.equal(ent1.consumedUnits, 2);
  assert.equal(ent1.remainingUnits, 8);
});

test('COU-OP-COM-001-P1: historical billing retains v1 rate and v1 destination snapshot after changes', () => {
  const base = asActor('operator');
  const pv = getCommercialPricingVersions();
  assert.equal(pv.find((v) => v.id === 'pv-eval-v1')?.price?.amountMinor, 25000);
  assert.equal(pv.find((v) => v.id === 'pv-eval-v2')?.price?.amountMinor, 30000);

  const toggled = applyOperatorCommand(base, 'operator', {
    kind: 'comDestinationToggle',
    destinationId: 'DEST-BI-BIF-BANK',
    enabled: false,
    reason: 'Demo toggle test',
  });
  assert.equal(toggled.error, undefined);
  const destAfter = projectPaymentDestinations(toggled.nextState).find((d) => d.id === 'DEST-BI-BIF-BANK')!;
  assert.equal(destAfter.enabled, false);

  const bill1 = projectBillingDocuments(toggled.nextState, 'operator', 'en').find((b) => b.id === 'BILL-001')!;
  assert.equal(bill1.lineItems.length, 2);
  assert.equal(bill1.lineItems[0].unitPriceMinor, 25000);
  assert.equal(bill1.paymentInstructionSnapshot.versionNumber, 1);
  assert.equal(bill1.paymentInstructionSnapshot.accountNumber, '0000-DEMO-0001-V1');
});

test('COU-OP-COM-001-P1: separation of duties enforces independent approver using immutable actor ID', () => {
  const state = asActor('operator-commercial');
  const pay2 = projectPayments(state, 'operator-commercial', 'en').find((p) => p.id === 'PAY-002')!;
  assert.equal(pay2.recordedBy, 'operator-commercial');

  // Self-approval blocked
  const selfElig = evaluatePaymentApprovalEligibility(state, 'operator-commercial', pay2);
  assert.equal(selfElig.canConfirm, false);
  assert.equal(selfElig.restriction, 'separate_approver');
  const selfAttempt = applyOperatorCommand(state, 'operator-commercial', {
    kind: 'comPaymentConfirm',
    paymentId: 'PAY-002',
    decision: 'confirm',
    reason: 'Trying self confirm',
  });
  assert.equal(selfAttempt.error, 'self');

  // Separate approver (`operator`) succeeds and generates a simulated receipt
  const adminAttempt = applyOperatorCommand(state, 'operator', {
    kind: 'comPaymentConfirm',
    paymentId: 'PAY-002',
    decision: 'confirm',
    reason: 'Independent demo verification',
  });
  assert.equal(adminAttempt.error, undefined);
  const updatedPay2 = projectPayments(adminAttempt.nextState, 'operator', 'en').find((p) => p.id === 'PAY-002')!;
  assert.equal(updatedPay2.status, 'confirmed_demo');
  assert.ok(updatedPay2.receipt);
  assert.equal(updatedPay2.receipt!.amount.amountMinor, 150000);
});

test('COU-OP-COM-001-P1: consumption adjustment preserves original event and customer isolation holds', () => {
  const state = asActor('operator-commercial');
  const res = applyOperatorCommand(state, 'operator-commercial', {
    kind: 'comConsumptionAdjust',
    eventId: 'EVT-005',
    deltaUnits: -1,
    adjustKind: 'reversal',
    reason: 'Duplicate demo event reversal',
  });
  assert.equal(res.error, undefined);
  const ev = projectConsumptionEvents(res.nextState, 'en').find((c) => c.id === 'EVT-005')!;
  assert.equal(ev.quantity, 1);
  assert.equal(ev.effectiveUnits, 0);
  assert.equal(ev.adjustments.length, 1);

  const glpa = projectCustomerCommercialContext(state, 'operator-commercial', 'org-glpa', 'en')!;
  const cedar = projectCustomerCommercialContext(state, 'operator-commercial', 'org-cedar', 'en')!;
  assert.ok(glpa.bills.every((b) => b.customer.id === 'org-glpa'));
  assert.ok(cedar.bills.every((b) => b.customer.id === 'org-cedar'));
  assert.equal(projectCustomerCommercialContext(state, 'operator-support', 'org-glpa', 'en'), null);
  assert.equal(resolveDefaultPaymentCurrency(state, 'operator-commercial', 'org-riftvalley', 'BIF'), 'USD');
});

test('COU-OP-COM-001-P1: support role cannot invoke commercial commands', () => {
  const state = asActor('operator-support');
  const r = applyOperatorCommand(state, 'operator-support', {
    kind: 'comDestinationToggle',
    destinationId: 'DEST-BI-BIF-BANK',
    enabled: false,
    reason: 'Unauthorized attempt',
  });
  assert.equal(r.error, 'denied');
});

test('CORR-01: strict integer parsers reject decimals, trailing chars, negatives and unsafe ints', () => {
  assert.equal(parseStrictPositiveInteger('50000'), 50000);
  assert.equal(parseStrictPositiveInteger('50000.5'), null);
  assert.equal(parseStrictPositiveInteger('50000abc'), null);
  assert.equal(parseStrictPositiveInteger('-100'), null);
  assert.equal(parseStrictPositiveInteger('0'), null);
  assert.equal(parseStrictPositiveInteger(''), null);
  assert.equal(parseStrictPositiveInteger('99999999999999999999'), null);

  assert.equal(parseStrictNonZeroInteger('-2'), -2);
  assert.equal(parseStrictNonZeroInteger('3'), 3);
  assert.equal(parseStrictNonZeroInteger('0'), null);
  assert.equal(parseStrictNonZeroInteger('1.5'), null);
  assert.equal(parseStrictNonZeroInteger('-1x'), null);
});

test('CORR-02: payment command validates customer existence, bill ownership and currency match', () => {
  const state = asActor('operator-commercial');
  // Unknown customer rejected
  assert.equal(
    applyOperatorCommand(state, 'operator-commercial', {
      kind: 'comPaymentRecord',
      customer: { kind: 'organisation', id: 'org-nonexistent', category: 'organisation' },
      method: 'bank_transfer',
      amountMinor: 10000,
      currency: 'BIF',
      submittedReference: 'REF-1',
      reason: 'Invalid org test',
    }).error,
    'target'
  );
  // Bill belonging to another customer rejected
  assert.equal(
    applyOperatorCommand(state, 'operator-commercial', {
      kind: 'comPaymentRecord',
      customer: { kind: 'organisation', id: 'org-cedar', category: 'employer' },
      method: 'bank_transfer',
      amountMinor: 10000,
      currency: 'BIF',
      submittedReference: 'REF-2',
      billingDocumentId: 'BILL-001',
      reason: 'Cross-customer bill test',
    }).error,
    'target'
  );
  // Currency mismatch rejected
  assert.equal(
    applyOperatorCommand(state, 'operator-commercial', {
      kind: 'comPaymentRecord',
      customer: { kind: 'organisation', id: 'org-glpa', category: 'buyer' },
      method: 'bank_transfer',
      amountMinor: 10000,
      currency: 'USD',
      submittedReference: 'REF-3',
      billingDocumentId: 'BILL-001',
      reason: 'Currency mismatch test',
    }).error,
    'price'
  );
  // Valid unmatched payment accepted with explicit unmatched status
  const unmatched = applyOperatorCommand(state, 'operator-commercial', {
    kind: 'comPaymentRecord',
    customer: null,
    method: 'bank_transfer',
    amountMinor: 12000,
    currency: 'BIF',
    submittedReference: 'UNM-TEST',
    reason: 'Valid unmatched transfer',
  });
  assert.equal(unmatched.error, undefined);
  assert.equal(
    projectPayments(unmatched.nextState, 'operator-commercial', 'en').find((p) => p.submittedReference === 'UNM-TEST')?.status,
    'unmatched'
  );
});

test('CORR-04: billing settlement status derives strictly from confirmed allocations', () => {
  const base = asActor('operator');
  // Before confirmation: PAY-002 is pending so BILL-001 remains issued_demo (300,000 outstanding)
  const before = projectBillingDocuments(base, 'operator', 'en').find((b) => b.id === 'BILL-001')!;
  assert.equal(before.status, 'issued_demo');
  assert.equal(before.outstandingMinor, 300000);

  // After independent confirmation of PAY-002 (150,000 BIF): BILL-001 derives partially_paid_demo
  const partial = applyOperatorCommand(base, 'operator', {
    kind: 'comPaymentConfirm',
    paymentId: 'PAY-002',
    decision: 'confirm',
    reason: 'Confirm partial transfer',
  });
  assert.equal(partial.error, undefined);
  const billPartial = projectBillingDocuments(partial.nextState, 'operator', 'en').find((b) => b.id === 'BILL-001')!;
  assert.equal(billPartial.status, 'partially_paid_demo');
  assert.equal(billPartial.allocatedTotalMinor, 150000);
  assert.equal(billPartial.outstandingMinor, 150000);

  // Record remaining 150,000 BIF and confirm by separate approver -> paid_demo
  const rec = applyOperatorCommand(partial.nextState, 'operator-commercial', {
    kind: 'comPaymentRecord',
    customer: { kind: 'organisation', id: 'org-glpa', category: 'buyer' },
    method: 'bank_transfer',
    amountMinor: 150000,
    currency: 'BIF',
    submittedReference: 'FINAL-150K',
    billingDocumentId: 'BILL-001',
    reason: 'Final settlement demo',
  });
  assert.equal(rec.error, undefined);
  // Still partially_paid_demo until confirmed!
  assert.equal(
    projectBillingDocuments(rec.nextState, 'operator', 'en').find((b) => b.id === 'BILL-001')!.status,
    'partially_paid_demo'
  );
  const addedPay = projectPayments(rec.nextState, 'operator', 'en').find((p) => p.submittedReference === 'FINAL-150K')!;
  const settled = applyOperatorCommand(rec.nextState, 'operator', {
    kind: 'comPaymentConfirm',
    paymentId: addedPay.id,
    decision: 'confirm',
    reason: 'Confirm final settlement',
  });
  assert.equal(settled.error, undefined);
  const billPaid = projectBillingDocuments(settled.nextState, 'operator', 'en').find((b) => b.id === 'BILL-001')!;
  assert.equal(billPaid.status, 'paid_demo');
  assert.equal(billPaid.outstandingMinor, 0);
});

test('CORR-05: COM-002 maps to assisted verification service (not Evaluation services)', () => {
  const state = asActor('operator');
  const com002 = projectCommercialRequests(state, 'en').find((r) => r.id === 'COM-002')!;
  assert.equal(com002.serviceId, 'svc-assisted-verification');
  assert.ok(com002.serviceName.en.toLowerCase().includes('assisted verification'));
});

test('CORR-06: multiple destination toggles preserve individual history entries', () => {
  const base = asActor('operator');
  const t1 = applyOperatorCommand(base, 'operator', {
    kind: 'comDestinationToggle',
    destinationId: 'DEST-BI-BIF-BANK',
    enabled: false,
    reason: 'First toggle off',
  });
  assert.equal(t1.error, undefined);
  const t2 = applyOperatorCommand(t1.nextState, 'operator', {
    kind: 'comDestinationToggle',
    destinationId: 'DEST-BI-BIF-BANK',
    enabled: true,
    reason: 'Second toggle on',
  });
  assert.equal(t2.error, undefined);
  const dest = projectPaymentDestinations(t2.nextState).find((d) => d.id === 'DEST-BI-BIF-BANK')!;
  assert.equal(dest.enabled, true);
  assert.equal(dest.history.length, 3); // 2 session toggles + 1 fixture v1 entry
  assert.equal(dest.history[0].reason, 'Second toggle on');
  assert.equal(dest.history[1].reason, 'First toggle off');
});

test('INT-01: comPaymentRecord rejects allocation to settled bills and fails closed on excess amounts', () => {
  const base = asActor('operator');
  // Settle BILL-001 (300,000 BIF) via independent confirmations of PAY-002 (150k) + final (150k).
  const partial = applyOperatorCommand(base, 'operator', {
    kind: 'comPaymentConfirm',
    paymentId: 'PAY-002',
    decision: 'confirm',
    reason: 'Confirm partial transfer',
  });
  assert.equal(partial.error, undefined);

  // Excess payment (> remaining 150,000 BIF) fails closed and leaves state unchanged.
  const excessOnPartial = applyOperatorCommand(partial.nextState, 'operator-commercial', {
    kind: 'comPaymentRecord',
    customer: { kind: 'organisation', id: 'org-glpa', category: 'buyer' },
    method: 'bank_transfer',
    amountMinor: 150001,
    currency: 'BIF',
    submittedReference: 'EXCESS-150001',
    billingDocumentId: 'BILL-001',
    reason: 'Excess payment test',
  });
  assert.equal(excessOnPartial.error, 'price');
  assert.deepEqual(excessOnPartial.nextState, partial.nextState);

  // Exact remaining balance succeeds.
  const exactFinal = applyOperatorCommand(partial.nextState, 'operator-commercial', {
    kind: 'comPaymentRecord',
    customer: { kind: 'organisation', id: 'org-glpa', category: 'buyer' },
    method: 'bank_transfer',
    amountMinor: 150000,
    currency: 'BIF',
    submittedReference: 'EXACT-150K',
    billingDocumentId: 'BILL-001',
    reason: 'Exact settlement test',
  });
  assert.equal(exactFinal.error, undefined);
  const finalPay = projectPayments(exactFinal.nextState, 'operator', 'en').find((p) => p.submittedReference === 'EXACT-150K')!;
  const settled = applyOperatorCommand(exactFinal.nextState, 'operator', {
    kind: 'comPaymentConfirm',
    paymentId: finalPay.id,
    decision: 'confirm',
    reason: 'Confirm final settlement',
  });
  assert.equal(settled.error, undefined);
  assert.equal(projectBillingDocuments(settled.nextState, 'operator', 'en').find((b) => b.id === 'BILL-001')!.status, 'paid_demo');

  // Allocation to already-settled (paid_demo) bill is rejected and leaves state unchanged.
  const onSettled = applyOperatorCommand(settled.nextState, 'operator-commercial', {
    kind: 'comPaymentRecord',
    customer: { kind: 'organisation', id: 'org-glpa', category: 'buyer' },
    method: 'bank_transfer',
    amountMinor: 5000,
    currency: 'BIF',
    submittedReference: 'AFTER-PAID',
    billingDocumentId: 'BILL-001',
    reason: 'Attempt allocation to paid bill',
  });
  assert.equal(onSettled.error, 'target');
  assert.deepEqual(onSettled.nextState, settled.nextState);

  // Draft bill remains rejected.
  const onDraft = applyOperatorCommand(base, 'operator-commercial', {
    kind: 'comPaymentRecord',
    customer: { kind: 'organisation', id: 'org-cedar', category: 'employer' },
    method: 'bank_transfer',
    amountMinor: 1000,
    currency: 'USD',
    submittedReference: 'ON-DRAFT',
    billingDocumentId: 'BILL-002',
    reason: 'Attempt allocation to draft bill',
  });
  assert.equal(onDraft.error, 'target');
  assert.deepEqual(onDraft.nextState, base);
});
