import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import {
  MAX_DECOMPRESSED_BYTES,
  MAX_DOCUMENT_BYTES,
  MAX_EXTRACTED_CHARS,
  addManualDocumentText,
  applyInstrumentDraftToRubric,
  approveRubric,
  attachSourceDocument,
  createAssignmentDraft,
  createInitialDemoState,
  detectDocumentFormat,
  extractTextFromBytes,
  findAssignment,
  generateInstrumentFromDocuments,
  removeProposedRequirement,
  resolveAssessment,
  updateProposedRequirement,
  updateProposedRoleWeight,
  validateInstrumentDraft,
} from '../index';

function buildMinimalUncompressedZip(fileName: string, content: string): Uint8Array {
  const nameBytes = new TextEncoder().encode(fileName);
  const dataBytes = new TextEncoder().encode(content);
  const header = new Uint8Array(30 + nameBytes.length + dataBytes.length);
  const view = new DataView(header.buffer);
  view.setUint32(0, 0x04034b50, true); // local file header sig
  view.setUint16(4, 20, true); // version
  view.setUint16(6, 0, true); // flags
  view.setUint16(8, 0, true); // STORE (uncompressed)
  view.setUint32(18, dataBytes.length, true); // compSize
  view.setUint32(22, dataBytes.length, true); // uncompSize
  view.setUint16(26, nameBytes.length, true); // nameLen
  view.setUint16(28, 0, true); // extraLen
  header.set(nameBytes, 30);
  header.set(dataBytes, 30 + nameBytes.length);
  return header;
}

function buildMinimalDeflatedZip(fileName: string, content: string): Uint8Array {
  const nameBytes = new TextEncoder().encode(fileName);
  const rawBytes = new TextEncoder().encode(content);
  const compBytes = new Uint8Array(deflateRawSync(rawBytes));
  const header = new Uint8Array(30 + nameBytes.length + compBytes.length);
  const view = new DataView(header.buffer);
  view.setUint32(0, 0x04034b50, true);
  view.setUint16(4, 20, true);
  view.setUint16(6, 0, true);
  view.setUint16(8, 8, true); // DEFLATE
  view.setUint32(18, compBytes.length, true);
  view.setUint32(22, rawBytes.length, true);
  view.setUint16(26, nameBytes.length, true);
  view.setUint16(28, 0, true);
  header.set(nameBytes, 30);
  header.set(compBytes, 30 + nameBytes.length);
  return header;
}

function buildMinimalPdf(textLines: string[]): Uint8Array {
  const ops = textLines.map((l) => `(${l}) Tj`).join('\n');
  const stream = `BT /F1 12 Tf ${ops} ET`;
  const pdf = `%PDF-1.4\n1 0 obj << /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n%%EOF`;
  return new TextEncoder().encode(pdf);
}

const TOR_A_PROSE = `
--- Page 1 ---
§1 Terms of Reference — Regional Water Supply Study (Synthetic)
Two-envelope staged technical and financial evaluation applies. Financial envelopes remain sealed until technical evaluation is approved.

Key Expert 1: Lead Hydraulic Engineer (weight: 5 points)
§2.1 Qualifications
- Mandatory Master's degree in civil or hydraulic engineering; submit certified diploma.
- Required registration with national engineering board; submit current certificate.
§2.2 Experience
- General experience: minimum 3 years of relevant infrastructure experience (40%, max 40 points).
- Specific experience leading rural water supply feasibility studies (60%, max 60 points).

Component: Firm & Proposal (weight: 3 points)
- Comparable firm experience on municipal water systems (50%, max 50 points); submit firm profile and references.
- Methodology and work plan with clear deliverables (50%, max 50 points).
`;

const TOR_B_CSV = [
  'role,kind,role_weight,criterion,category,mandatory,weight_percent,max_points,threshold_months,scoring_rule,evidence,section,page',
  'Monitoring Specialist,expert,4,Degree in statistics or public health,qualification,true,0,100,,pass_fail,Certified diploma,§3.1,p. 3',
  'Monitoring Specialist,expert,4,General M&E experience,general_experience,false,40,40,36,threshold_months,Work Passport records,§3.2,p. 3',
  'Monitoring Specialist,expert,4,Evaluation framework design,specific_experience,false,60,60,,weighted_score,Sample reports,§3.3,p. 4',
  'Firm Proposal,firm,2,Methodology and QA plan,methodology,false,100,100,,weighted_score,Methodology note,§4.1,p. 5',
].join('\n');

test('Document intake detects formats and validates empty, oversized, unsupported and scanned PDFs', async () => {
  assert.equal(detectDocumentFormat('tor.pdf'), 'pdf');
  assert.equal(detectDocumentFormat('tor.DOCX'), 'docx');
  assert.equal(detectDocumentFormat('notes.txt'), 'txt');
  assert.equal(detectDocumentFormat('schedule.csv'), 'csv');
  assert.equal(detectDocumentFormat('schedule.xlsx'), 'unsupported');

  const empty = await extractTextFromBytes('empty.txt', new Uint8Array(0));
  assert.equal(empty.status, 'empty');

  const oversized = await extractTextFromBytes('big.txt', new Uint8Array(MAX_DOCUMENT_BYTES + 10));
  assert.equal(oversized.status, 'failed');

  const xlsx = await extractTextFromBytes('grid.xlsx', new Uint8Array([1, 2, 3, 4]));
  assert.equal(xlsx.status, 'unsupported');
  assert.match(xlsx.noteEn, /CSV/i);

  const scannedPdf = await extractTextFromBytes(
    'scan.pdf',
    new TextEncoder().encode('%PDF-1.4\n%% image only binary %%EOF')
  );
  assert.equal(scannedPdf.status, 'scanned_or_unreadable');
  assert.match(scannedPdf.noteEn, /manual/i);
});

test('Local extractors parse real TXT, CSV, DOCX (STORE) and uncompressed PDF text streams', async () => {
  const txt = await extractTextFromBytes('tor.txt', new TextEncoder().encode(TOR_A_PROSE));
  assert.equal(txt.status, 'extracted');
  assert.match(txt.extractedText, /Lead Hydraulic Engineer/);

  const csv = await extractTextFromBytes('schedule.csv', new TextEncoder().encode(TOR_B_CSV));
  assert.equal(csv.status, 'extracted');
  assert.match(csv.extractedText, /Monitoring Specialist/);

  const docxBytes = buildMinimalUncompressedZip(
    'word/document.xml',
    '<w:document><w:body><w:p><w:r><w:t>Key Expert 1: Energy Advisor (weight: 4 points)</w:t></w:r></w:p><w:p><w:r><w:t>Mandatory degree in electrical engineering.</w:t></w:r></w:p></w:body></w:document>'
  );
  const docx = await extractTextFromBytes('tor.docx', docxBytes);
  assert.equal(docx.status, 'extracted');
  assert.match(docx.extractedText, /Energy Advisor/);

  const pdfBytes = buildMinimalPdf([
    'Key Expert 1: Procurement Specialist (weight: 4 points)',
    'Mandatory registration with recognised procurement institute.',
  ]);
  const pdf = await extractTextFromBytes('tor.pdf', pdfBytes);
  assert.equal(pdf.status, 'partial');
  assert.match(pdf.extractedText, /Procurement Specialist/);
});

test('Two distinct synthetic TORs generate different instruments reflecting actual content without fabricating missing data', async () => {
  let state = createInitialDemoState();
  const draftAsg = createAssignmentDraft(state, 'buyer', {
    reference: 'GLPA-2027-TOR-A',
    titleEn: 'Water Supply Study',
    buyerOrgId: 'org-glpa',
    procurementType: 'technical_consultancy',
    evaluationMethod: 'staged_technical_financial',
    submissionsDeadline: '2027-06-01',
  });
  state = draftAsg.nextState;
  const asgAId = (draftAsg.data as { assignmentId: string }).assignmentId;

  const txtA = await extractTextFromBytes('water_tor.txt', new TextEncoder().encode(TOR_A_PROSE));
  const attachedA = attachSourceDocument(state, 'buyer', asgAId, {
    name: 'water_tor.txt',
    category: 'tor',
    format: txtA.format,
    sizeBytes: TOR_A_PROSE.length,
    extractionStatus: txtA.status,
    extractionNoteEn: txtA.noteEn,
    extractionNoteFr: txtA.noteFr,
    extractedText: txtA.extractedText,
    sections: txtA.sections,
  });
  state = attachedA.nextState;
  const docAId = (attachedA.data as { documentId: string }).documentId;

  const genA = generateInstrumentFromDocuments(state, 'buyer', asgAId, [docAId]);
  assert.equal(genA.error, undefined);
  state = genA.nextState;
  const instA = findAssignment(state, asgAId)!.instrumentDraft!;
  assert.equal(instA.hasTechnicalFinancialStages, true);
  assert.ok(instA.items.some((i) => i.roleTitleEn.includes('Lead Hydraulic Engineer') && i.roleWeightPoints === 5));
  assert.ok(instA.items.some((i) => i.minimumThresholdMonths === 36));
  assert.ok(instA.items.some((i) => i.roleKind === 'firm'));

  // TOR B (CSV schedule)
  const draftAsgB = createAssignmentDraft(state, 'buyer', {
    reference: 'GLPA-2027-TOR-B',
    titleEn: 'M&E Advisory',
    buyerOrgId: 'org-glpa',
    procurementType: 'institutional_services',
    evaluationMethod: 'mandatory_then_weighted',
    submissionsDeadline: '2027-06-15',
  });
  state = draftAsgB.nextState;
  const asgBId = (draftAsgB.data as { assignmentId: string }).assignmentId;
  const csvB = await extractTextFromBytes('me_schedule.csv', new TextEncoder().encode(TOR_B_CSV));
  const attachedB = attachSourceDocument(state, 'buyer', asgBId, {
    name: 'me_schedule.csv',
    category: 'evaluation_schedule',
    format: csvB.format,
    sizeBytes: TOR_B_CSV.length,
    extractionStatus: csvB.status,
    extractionNoteEn: csvB.noteEn,
    extractionNoteFr: csvB.noteFr,
    extractedText: csvB.extractedText,
    sections: csvB.sections,
  });
  state = attachedB.nextState;
  const docBId = (attachedB.data as { documentId: string }).documentId;

  state = generateInstrumentFromDocuments(state, 'buyer', asgBId, [docBId]).nextState;
  const instB = findAssignment(state, asgBId)!.instrumentDraft!;
  assert.equal(instB.items.length, 4);
  assert.ok(instB.items.every((i) => i.sourceDocId === docBId));
  assert.ok(instB.items.some((i) => i.roleTitleEn === 'Monitoring Specialist' && i.minimumThresholdMonths === 36));

  // Accept all items in B -> validates cleanly -> applies to draft rubric
  for (const item of instB.items) {
    state = updateProposedRequirement(state, 'buyer', asgBId, item.id, { reviewStatus: 'accepted' }).nextState;
  }
  assert.equal(validateInstrumentDraft(findAssignment(state, asgBId)!.instrumentDraft!, 'mandatory_then_weighted').valid, true);
  const applied = applyInstrumentDraftToRubric(state, 'buyer', asgBId);
  assert.equal(applied.error, undefined);
  const rubricB = findAssignment(applied.nextState, asgBId)!.rubricVersions.find(
    (r) => r.id === (applied.data as { rubricVersionId: string }).rubricVersionId
  )!;
  assert.equal(rubricB.criteria.length, 4);
  assert.equal(rubricB.status, 'draft');
  assert.equal(rubricB.criteria[0].sourceRef.docId, docBId);
});

test('Ambiguous and missing fields are flagged and never fabricated; unauthorized actors are denied', () => {
  let state = createInitialDemoState();
  const ambiguousText = `
Key Expert 1: Field Coordinator
- Demonstrated community coordination experience is required.
`;
  const denied = addManualDocumentText(state, 'bidder', 'asg-glpa-2026-021', {
    name: 'unauth.txt',
    category: 'tor',
    text: ambiguousText,
  });
  assert.equal(denied.error, 'assignment_not_authorized');

  const manual = addManualDocumentText(state, 'buyer', 'asg-glpa-2026-021', {
    name: 'ambiguous.txt',
    category: 'tor',
    text: ambiguousText,
  });
  assert.equal(manual.error, undefined);
  state = manual.nextState;
  const docId = (manual.data as { documentId: string }).documentId;

  state = generateInstrumentFromDocuments(state, 'buyer', 'asg-glpa-2026-021', [docId]).nextState;
  const item = findAssignment(state, 'asg-glpa-2026-021')!.instrumentDraft!.items[0];
  assert.equal(item.roleWeightPoints, null);
  assert.ok(item.ambiguityFlags.includes('missing_role_weight'));

  // Accepting without resolving missing weight still fails validation
  state = updateProposedRequirement(state, 'buyer', 'asg-glpa-2026-021', item.id, { reviewStatus: 'accepted' }).nextState;
  const failed = applyInstrumentDraftToRubric(state, 'buyer', 'asg-glpa-2026-021');
  assert.equal(failed.error, 'instrument_validation_failed');

  // Remove item and confirm draft stays clean
  state = removeProposedRequirement(state, 'buyer', 'asg-glpa-2026-021', item.id).nextState;
  assert.equal(findAssignment(state, 'asg-glpa-2026-021')!.instrumentDraft!.items.length, 0);
});

test('Applying a regenerated instrument on a locked assignment creates a versioned amendment draft and flags published change', async () => {
  let state = createInitialDemoState();
  const subId = 'sub-org-kigali-advisory-asg-glpa-feasibility-v2';
  const v1Id = 'rubric-asg-glpa-feasibility-v1';

  const csvBytes = await extractTextFromBytes('amendment.csv', new TextEncoder().encode(TOR_B_CSV));
  const attached = attachSourceDocument(state, 'buyer', 'asg-glpa-feasibility', {
    name: 'amendment.csv',
    category: 'amendment',
    format: csvBytes.format,
    sizeBytes: TOR_B_CSV.length,
    extractionStatus: csvBytes.status,
    extractionNoteEn: csvBytes.noteEn,
    extractionNoteFr: csvBytes.noteFr,
    extractedText: csvBytes.extractedText,
    sections: csvBytes.sections,
  });
  assert.equal(attached.error, undefined);
  assert.equal((attached.data as { isPublishedChange: boolean }).isPublishedChange, true);
  state = attached.nextState;
  const docId = (attached.data as { documentId: string }).documentId;

  state = generateInstrumentFromDocuments(state, 'buyer', 'asg-glpa-feasibility', [docId]).nextState;
  const draft = findAssignment(state, 'asg-glpa-feasibility')!.instrumentDraft!;
  for (const item of draft.items) {
    state = updateProposedRequirement(state, 'buyer', 'asg-glpa-feasibility', item.id, { reviewStatus: 'accepted' }).nextState;
  }
  const applied = applyInstrumentDraftToRubric(state, 'buyer', 'asg-glpa-feasibility', 'Addendum 1', 'GLPA Committee');
  assert.equal(applied.error, undefined);
  assert.equal((applied.data as { requiresAmendmentReview: boolean }).requiresAmendmentReview, true);
  state = applied.nextState;

  const asg = findAssignment(state, 'asg-glpa-feasibility')!;
  assert.equal(asg.rubricVersions.length, 2);
  assert.equal(asg.rubricVersions[0].status, 'approved');
  assert.equal(asg.rubricVersions[1].status, 'draft');
  // Original v1 assessment still preserved
  assert.ok(resolveAssessment(state, subId, 'nom-kigali-tl', 'c-tl-gen', 'consensus', v1Id));
});

test('Conflicting role weights are rejected and resolved once at role level', async () => {
  const conflictingCsv = [
    'role,kind,role_weight,criterion,category,mandatory,weight_percent,max_points,threshold_months,scoring_rule,evidence,section,page',
    'Lead Architect,expert,5,Degree in architecture,qualification,true,0,100,,pass_fail,Diploma,§2.1,p. 2',
    'Lead Architect,expert,3,Hospital design experience,specific_experience,false,100,100,,weighted_score,References,§2.2,p. 2',
  ].join('\n');

  let state = createInitialDemoState();
  const draftAsg = createAssignmentDraft(state, 'buyer', {
    reference: 'GLPA-2027-CONFLICT',
    titleEn: 'Clinic Design Advisory',
    buyerOrgId: 'org-glpa',
    procurementType: 'technical_consultancy',
    evaluationMethod: 'mandatory_then_weighted',
    submissionsDeadline: '2027-07-01',
  });
  state = draftAsg.nextState;
  const asgId = (draftAsg.data as { assignmentId: string }).assignmentId;

  const parsed = await extractTextFromBytes('conflict.csv', new TextEncoder().encode(conflictingCsv));
  const attached = attachSourceDocument(state, 'buyer', asgId, {
    name: 'conflict.csv',
    category: 'evaluation_schedule',
    format: parsed.format,
    sizeBytes: conflictingCsv.length,
    extractionStatus: parsed.status,
    extractionNoteEn: parsed.noteEn,
    extractionNoteFr: parsed.noteFr,
    extractedText: parsed.extractedText,
    sections: parsed.sections,
  });
  state = attached.nextState;
  const docId = (attached.data as { documentId: string }).documentId;

  state = generateInstrumentFromDocuments(state, 'buyer', asgId, [docId]).nextState;
  let draft = findAssignment(state, asgId)!.instrumentDraft!;
  assert.ok(draft.items.every((i) => i.ambiguityFlags.includes('conflicting_role_weight')));

  for (const item of draft.items) {
    state = updateProposedRequirement(state, 'buyer', asgId, item.id, { reviewStatus: 'accepted' }).nextState;
  }
  draft = findAssignment(state, asgId)!.instrumentDraft!;
  const invalidCheck = validateInstrumentDraft(draft, 'mandatory_then_weighted');
  assert.equal(invalidCheck.valid, false);
  assert.ok(invalidCheck.issues.some((i) => i.code === 'inconsistent_role_weight_values'));
  assert.equal(applyInstrumentDraftToRubric(state, 'buyer', asgId).error, 'instrument_validation_failed');

  // Resolve once at role level
  state = updateProposedRoleWeight(state, 'buyer', asgId, draft.items[0].roleKey, 4).nextState;
  draft = findAssignment(state, asgId)!.instrumentDraft!;
  assert.ok(draft.items.every((i) => i.roleWeightPoints === 4));
  assert.ok(draft.items.every((i) => !i.ambiguityFlags.includes('conflicting_role_weight')));
  assert.equal(validateInstrumentDraft(draft, 'mandatory_then_weighted').valid, true);
  assert.equal(applyInstrumentDraftToRubric(state, 'buyer', asgId).error, undefined);
});

test('Mandatory/scored transitions preserve valid scoring rules and block invalid values from approval', async () => {
  let state = createInitialDemoState();
  const draftAsg = createAssignmentDraft(state, 'buyer', {
    reference: 'GLPA-2027-TRANS',
    titleEn: 'Transition Test',
    buyerOrgId: 'org-glpa',
    procurementType: 'technical_consultancy',
    evaluationMethod: 'mandatory_then_weighted',
    submissionsDeadline: '2027-07-01',
  });
  state = draftAsg.nextState;
  const asgId = (draftAsg.data as { assignmentId: string }).assignmentId;

  const csv = [
    'role,kind,role_weight,criterion,category,mandatory,weight_percent,max_points,threshold_months,scoring_rule,evidence,section,page',
    'Lead Engineer,expert,4,Degree in engineering,qualification,true,0,100,,pass_fail,Diploma,§1.1,p. 1',
  ].join('\n');
  const parsed = await extractTextFromBytes('trans.csv', new TextEncoder().encode(csv));
  const attached = attachSourceDocument(state, 'buyer', asgId, {
    name: 'trans.csv',
    category: 'evaluation_schedule',
    format: parsed.format,
    sizeBytes: csv.length,
    extractionStatus: parsed.status,
    extractionNoteEn: parsed.noteEn,
    extractionNoteFr: parsed.noteFr,
    extractedText: parsed.extractedText,
    sections: parsed.sections,
  });
  state = attached.nextState;
  const docId = (attached.data as { documentId: string }).documentId;

  state = generateInstrumentFromDocuments(state, 'buyer', asgId, [docId]).nextState;
  const itemId = findAssignment(state, asgId)!.instrumentDraft!.items[0].id;

  // Transition mandatory -> scored: pass_fail becomes weighted_score, weightPercent resets to null
  state = updateProposedRequirement(state, 'buyer', asgId, itemId, { mandatory: false }).nextState;
  let item = findAssignment(state, asgId)!.instrumentDraft!.items[0];
  assert.equal(item.scoringRule, 'weighted_score');
  assert.equal(item.weightPercent, null);
  assert.equal(applyInstrumentDraftToRubric(state, 'buyer', asgId).error, 'instrument_validation_failed');

  // Forcing pass_fail on a scored criterion fails validation
  state = updateProposedRequirement(state, 'buyer', asgId, itemId, {
    weightPercent: 100,
    maxPoints: 100,
    scoringRule: 'pass_fail',
    reviewStatus: 'accepted',
  }).nextState;
  const badRule = validateInstrumentDraft(findAssignment(state, asgId)!.instrumentDraft!, 'mandatory_then_weighted');
  assert.equal(badRule.valid, false);
  assert.ok(badRule.issues.some((i) => i.code === 'scored_rule_mismatch'));

  // Fix rule -> apply -> approve succeeds cleanly
  state = updateProposedRequirement(state, 'buyer', asgId, itemId, { scoringRule: 'weighted_score' }).nextState;
  const applied = applyInstrumentDraftToRubric(state, 'buyer', asgId);
  assert.equal(applied.error, undefined);
  state = applied.nextState;
  const approved = approveRubric(state, 'buyer', asgId);
  assert.equal(approved.error, undefined);
});

test('Malformed CSV, missing columns, incomplete rows and invalid numeric values are handled gracefully', async () => {
  const missingTitleCsv = 'role,weight_percent\nEngineer,50';
  const missingRes = await extractTextFromBytes('no_title.csv', new TextEncoder().encode(missingTitleCsv));
  assert.equal(missingRes.status, 'partial');
  assert.match(missingRes.noteEn, /missing a required/i);

  const malformedCsv = [
    'role,kind,role_weight,criterion,category,mandatory,weight_percent,max_points,threshold_months,scoring_rule,evidence',
    'Lead Analyst,expert,abc,General analysis experience,general_experience,false,-10,12pts,zero,weighted_score,',
    'Lead Analyst,expert,4,Short row criterion',
  ].join('\n');
  const parsed = await extractTextFromBytes('malformed.csv', new TextEncoder().encode(malformedCsv));
  assert.equal(parsed.status, 'partial');
  assert.match(parsed.noteEn, /incomplete row/i);

  let state = createInitialDemoState();
  const attached = attachSourceDocument(state, 'buyer', 'asg-glpa-2026-021', {
    name: 'malformed.csv',
    category: 'evaluation_schedule',
    format: parsed.format,
    sizeBytes: malformedCsv.length,
    extractionStatus: parsed.status,
    extractionNoteEn: parsed.noteEn,
    extractionNoteFr: parsed.noteFr,
    extractedText: parsed.extractedText,
    sections: parsed.sections,
  });
  state = attached.nextState;
  const docId = (attached.data as { documentId: string }).documentId;
  state = generateInstrumentFromDocuments(state, 'buyer', 'asg-glpa-2026-021', [docId]).nextState;
  const items = findAssignment(state, 'asg-glpa-2026-021')!.instrumentDraft!.items;
  assert.equal(items.length, 2);
  assert.ok(items[0].ambiguityFlags.includes('invalid_numeric_value'));
  assert.equal(items[0].roleWeightPoints, null);
  assert.equal(items[0].weightPercent, null);
  assert.equal(items[0].maxPoints, null);
  assert.ok(items[1].ambiguityFlags.includes('ambiguous_mandatory'));
});

test('Oversized text and DOCX XML are bounded with explicit truncation warnings', async () => {
  const hugeTxt = 'A'.repeat(MAX_EXTRACTED_CHARS + 5000);
  const txtRes = await extractTextFromBytes('huge.txt', new TextEncoder().encode(hugeTxt));
  assert.equal(txtRes.truncated, true);
  assert.equal(txtRes.status, 'partial');
  assert.equal(txtRes.extractedText.length, MAX_EXTRACTED_CHARS);
  assert.match(txtRes.noteEn, /truncated/i);
  assert.match(txtRes.noteFr, /tronqué/i);

  const bigBody = `<w:document><w:body><w:p><w:r><w:t>Key Expert 1: Water Lead (weight: 4 points)</w:t></w:r></w:p><w:p><w:r><w:t>${'X'.repeat(MAX_DECOMPRESSED_BYTES + 2048)}</w:t></w:r></w:p></w:body></w:document>`;
  const bigDocx = buildMinimalDeflatedZip('word/document.xml', bigBody);
  assert.ok(bigDocx.byteLength < MAX_DOCUMENT_BYTES); // Compressed ZIP fits easily under 2 MB
  const docxRes = await extractTextFromBytes('big.docx', bigDocx);
  assert.equal(docxRes.truncated, true);
  assert.equal(docxRes.status, 'partial');
  assert.match(docxRes.noteEn, /truncated/i);
  assert.match(docxRes.noteFr, /tronqué/i);
});

test('Changing a role weight preserves each requirement review status; pending stays pending', async () => {
  let state = createInitialDemoState();
  const draftAsg = createAssignmentDraft(state, 'buyer', {
    reference: 'GLPA-2027-ROLESTATUS',
    titleEn: 'Role Status Preservation',
    buyerOrgId: 'org-glpa',
    procurementType: 'technical_consultancy',
    evaluationMethod: 'mandatory_then_weighted',
    submissionsDeadline: '2027-07-10',
  });
  state = draftAsg.nextState;
  const asgId = (draftAsg.data as { assignmentId: string }).assignmentId;
  const csv = [
    'role,kind,role_weight,criterion,category,mandatory,weight_percent,max_points,threshold_months,scoring_rule,evidence,section,page',
    'Lead Engineer,expert,4,Degree in engineering,qualification,true,0,100,,pass_fail,Diploma,§1.1,p. 1',
    'Lead Engineer,expert,4,Specific design experience,specific_experience,false,100,100,,weighted_score,References,§1.2,p. 2',
  ].join('\n');
  const parsed = await extractTextFromBytes('role_status.csv', new TextEncoder().encode(csv));
  const attached = attachSourceDocument(state, 'buyer', asgId, {
    name: 'role_status.csv',
    category: 'evaluation_schedule',
    format: parsed.format,
    sizeBytes: csv.length,
    extractionStatus: parsed.status,
    extractionNoteEn: parsed.noteEn,
    extractionNoteFr: parsed.noteFr,
    extractedText: parsed.extractedText,
    sections: parsed.sections,
  });
  state = attached.nextState;
  const docId = (attached.data as { documentId: string }).documentId;
  state = generateInstrumentFromDocuments(state, 'buyer', asgId, [docId]).nextState;
  let draft = findAssignment(state, asgId)!.instrumentDraft!;
  assert.equal(draft.items.length, 2);
  assert.ok(draft.items.every((i) => i.reviewStatus === 'pending'));

  const roleKey = draft.items[0].roleKey;
  // Accept only the first requirement, leave the second pending.
  state = updateProposedRequirement(state, 'buyer', asgId, draft.items[0].id, { reviewStatus: 'accepted' }).nextState;
  state = updateProposedRoleWeight(state, 'buyer', asgId, roleKey, 6).nextState;
  draft = findAssignment(state, asgId)!.instrumentDraft!;
  assert.ok(draft.items.every((i) => i.roleWeightPoints === 6));
  assert.equal(draft.items[0].reviewStatus, 'accepted');
  assert.equal(draft.items[1].reviewStatus, 'pending');

  // Second weight edit still leaves pending items pending.
  state = updateProposedRoleWeight(state, 'buyer', asgId, roleKey, 5).nextState;
  draft = findAssignment(state, asgId)!.instrumentDraft!;
  assert.equal(draft.items[0].reviewStatus, 'accepted');
  assert.equal(draft.items[1].reviewStatus, 'pending');
  assert.ok(draft.items.every((i) => i.roleWeightPoints === 5));
});

test('Invalid numeric warnings clear only when the specific invalid field is corrected', async () => {
  const malformedCsv = [
    'role,kind,role_weight,criterion,category,mandatory,weight_percent,max_points,threshold_months,scoring_rule,evidence,section,page',
    'Lead Analyst,expert,abc,General analysis experience,general_experience,false,-10,12pts,zero,weighted_score,Work records,§2.1,p. 2',
  ].join('\n');

  let state = createInitialDemoState();
  const draftAsg = createAssignmentDraft(state, 'buyer', {
    reference: 'GLPA-2027-NUMERIC',
    titleEn: 'Invalid Numeric Fields',
    buyerOrgId: 'org-glpa',
    procurementType: 'technical_consultancy',
    evaluationMethod: 'mandatory_then_weighted',
    submissionsDeadline: '2027-07-15',
  });
  state = draftAsg.nextState;
  const asgId = (draftAsg.data as { assignmentId: string }).assignmentId;
  const parsed = await extractTextFromBytes('numeric.csv', new TextEncoder().encode(malformedCsv));
  const attached = attachSourceDocument(state, 'buyer', asgId, {
    name: 'numeric.csv',
    category: 'evaluation_schedule',
    format: parsed.format,
    sizeBytes: malformedCsv.length,
    extractionStatus: parsed.status,
    extractionNoteEn: parsed.noteEn,
    extractionNoteFr: parsed.noteFr,
    extractedText: parsed.extractedText,
    sections: parsed.sections,
  });
  state = attached.nextState;
  const docId = (attached.data as { documentId: string }).documentId;
  state = generateInstrumentFromDocuments(state, 'buyer', asgId, [docId]).nextState;
  let item = findAssignment(state, asgId)!.instrumentDraft!.items[0];
  assert.ok(item.ambiguityFlags.includes('invalid_numeric_value'));
  assert.deepEqual([...item.invalidNumericFields!].sort(), [
    'maxPoints',
    'minimumThresholdMonths',
    'roleWeightPoints',
    'weightPercent',
  ]);

  // Correct only weightPercent -> warning stays for the other invalid fields.
  state = updateProposedRequirement(state, 'buyer', asgId, item.id, { weightPercent: 50 }).nextState;
  item = findAssignment(state, asgId)!.instrumentDraft!.items[0];
  assert.ok(item.ambiguityFlags.includes('invalid_numeric_value'));
  assert.ok(!item.invalidNumericFields!.includes('weightPercent'));
  assert.ok(item.invalidNumericFields!.includes('maxPoints'));
  assert.ok(item.invalidNumericFields!.includes('roleWeightPoints'));
  assert.ok(item.invalidNumericFields!.includes('minimumThresholdMonths'));
  assert.ok(
    validateInstrumentDraft(findAssignment(state, asgId)!.instrumentDraft!, 'mandatory_then_weighted').issues.some(
      (i) => i.code === 'invalid_numeric_value'
    )
  );

  // Correct maxPoints -> still flagged until role weight and threshold are corrected.
  state = updateProposedRequirement(state, 'buyer', asgId, item.id, { maxPoints: 100 }).nextState;
  item = findAssignment(state, asgId)!.instrumentDraft!.items[0];
  assert.ok(item.ambiguityFlags.includes('invalid_numeric_value'));
  assert.deepEqual([...item.invalidNumericFields!].sort(), ['minimumThresholdMonths', 'roleWeightPoints']);

  // Correct role weight at role level -> only threshold remains flagged.
  state = updateProposedRoleWeight(state, 'buyer', asgId, item.roleKey, 4).nextState;
  item = findAssignment(state, asgId)!.instrumentDraft!.items[0];
  assert.ok(item.ambiguityFlags.includes('invalid_numeric_value'));
  assert.deepEqual(item.invalidNumericFields, ['minimumThresholdMonths']);

  // Correct the last invalid field -> invalid numeric warning clears.
  state = updateProposedRequirement(state, 'buyer', asgId, item.id, { minimumThresholdMonths: 24 }).nextState;
  item = findAssignment(state, asgId)!.instrumentDraft!.items[0];
  assert.ok(!item.ambiguityFlags.includes('invalid_numeric_value'));
  assert.deepEqual(item.invalidNumericFields, []);
});

test('threshold_months scoring rule requires a valid positive threshold before approval', async () => {
  let state = createInitialDemoState();
  const draftAsg = createAssignmentDraft(state, 'buyer', {
    reference: 'GLPA-2027-THRESH',
    titleEn: 'Threshold Rule Validation',
    buyerOrgId: 'org-glpa',
    procurementType: 'technical_consultancy',
    evaluationMethod: 'mandatory_then_weighted',
    submissionsDeadline: '2027-07-20',
  });
  state = draftAsg.nextState;
  const asgId = (draftAsg.data as { assignmentId: string }).assignmentId;
  const csv = [
    'role,kind,role_weight,criterion,category,mandatory,weight_percent,max_points,threshold_months,scoring_rule,evidence,section,page',
    'Lead Engineer,expert,4,Relevant project experience,specific_experience,false,100,100,,threshold_months,Work Passport records,§3.1,p. 3',
  ].join('\n');
  const parsed = await extractTextFromBytes('threshold.csv', new TextEncoder().encode(csv));
  const attached = attachSourceDocument(state, 'buyer', asgId, {
    name: 'threshold.csv',
    category: 'evaluation_schedule',
    format: parsed.format,
    sizeBytes: csv.length,
    extractionStatus: parsed.status,
    extractionNoteEn: parsed.noteEn,
    extractionNoteFr: parsed.noteFr,
    extractedText: parsed.extractedText,
    sections: parsed.sections,
  });
  state = attached.nextState;
  const docId = (attached.data as { documentId: string }).documentId;
  state = generateInstrumentFromDocuments(state, 'buyer', asgId, [docId]).nextState;
  let item = findAssignment(state, asgId)!.instrumentDraft!.items[0];
  assert.equal(item.scoringRule, 'threshold_months');
  assert.equal(item.minimumThresholdMonths, undefined);
  assert.ok(item.ambiguityFlags.includes('missing_threshold'));

  state = updateProposedRequirement(state, 'buyer', asgId, item.id, { reviewStatus: 'accepted' }).nextState;
  let validation = validateInstrumentDraft(findAssignment(state, asgId)!.instrumentDraft!, 'mandatory_then_weighted');
  assert.equal(validation.valid, false);
  assert.ok(validation.issues.some((i) => i.code === 'missing_threshold'));
  assert.equal(applyInstrumentDraftToRubric(state, 'buyer', asgId).error, 'instrument_validation_failed');

  // Zero is not a valid positive threshold.
  state = updateProposedRequirement(state, 'buyer', asgId, item.id, { minimumThresholdMonths: 0 }).nextState;
  validation = validateInstrumentDraft(findAssignment(state, asgId)!.instrumentDraft!, 'mandatory_then_weighted');
  assert.equal(validation.valid, false);
  assert.ok(validation.issues.some((i) => i.code === 'missing_threshold'));
  assert.equal(applyInstrumentDraftToRubric(state, 'buyer', asgId).error, 'instrument_validation_failed');

  // Valid positive threshold clears the issue and allows approval.
  state = updateProposedRequirement(state, 'buyer', asgId, item.id, { minimumThresholdMonths: 24 }).nextState;
  item = findAssignment(state, asgId)!.instrumentDraft!.items[0];
  assert.ok(!item.ambiguityFlags.includes('missing_threshold'));
  assert.equal(validateInstrumentDraft(findAssignment(state, asgId)!.instrumentDraft!, 'mandatory_then_weighted').valid, true);
  const applied = applyInstrumentDraftToRubric(state, 'buyer', asgId);
  assert.equal(applied.error, undefined);
  state = applied.nextState;
  const rubric = findAssignment(state, asgId)!.rubricVersions.find(
    (r) => r.id === (applied.data as { rubricVersionId: string }).rubricVersionId
  )!;
  assert.equal(rubric.criteria[0].scoringRule, 'threshold_months');
  assert.equal(rubric.criteria[0].minimumThresholdMonths, 24);
  assert.equal(approveRubric(state, 'buyer', asgId).error, undefined);
});

test('PDF extraction labels text streams as page unknown instead of physical page numbers', async () => {
  const pdfBytes = buildMinimalPdf([
    'Key Expert 1: Water Specialist (weight: 4 points)',
    'Mandatory registration with engineering board.',
  ]);
  const pdf = await extractTextFromBytes('stream_test.pdf', pdfBytes);
  assert.equal(pdf.status, 'partial');
  assert.match(pdf.extractedText, /Text stream 1 \(page unknown\)/i);
  assert.doesNotMatch(pdf.extractedText, /--- Page 1 ---/i);

  let state = createInitialDemoState();
  const attached = attachSourceDocument(state, 'buyer', 'asg-glpa-2026-021', {
    name: 'stream_test.pdf',
    category: 'tor',
    format: pdf.format,
    sizeBytes: pdfBytes.byteLength,
    extractionStatus: pdf.status,
    extractionNoteEn: pdf.noteEn,
    extractionNoteFr: pdf.noteFr,
    extractedText: pdf.extractedText,
    sections: pdf.sections,
  });
  state = attached.nextState;
  const docId = (attached.data as { documentId: string }).documentId;
  state = generateInstrumentFromDocuments(state, 'buyer', 'asg-glpa-2026-021', [docId]).nextState;
  const items = findAssignment(state, 'asg-glpa-2026-021')!.instrumentDraft!.items;
  assert.ok(items.length >= 1);
  assert.equal(items[0].sourcePage, undefined);
  assert.equal(items[0].sourceSection, 'Text stream 1');
});
