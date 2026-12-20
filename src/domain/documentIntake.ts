import type { DemoState, PersonaId } from './types';
import type {
  AmbiguityFlag,
  AssignmentRecord,
  AssignmentSourceDocument,
  CriterionCategory,
  CriterionScoringRule,
  DocumentExtractionStatus,
  EvaluationMethod,
  ExtractedDocumentSection,
  GeneratedInstrumentDraft,
  ProposedRequirementItem,
  RubricCriterion,
  RubricRole,
  RubricVersion,
  SourceDocumentCategory,
  SourceDocumentFormat,
} from './evaluationTypes';
import {
  type EvaluationResult,
  findAssignment,
  getActiveRubric,
  getAssignmentRole,
  getEvaluationState,
  getLatestDraftRubric,
} from './evaluation';

export const MAX_DOCUMENT_BYTES = 2 * 1024 * 1024; // 2 MB local-only prototype cap
export const MAX_EXTRACTED_CHARS = 120_000;

export function detectDocumentFormat(fileName: string): SourceDocumentFormat {
  const lower = fileName.trim().toLowerCase();
  if (lower.endsWith('.pdf')) return 'pdf';
  if (lower.endsWith('.docx')) return 'docx';
  if (lower.endsWith('.txt') || lower.endsWith('.md')) return 'txt';
  if (lower.endsWith('.csv')) return 'csv';
  return 'unsupported';
}

export interface LocalExtractionResult {
  format: SourceDocumentFormat;
  status: DocumentExtractionStatus;
  extractedText: string;
  sections: ExtractedDocumentSection[];
  noteEn: string;
  noteFr: string;
}

function splitTextIntoSections(raw: string): ExtractedDocumentSection[] {
  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) return [];
  const lines = normalized.split('\n');
  const sections: ExtractedDocumentSection[] = [];
  let currentPage: number | undefined;
  let currentSection: string | undefined;
  let buffer: string[] = [];

  const flush = () => {
    const text = buffer.join('\n').trim();
    if (text) sections.push({ pageNumber: currentPage, section: currentSection, text });
    buffer = [];
  };

  for (const line of lines) {
    const pageMatch = line.match(/^(?:---\s*)?(?:page|p\.)\s*(\d+)(?:\s*---)?$/i);
    if (pageMatch) {
      flush();
      currentPage = Number(pageMatch[1]);
      continue;
    }
    const secMatch = line.match(/^(?:#{1,3}\s+)?((?:§|section\s+)\d+(?:\.\d+)*[^\n]*|\d+(?:\.\d+)+\s+[A-Z][^\n]{2,80})/i);
    if (secMatch && line.length < 120) {
      flush();
      currentSection = secMatch[1].replace(/^#+\s*/, '').trim();
      buffer.push(line);
      continue;
    }
    buffer.push(line);
  }
  flush();
  return sections;
}

export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const input = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"' && input[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

async function inflateBytes(data: Uint8Array, format: 'deflate' | 'deflate-raw'): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  try {
    const stream = new DecompressionStream(format);
    const writer = stream.writable.getWriter();
    await writer.write(new Uint8Array(data));
    await writer.close();
    const reader = stream.readable.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        total += value.byteLength;
      }
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return out;
  } catch {
    return null;
  }
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function extractTextFromWordXml(xml: string): string {
  const paragraphs = xml.split(/<\/w:p>/i);
  const lines: string[] = [];
  for (const para of paragraphs) {
    const matches = para.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/gi);
    if (!matches) continue;
    const text = matches
      .map((m) => decodeXmlEntities(m.replace(/<[^>]+>/g, '')))
      .join('')
      .trim();
    if (text) lines.push(text);
  }
  return lines.join('\n');
}

async function extractDocxText(bytes: Uint8Array): Promise<string | null> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 0;
  const decoder = new TextDecoder('utf-8');

  while (offset + 30 <= bytes.byteLength) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break; // local file header
    const method = view.getUint16(offset + 8, true);
    const compSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    if (dataStart > bytes.byteLength) break;
    const entryName = decoder.decode(bytes.slice(nameStart, nameStart + nameLen));
    const entryData = bytes.slice(dataStart, dataStart + compSize);
    offset = dataStart + compSize;

    if (entryName === 'word/document.xml') {
      let xmlBytes: Uint8Array | null = null;
      if (method === 0) xmlBytes = entryData;
      else if (method === 8) xmlBytes = await inflateBytes(entryData, 'deflate-raw');
      if (!xmlBytes) return null;
      return extractTextFromWordXml(decoder.decode(xmlBytes));
    }
  }
  return null;
}

function unescapePdfLiteral(raw: string): string {
  return raw
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\n')
    .replace(/\\t/g, ' ')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
}

function extractPdfOperatorsText(content: string): string[] {
  const parts: string[] = [];
  // Match Tj string operators including single-level nested parentheses (e.g. "(Role (weight: 4)) Tj")
  const pdfStr = '(?:\\\\.|[^\\\\()]|\\([^()]*\\))*';
  for (const m of content.matchAll(new RegExp(`\\((${pdfStr})\\)\\s*Tj`, 'g'))) {
    const s = unescapePdfLiteral(m[1]).trim();
    if (s) parts.push(s);
  }
  // Match TJ array operators: [(a) -10 (b)] TJ
  for (const m of content.matchAll(/\[([\s\S]*?)\]\s*TJ/g)) {
    const inner: string[] = [];
    for (const sm of m[1].matchAll(new RegExp(`\\((${pdfStr})\\)`, 'g'))) {
      inner.push(unescapePdfLiteral(sm[1]));
    }
    const joined = inner.join('').trim();
    if (joined) parts.push(joined);
  }
  return parts;
}

async function extractPdfText(bytes: Uint8Array): Promise<string> {
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const chunks: string[] = [];
  let pageNum = 0;

  // Inspect each stream ... endstream block locally
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(latin1)) !== null) {
    const headerStart = Math.max(0, match.index - 220);
    const dict = latin1.slice(headerStart, match.index);
    const rawStr = match[1];
    const isFlate = /\/FlateDecode/i.test(dict);
    let streamText = rawStr;

    if (isFlate) {
      const startByte = match.index + match[0].indexOf(rawStr);
      const endByte = startByte + rawStr.length;
      const compressed = bytes.slice(startByte, endByte);
      const inflated = await inflateBytes(compressed, 'deflate');
      if (!inflated) continue;
      streamText = new TextDecoder('latin1').decode(inflated);
    }

    const lines = extractPdfOperatorsText(streamText);
    if (lines.length > 0) {
      pageNum += 1;
      chunks.push(`--- Page ${pageNum} ---\n${lines.join('\n')}`);
    }
  }
  return chunks.join('\n\n').trim();
}

export async function extractTextFromBytes(
  fileName: string,
  bytes: Uint8Array
): Promise<LocalExtractionResult> {
  const format = detectDocumentFormat(fileName);
  if (bytes.byteLength === 0) {
    return {
      format,
      status: 'empty',
      extractedText: '',
      sections: [],
      noteEn: 'The uploaded file is empty (0 bytes). Upload a non-empty document or enter text manually.',
      noteFr: 'Le fichier téléversé est vide (0 octet). Téléversez un document non vide ou saisissez le texte manuellement.',
    };
  }
  if (bytes.byteLength > MAX_DOCUMENT_BYTES) {
    return {
      format,
      status: 'failed',
      extractedText: '',
      sections: [],
      noteEn: `File exceeds the local prototype limit (${Math.round(MAX_DOCUMENT_BYTES / (1024 * 1024))} MB). Split or paste relevant excerpts manually.`,
      noteFr: `Le fichier dépasse la limite locale du prototype (${Math.round(MAX_DOCUMENT_BYTES / (1024 * 1024))} Mo). Divisez le fichier ou collez les extraits manuellement.`,
    };
  }
  if (format === 'unsupported') {
    const isSpreadsheet = /\.(xlsx|xls)$/i.test(fileName);
    return {
      format: 'unsupported',
      status: 'unsupported',
      extractedText: '',
      sections: [],
      noteEn: isSpreadsheet
        ? 'XLSX/XLS spreadsheets are not parsed directly in this zero-dependency prototype. Export the schedule as CSV or enter requirements manually.'
        : 'Unsupported file format. Upload PDF, DOCX, TXT, MD or CSV, or use manual entry.',
      noteFr: isSpreadsheet
        ? 'Les fichiers XLSX/XLS ne sont pas analysés directement dans ce prototype sans dépendance. Exportez la grille en CSV ou saisissez les exigences manuellement.'
        : 'Format non pris en charge. Téléversez un PDF, DOCX, TXT, MD ou CSV, ou utilisez la saisie manuelle.',
    };
  }

  try {
    if (format === 'txt') {
      const text = new TextDecoder('utf-8').decode(bytes).trim().slice(0, MAX_EXTRACTED_CHARS);
      if (!text) {
        return {
          format,
          status: 'empty',
          extractedText: '',
          sections: [],
          noteEn: 'The text file contains no readable content.',
          noteFr: 'Le fichier texte ne contient aucun contenu lisible.',
        };
      }
      return {
        format,
        status: 'extracted',
        extractedText: text,
        sections: splitTextIntoSections(text),
        noteEn: 'Extracted locally from plain text. No external AI service or server upload was used.',
        noteFr: 'Extrait localement depuis le texte brut. Aucun service d’IA externe ni téléversement serveur n’a été utilisé.',
      };
    }

    if (format === 'csv') {
      const text = new TextDecoder('utf-8').decode(bytes).trim().slice(0, MAX_EXTRACTED_CHARS);
      const rows = parseCsvRows(text);
      if (rows.length < 2) {
        return {
          format,
          status: 'empty',
          extractedText: text,
          sections: [],
          noteEn: 'CSV schedule must contain a header row and at least one requirement row.',
          noteFr: 'Le fichier CSV doit contenir une ligne d’en-tête et au moins une ligne d’exigence.',
        };
      }
      return {
        format,
        status: 'extracted',
        extractedText: text,
        sections: [{ section: 'CSV Schedule', text }],
        noteEn: `Parsed ${rows.length - 1} schedule row(s) locally from CSV. Review proposed weights and thresholds before approval.`,
        noteFr: `${rows.length - 1} ligne(s) analysée(s) localement depuis le CSV. Vérifiez les poids et seuils proposés avant approbation.`,
      };
    }

    if (format === 'docx') {
      const text = (await extractDocxText(bytes))?.slice(0, MAX_EXTRACTED_CHARS) ?? '';
      if (!text.trim()) {
        return {
          format,
          status: 'failed',
          extractedText: '',
          sections: [],
          noteEn: 'Could not extract readable text from this DOCX archive (corrupt, encrypted, or image-only). Paste text manually.',
          noteFr: 'Impossible d’extraire du texte lisible depuis ce DOCX (corrompu, chiffré ou image). Collez le texte manuellement.',
        };
      }
      return {
        format,
        status: 'extracted',
        extractedText: text,
        sections: splitTextIntoSections(text),
        noteEn: 'Extracted locally from DOCX word/document.xml. Check citations and tables manually.',
        noteFr: 'Extrait localement depuis word/document.xml. Vérifiez les références et tableaux manuellement.',
      };
    }

    // PDF
    const text = (await extractPdfText(bytes)).slice(0, MAX_EXTRACTED_CHARS);
    if (!text || text.length < 24) {
      return {
        format,
        status: 'scanned_or_unreadable',
        extractedText: text,
        sections: splitTextIntoSections(text),
        noteEn: 'No selectable text was found in this PDF (it may be scanned, image-only, encrypted, or use unsupported font encoding). Use the manual text entry path below.',
        noteFr: 'Aucun texte sélectionnable trouvé dans ce PDF (il peut être numérisé, chiffré ou utiliser un encodage non pris en charge). Utilisez la saisie manuelle ci-dessous.',
      };
    }
    return {
      format,
      status: 'partial',
      extractedText: text,
      sections: splitTextIntoSections(text),
      noteEn: 'Extracted selectable text streams locally from PDF. Complex layouts and tables may be partial — verify every requirement and citation before locking.',
      noteFr: 'Texte sélectionnable extrait localement depuis le PDF. Les mises en page complexes peuvent être partielles — vérifiez chaque exigence et référence avant verrouillage.',
    };
  } catch {
    return {
      format,
      status: 'failed',
      extractedText: '',
      sections: [],
      noteEn: 'Local extraction failed unexpectedly. Use the manual text entry path below.',
      noteFr: 'L’extraction locale a échoué. Utilisez la saisie manuelle ci-dessous.',
    };
  }
}

function guessCategory(text: string): CriterionCategory {
  const lower = text.toLowerCase();
  if (/registration|licen[cs]e|inscription|chartered|certified body|ordre/.test(lower)) return 'registration';
  if (/degree|master|bachelor|msc|bsc|phd|diploma|qualification|diplôme/.test(lower)) return 'qualification';
  if (/general experience|overall experience|expérience générale/.test(lower)) return 'general_experience';
  if (/specific experience|leadership|comparable assignment|expérience spécifique|direction de projet/.test(lower)) return 'specific_experience';
  if (/firm experience|company experience|expérience du cabinet/.test(lower)) return 'firm_experience';
  if (/methodology|méthodologie|approach/.test(lower)) return 'methodology';
  if (/work plan|schedule|timeline|plan de travail|calendrier/.test(lower)) return 'work_plan';
  if (/deliverable|report|livrable|qa|quality assurance/.test(lower)) return 'deliverables';
  if (/sector|region|expérience sectorielle/.test(lower)) return 'sector_project';
  return 'specific_experience';
}

function slugifyRole(title: string): string {
  return `role-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'general'}`;
}

function extractMonthsThreshold(text: string): { months?: number; textEn?: string; textFr?: string } {
  const mMatch = text.match(/(?:minimum|at least|au moins|min\.?)\s*(\d{1,3})\s*(?:months?|mois)/i);
  if (mMatch) {
    const months = Number(mMatch[1]);
    return { months, textEn: `Minimum ${months} months`, textFr: `Minimum ${months} mois` };
  }
  const yMatch = text.match(/(?:minimum|at least|au moins|min\.?)\s*(\d{1,2})\s*(?:years?|ans?)/i);
  if (yMatch) {
    const years = Number(yMatch[1]);
    const months = years * 12;
    return { months, textEn: `Minimum ${years} years (${months} months)`, textFr: `Minimum ${years} ans (${months} mois)` };
  }
  return {};
}

function parseWeightPercent(text: string): number | null {
  const m = text.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
  if (!m) return null;
  const val = Number(m[1]);
  return Number.isFinite(val) && val > 0 && val <= 100 ? val : null;
}

function parseMaxPoints(text: string): number | null {
  const m = text.match(/(?:max(?:imum)?|score|points?)\s*[:=]?\s*(\d{1,3}(?:\.\d+)?)\s*(?:pts?|points?)?/i) ||
    text.match(/(\d{1,3}(?:\.\d+)?)\s*(?:pts?|points?)/i);
  if (!m) return null;
  const val = Number(m[1]);
  return Number.isFinite(val) && val > 0 && val <= 1000 ? val : null;
}

function parseRoleWeightPoints(text: string): number | null {
  const m = text.match(/(?:weight|poids|role weight)\s*[:=]?\s*(\d{1,3}(?:\.\d+)?)\s*(?:pts?|points?)?/i);
  if (!m) return null;
  const val = Number(m[1]);
  return Number.isFinite(val) && val > 0 && val <= 100 ? val : null;
}

function parseCsvScheduleRequirements(doc: AssignmentSourceDocument): ProposedRequirementItem[] {
  const rows = parseCsvRows(doc.extractedText);
  if (rows.length < 2) return [];
  const header = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]+/g, '_'));
  const idx = (names: string[], exclude: string[] = []) => {
    for (const n of names) {
      const exact = header.findIndex((h) => h === n && !exclude.includes(h));
      if (exact >= 0) return exact;
    }
    for (const n of names) {
      const partial = header.findIndex((h) => h.includes(n) && !exclude.includes(h));
      if (partial >= 0) return partial;
    }
    return -1;
  };

  const cRole = idx(['role', 'position', 'expert'], ['role_weight', 'position_weight', 'role_kind']);
  const cRoleKind = idx(['kind', 'component']);
  const cRoleWeight = idx(['role_weight', 'position_weight']);
  const cTitle = idx(['criterion', 'requirement', 'title']);
  const cCategory = idx(['category']);
  const cMandatory = idx(['mandatory', 'pass_fail', 'required']);
  const cWeight = idx(['weight_percent', 'criterion_weight', 'weight'], ['role_weight', 'position_weight']);
  const cMax = idx(['max_points', 'max']);
  const cMonths = idx(['threshold_months', 'months']);
  const cRule = idx(['scoring_rule', 'rule']);
  const cEvidence = idx(['evidence']);
  const cSection = idx(['section']);
  const cPage = idx(['page']);

  const items: ProposedRequirementItem[] = [];
  for (let r = 1; r < rows.length; r += 1) {
    const row = rows[r];
    const title = (cTitle >= 0 ? row[cTitle] : '') || '';
    if (!title) continue;
    const roleTitle = (cRole >= 0 ? row[cRole] : '') || 'General Requirement';
    const rawKind = (cRoleKind >= 0 ? row[cRoleKind] : '').toLowerCase();
    const roleKind: 'expert' | 'firm' =
      rawKind === 'firm' || /firm|proposal|methodology|cabinet/.test(roleTitle.toLowerCase()) ? 'firm' : 'expert';
    const rawMand = (cMandatory >= 0 ? row[cMandatory] : '').toLowerCase();
    const mandatory: boolean | null =
      rawMand === 'true' || rawMand === 'yes' || rawMand === 'mandatory'
        ? true
        : rawMand === 'false' || rawMand === 'no' || rawMand === 'scored'
          ? false
          : null;
    const roleWeightRaw = cRoleWeight >= 0 && row[cRoleWeight] !== '' ? Number(row[cRoleWeight]) : NaN;
    const roleWeightPoints = Number.isFinite(roleWeightRaw) && roleWeightRaw > 0 ? roleWeightRaw : null;
    const weightRaw = cWeight >= 0 && row[cWeight] !== '' ? Number(row[cWeight]) : NaN;
    const weightPercent = Number.isFinite(weightRaw) && weightRaw > 0 ? weightRaw : null;
    const maxRaw = cMax >= 0 && row[cMax] !== '' ? Number(row[cMax]) : NaN;
    const maxPoints = Number.isFinite(maxRaw) && maxRaw > 0 ? maxRaw : null;
    const monthsRaw = cMonths >= 0 && row[cMonths] !== '' ? Number(row[cMonths]) : NaN;
    const minimumThresholdMonths = Number.isFinite(monthsRaw) && monthsRaw > 0 ? monthsRaw : undefined;
    const categoryRaw = cCategory >= 0 ? row[cCategory].toLowerCase() : '';
    const category: CriterionCategory = (
      ['qualification', 'registration', 'general_experience', 'specific_experience', 'sector_project', 'firm_experience', 'methodology', 'work_plan', 'deliverables'].includes(categoryRaw)
        ? categoryRaw
        : guessCategory(`${title} ${roleTitle}`)
    ) as CriterionCategory;
    const evidence = (cEvidence >= 0 ? row[cEvidence] : '') || '';
    const ruleRaw = (cRule >= 0 ? row[cRule] : '').toLowerCase();
    const scoringRule: CriterionScoringRule =
      mandatory === true
        ? 'pass_fail'
        : ['pass_fail', 'threshold_months', 'points_scale', 'weighted_score'].includes(ruleRaw)
          ? (ruleRaw as CriterionScoringRule)
          : minimumThresholdMonths
            ? 'threshold_months'
            : 'weighted_score';

    const flags: AmbiguityFlag[] = [];
    if (roleWeightPoints === null) flags.push('missing_role_weight');
    if (mandatory === null) flags.push('ambiguous_mandatory');
    if (mandatory === false && weightPercent === null) flags.push('missing_criterion_weight');
    if (mandatory === false && maxPoints === null) flags.push('missing_max_points');
    if (category === 'general_experience' && !minimumThresholdMonths) flags.push('missing_threshold');
    if (!evidence) flags.push('missing_evidence_rule');

    items.push({
      id: `prop-${doc.id}-row-${r}`,
      roleKey: slugifyRole(roleTitle),
      roleTitleEn: roleTitle,
      roleTitleFr: roleTitle,
      roleKind,
      roleWeightPoints,
      category,
      mandatory,
      titleEn: title,
      titleFr: title,
      descriptionEn: title,
      descriptionFr: title,
      minimumThresholdMonths,
      thresholdTextEn: minimumThresholdMonths ? `Minimum ${minimumThresholdMonths} months` : undefined,
      thresholdTextFr: minimumThresholdMonths ? `Minimum ${minimumThresholdMonths} mois` : undefined,
      maxPoints: mandatory === true ? 100 : maxPoints,
      weightPercent: mandatory === true ? 0 : weightPercent,
      scoringRule,
      acceptableEvidenceEn: evidence,
      acceptableEvidenceFr: evidence,
      sourceDocId: doc.id,
      sourceDocName: doc.name,
      sourceSection: cSection >= 0 ? row[cSection] || undefined : `Row ${r + 1}`,
      sourcePage: cPage >= 0 ? row[cPage] || undefined : undefined,
      sourceQuote: row.join(' | ').slice(0, 180),
      ambiguityFlags: flags,
      reviewStatus: 'pending',
    });
  }
  return items;
}

export function parseRequirementsFromDocument(doc: AssignmentSourceDocument): {
  items: ProposedRequirementItem[];
  hasTechnicalFinancialStages: boolean | null;
  detectedStagesNoteEn?: string;
  detectedStagesNoteFr?: string;
} {
  if (!doc.extractedText.trim()) {
    return { items: [], hasTechnicalFinancialStages: null };
  }
  if (doc.format === 'csv') {
    const items = parseCsvScheduleRequirements(doc);
    const hasStages = /financial|financier|two-envelope|quality_cost|staged/i.test(doc.extractedText);
    return {
      items,
      hasTechnicalFinancialStages: hasStages ? true : null,
      detectedStagesNoteEn: hasStages
        ? 'Financial/staged keywords detected in CSV schedule; confirm gate rules manually.'
        : undefined,
      detectedStagesNoteFr: hasStages
        ? 'Mots-clés financiers/étapes détectés dans le CSV ; confirmez les règles manuellement.'
        : undefined,
    };
  }

  const lowerAll = doc.extractedText.toLowerCase();
  const hasStages =
    /sealed financial|financial envelope|two[- ]envelope|staged evaluation|technical and financial|enveloppe financière|étape financière/i.test(lowerAll);

  const items: ProposedRequirementItem[] = [];
  let currentRoleTitle = 'General Requirements';
  let currentRoleKind: 'expert' | 'firm' = 'expert';
  let currentRoleWeight: number | null = null;
  let currentPage: string | undefined;
  let currentSection: string | undefined;
  let seq = 0;

  const lines = doc.extractedText.replace(/\r\n/g, '\n').split('\n');
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const pageMatch = line.match(/^(?:---\s*)?(?:page|p\.)\s*(\d+)(?:\s*---)?$/i);
    if (pageMatch) {
      currentPage = `p. ${pageMatch[1]}`;
      continue;
    }

    const secMatch = line.match(/^(?:#{1,3}\s+)?(§\s*\d+(?:\.\d+)*|Section\s+\d+(?:\.\d+)*)/i);
    if (secMatch) {
      currentSection = secMatch[1].trim();
    }

    const roleMatch = line.match(/^(?:#{1,3}\s+)?(?:Key Expert\s*\d+|Role|Position|Component|Poste|Composante)\s*[:—-]\s*(.+)$/i);
    if (roleMatch) {
      const rest = roleMatch[1].trim();
      currentRoleWeight = parseRoleWeightPoints(rest);
      currentRoleTitle = rest.replace(/\(.*(?:weight|poids|pts|points).*\)/i, '').trim() || rest;
      currentRoleKind = /firm|proposal|methodology|cabinet|proposition/i.test(currentRoleTitle) ? 'firm' : 'expert';
      continue;
    }

    const isRequirementLine =
      /^[-*•]\s+/.test(line) ||
      /^\d+(?:\.\d+)*[.)]\s+/.test(line) ||
      /\b(mandatory|required|must|minimum|at least|qualification|registration|experience|methodology|work plan|deliverables|points?|%)\b/i.test(line);

    if (!isRequirementLine || line.length < 18) continue;

    // Skip pure section title lines that have no substance
    if (/^(?:#{1,3}\s+)?(§\s*\d+(?:\.\d+)*|Section\s+\d+(?:\.\d+)*)\s+[A-Za-z &]+$/i.test(line) && !/\d+\s*(%|pts|points|months|years)/i.test(line)) {
      continue;
    }

    seq += 1;
    const cleaned = line.replace(/^[-*•]\s+/, '').replace(/^\d+(?:\.\d+)*[.)]\s+/, '').trim();
    const category = guessCategory(cleaned);
    const isMandTrue = /\b(mandatory|pass\/fail|eliminatory|must hold|required registration|obligatoire|éliminatoire)\b/i.test(cleaned);
    const isScoredTrue = /\b(scored|weighted|weight|points?|pts|%|noté|pondéré)\b/i.test(cleaned) && !isMandTrue;
    const mandatory: boolean | null = isMandTrue ? true : isScoredTrue ? false : null;
    const thresh = extractMonthsThreshold(cleaned);
    const weightPercent = mandatory === true ? 0 : parseWeightPercent(cleaned);
    const maxPoints = mandatory === true ? 100 : parseMaxPoints(cleaned);
    const evidenceMatch = cleaned.match(/(?:evidence|proof|submit|certificate|diploma|cv|reference|attestation)[^.;]*/i);
    const acceptableEvidence = evidenceMatch ? evidenceMatch[0].trim() : '';

    const flags: AmbiguityFlag[] = [];
    if (currentRoleWeight === null) flags.push('missing_role_weight');
    if (mandatory === null) flags.push('ambiguous_mandatory');
    if (mandatory === false && weightPercent === null) flags.push('missing_criterion_weight');
    if (mandatory === false && maxPoints === null) flags.push('missing_max_points');
    if (category === 'general_experience' && !thresh.months) flags.push('missing_threshold');
    if (!acceptableEvidence) flags.push('missing_evidence_rule');

    const title = cleaned.length > 90 ? `${cleaned.slice(0, 87).trim()}…` : cleaned;
    const scoringRule: CriterionScoringRule =
      mandatory === true
        ? 'pass_fail'
        : thresh.months
          ? 'threshold_months'
          : 'weighted_score';

    items.push({
      id: `prop-${doc.id}-${seq}`,
      roleKey: slugifyRole(currentRoleTitle),
      roleTitleEn: currentRoleTitle,
      roleTitleFr: currentRoleTitle,
      roleKind: currentRoleKind,
      roleWeightPoints: currentRoleWeight,
      category,
      mandatory,
      titleEn: title,
      titleFr: title,
      descriptionEn: cleaned,
      descriptionFr: cleaned,
      minimumThresholdMonths: thresh.months,
      thresholdTextEn: thresh.textEn,
      thresholdTextFr: thresh.textFr,
      maxPoints,
      weightPercent,
      scoringRule,
      acceptableEvidenceEn: acceptableEvidence,
      acceptableEvidenceFr: acceptableEvidence,
      sourceDocId: doc.id,
      sourceDocName: doc.name,
      sourceSection: currentSection,
      sourcePage: currentPage,
      sourceQuote: cleaned.slice(0, 180),
      ambiguityFlags: flags,
      reviewStatus: 'pending',
    });
  }

  return {
    items,
    hasTechnicalFinancialStages: hasStages ? true : null,
    detectedStagesNoteEn: hasStages
      ? 'Document references technical and financial evaluation stages; confirm financial gate before approving.'
      : undefined,
    detectedStagesNoteFr: hasStages
      ? 'Le document mentionne des étapes technique et financière ; confirmez le verrou financier avant approbation.'
      : undefined,
  };
}

export interface InstrumentValidationIssue {
  code: string;
  itemId?: string;
  roleKey?: string;
  messageEn: string;
  messageFr: string;
}

export function validateInstrumentDraft(
  draft: GeneratedInstrumentDraft,
  method: EvaluationMethod
): { valid: boolean; issues: InstrumentValidationIssue[] } {
  const issues: InstrumentValidationIssue[] = [];
  const pending = draft.items.filter((i) => i.reviewStatus === 'pending');
  if (pending.length > 0) {
    issues.push({
      code: 'unresolved_items',
      messageEn: `${pending.length} proposed requirement(s) are still pending human review (accept, edit or reject).`,
      messageFr: `${pending.length} exigence(s) proposée(s) attendent encore une revue humaine (accepter, modifier ou rejeter).`,
    });
  }

  const active = draft.items.filter((i) => i.reviewStatus === 'accepted' || i.reviewStatus === 'edited');
  if (active.length === 0) {
    issues.push({
      code: 'no_accepted_items',
      messageEn: 'Accept at least one requirement before generating a draft rubric.',
      messageFr: 'Acceptez au moins une exigence avant de générer une grille brouillon.',
    });
    return { valid: false, issues };
  }

  const roleTotals = new Map<string, { title: string; weightSum: number; hasScored: boolean; roleWeight: number | null }>();

  for (const item of active) {
    if (item.mandatory === null) {
      issues.push({
        code: 'ambiguous_mandatory',
        itemId: item.id,
        messageEn: `“${item.titleEn}”: specify whether this criterion is mandatory or scored.`,
        messageFr: `« ${item.titleFr} » : précisez si ce critère est obligatoire ou noté.`,
      });
    }
    if (item.roleWeightPoints === null || item.roleWeightPoints <= 0) {
      issues.push({
        code: 'missing_role_weight',
        itemId: item.id,
        roleKey: item.roleKey,
        messageEn: `Role “${item.roleTitleEn}” is missing a numeric position weight.`,
        messageFr: `Le rôle « ${item.roleTitleFr} » n’a pas de pondération numérique.`,
      });
    }
    if (item.mandatory === false) {
      if (item.weightPercent === null || item.weightPercent <= 0) {
        issues.push({
          code: 'missing_criterion_weight',
          itemId: item.id,
          messageEn: `“${item.titleEn}”: enter a weight percentage (> 0).`,
          messageFr: `« ${item.titleFr} » : saisissez un pourcentage de pondération (> 0).`,
        });
      }
      if (item.maxPoints === null || item.maxPoints <= 0) {
        issues.push({
          code: 'missing_max_points',
          itemId: item.id,
          messageEn: `“${item.titleEn}”: enter maximum points (> 0).`,
          messageFr: `« ${item.titleFr} » : saisissez un maximum de points (> 0).`,
        });
      }
    }
    if (item.category === 'general_experience' && !item.minimumThresholdMonths) {
      issues.push({
        code: 'missing_threshold',
        itemId: item.id,
        messageEn: `“${item.titleEn}”: general experience threshold (months) is missing.`,
        messageFr: `« ${item.titleFr} » : le seuil d’expérience générale (mois) est manquant.`,
      });
    }

    const entry = roleTotals.get(item.roleKey) ?? {
      title: item.roleTitleEn,
      weightSum: 0,
      hasScored: false,
      roleWeight: item.roleWeightPoints,
    };
    if (item.mandatory === false && item.weightPercent) {
      entry.weightSum += item.weightPercent;
      entry.hasScored = true;
    }
    if (entry.roleWeight === null && item.roleWeightPoints !== null) {
      entry.roleWeight = item.roleWeightPoints;
    }
    roleTotals.set(item.roleKey, entry);
  }

  for (const [roleKey, entry] of roleTotals.entries()) {
    if (entry.hasScored && Math.abs(entry.weightSum - 100) > 0.01) {
      issues.push({
        code: 'inconsistent_role_weights',
        roleKey,
        messageEn: `Role “${entry.title}”: scored criterion weights total ${entry.weightSum}% (expected 100%).`,
        messageFr: `Rôle « ${entry.title} » : le total des poids notés est de ${entry.weightSum} % (100 % attendu).`,
      });
    }
  }

  if ((method === 'staged_technical_financial' || method === 'quality_cost') && draft.hasTechnicalFinancialStages === false) {
    issues.push({
      code: 'missing_financial_stage',
      messageEn: 'Chosen evaluation method expects staged technical and financial evaluation rules.',
      messageFr: 'La méthode choisie suppose des étapes technique et financière explicites.',
    });
  }

  return { valid: issues.length === 0, issues };
}

function updateAssignment(state: DemoState, assignment: AssignmentRecord): DemoState {
  const evaluation = getEvaluationState(state);
  return {
    ...state,
    evaluation: {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignment.id ? assignment : a)),
    },
  };
}

function requireBuyerEditor(state: DemoState, actor: PersonaId, assignmentId: string): { assignment?: AssignmentRecord; error?: string } {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { error: 'assignment_not_found' };
  const role = getAssignmentRole(state, actor, assignment);
  if (role !== 'owner' && role !== 'chair') return { error: 'assignment_not_authorized' };
  return { assignment };
}

export function attachSourceDocument(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  input: {
    name: string;
    category: SourceDocumentCategory;
    format: SourceDocumentFormat;
    sizeBytes: number;
    extractionStatus: DocumentExtractionStatus;
    extractionNoteEn: string;
    extractionNoteFr: string;
    extractedText: string;
    sections: ExtractedDocumentSection[];
    isSample?: boolean;
  }
): EvaluationResult {
  const check = requireBuyerEditor(state, actor, assignmentId);
  if (check.error || !check.assignment) return { nextState: state, error: check.error };
  const assignment = check.assignment;
  const existing = assignment.sourceDocuments ?? [];
  const priorSame = existing.filter((d) => d.category === input.category && d.name === input.name);
  const version = priorSame.length > 0 ? Math.max(...priorSame.map((d) => d.version)) + 1 : 1;
  const isPublishedChange =
    assignment.status !== 'draft' &&
    (input.category === 'amendment' || input.category === 'tor' || input.category === 'evaluation_schedule');

  const doc: AssignmentSourceDocument = {
    id: `srcdoc-${assignmentId}-${existing.length + 1}`,
    assignmentId,
    name: input.name.trim(),
    category: input.category,
    format: input.format,
    version,
    sizeBytes: input.sizeBytes,
    uploadedAt: state.currentReferenceDate,
    uploadedByPersonId: actor,
    extractionStatus: input.extractionStatus,
    extractionNoteEn: input.extractionNoteEn,
    extractionNoteFr: input.extractionNoteFr,
    extractedText: input.extractedText.slice(0, MAX_EXTRACTED_CHARS),
    sections: input.sections,
    isSample: input.isSample,
    isPublishedChange,
  };

  const nextAssignment: AssignmentRecord = {
    ...assignment,
    updatedAt: state.currentReferenceDate,
    sourceDocuments: [...existing, doc],
    statusHistory: isPublishedChange
      ? [
          ...assignment.statusHistory,
          {
            status: assignment.status,
            at: state.currentReferenceDate,
            by: actor,
            reason: `Published-stage document attached for authorised review: ${doc.name} (v${doc.version}).`,
          },
        ]
      : assignment.statusHistory,
  };
  return {
    nextState: updateAssignment(state, nextAssignment),
    data: { documentId: doc.id, version: doc.version, isPublishedChange },
  };
}

export function addManualDocumentText(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  input: { name: string; category: SourceDocumentCategory; text: string }
): EvaluationResult {
  const cleaned = input.text.trim();
  if (!cleaned) return { nextState: state, error: 'manual_text_required' };
  return attachSourceDocument(state, actor, assignmentId, {
    name: input.name.trim() || 'Manual TOR Entry.txt',
    category: input.category,
    format: 'txt',
    sizeBytes: new TextEncoder().encode(cleaned).byteLength,
    extractionStatus: 'manual',
    extractionNoteEn: 'Entered manually in local browser state for human review and extraction.',
    extractionNoteFr: 'Saisi manuellement dans l’état local du navigateur pour revue humaine et extraction.',
    extractedText: cleaned,
    sections: splitTextIntoSections(cleaned),
  });
}

export function generateInstrumentFromDocuments(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  docIds: string[]
): EvaluationResult {
  const check = requireBuyerEditor(state, actor, assignmentId);
  if (check.error || !check.assignment) return { nextState: state, error: check.error };
  const assignment = check.assignment;
  const docs = (assignment.sourceDocuments ?? []).filter((d) => docIds.includes(d.id));
  if (docs.length === 0) return { nextState: state, error: 'source_documents_required' };

  const items: ProposedRequirementItem[] = [];
  let hasStages: boolean | null = null;
  let stageNoteEn: string | undefined;
  let stageNoteFr: string | undefined;

  for (const doc of docs) {
    const parsed = parseRequirementsFromDocument(doc);
    items.push(...parsed.items);
    if (parsed.hasTechnicalFinancialStages === true) {
      hasStages = true;
      stageNoteEn = parsed.detectedStagesNoteEn;
      stageNoteFr = parsed.detectedStagesNoteFr;
    }
  }

  const draft: GeneratedInstrumentDraft = {
    id: `instdraft-${assignmentId}-${Date.now()}`,
    assignmentId,
    sourceDocIds: docs.map((d) => d.id),
    createdAt: state.currentReferenceDate,
    createdByPersonId: actor,
    hasTechnicalFinancialStages: hasStages,
    detectedStagesNoteEn: stageNoteEn,
    detectedStagesNoteFr: stageNoteFr,
    items,
  };

  return {
    nextState: updateAssignment(state, {
      ...assignment,
      updatedAt: state.currentReferenceDate,
      instrumentDraft: draft,
    }),
    data: { draftId: draft.id, itemCount: items.length },
  };
}

export function updateProposedRequirement(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  itemId: string,
  patch: Partial<ProposedRequirementItem>
): EvaluationResult {
  const check = requireBuyerEditor(state, actor, assignmentId);
  if (check.error || !check.assignment) return { nextState: state, error: check.error };
  const draft = check.assignment.instrumentDraft;
  if (!draft) return { nextState: state, error: 'instrument_draft_not_found' };

  const nextItems = draft.items.map((item) => {
    if (item.id !== itemId) return item;
    const merged: ProposedRequirementItem = { ...item, ...patch };
    const flags: AmbiguityFlag[] = [];
    if (merged.roleWeightPoints === null) flags.push('missing_role_weight');
    if (merged.mandatory === null) flags.push('ambiguous_mandatory');
    if (merged.mandatory === false && merged.weightPercent === null) flags.push('missing_criterion_weight');
    if (merged.mandatory === false && merged.maxPoints === null) flags.push('missing_max_points');
    if (merged.category === 'general_experience' && !merged.minimumThresholdMonths) flags.push('missing_threshold');
    if (!merged.acceptableEvidenceEn.trim()) flags.push('missing_evidence_rule');
    merged.ambiguityFlags = flags;
    if (!patch.reviewStatus) merged.reviewStatus = 'edited';
    return merged;
  });

  return {
    nextState: updateAssignment(state, {
      ...check.assignment,
      updatedAt: state.currentReferenceDate,
      instrumentDraft: { ...draft, items: nextItems },
    }),
  };
}

export function addProposedRequirement(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  item: Omit<ProposedRequirementItem, 'id' | 'ambiguityFlags' | 'reviewStatus'>
): EvaluationResult {
  const check = requireBuyerEditor(state, actor, assignmentId);
  if (check.error || !check.assignment) return { nextState: state, error: check.error };
  const existingDraft: GeneratedInstrumentDraft = check.assignment.instrumentDraft ?? {
    id: `instdraft-${assignmentId}-manual`,
    assignmentId,
    sourceDocIds: item.sourceDocId ? [item.sourceDocId] : [],
    createdAt: state.currentReferenceDate,
    createdByPersonId: actor,
    hasTechnicalFinancialStages: null,
    items: [],
  };
  const id = `prop-manual-${existingDraft.items.length + 1}`;
  const created: ProposedRequirementItem = {
    ...item,
    id,
    ambiguityFlags: [],
    reviewStatus: 'edited',
  };
  return {
    nextState: updateAssignment(state, {
      ...check.assignment,
      updatedAt: state.currentReferenceDate,
      instrumentDraft: { ...existingDraft, items: [...existingDraft.items, created] },
    }),
    data: { itemId: id },
  };
}

export function removeProposedRequirement(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  itemId: string
): EvaluationResult {
  const check = requireBuyerEditor(state, actor, assignmentId);
  if (check.error || !check.assignment) return { nextState: state, error: check.error };
  const draft = check.assignment.instrumentDraft;
  if (!draft) return { nextState: state, error: 'instrument_draft_not_found' };
  return {
    nextState: updateAssignment(state, {
      ...check.assignment,
      updatedAt: state.currentReferenceDate,
      instrumentDraft: { ...draft, items: draft.items.filter((i) => i.id !== itemId) },
    }),
  };
}

export function applyInstrumentDraftToRubric(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  amendmentReason?: string,
  amendmentAuthority?: string
): EvaluationResult {
  const check = requireBuyerEditor(state, actor, assignmentId);
  if (check.error || !check.assignment) return { nextState: state, error: check.error };
  const assignment = check.assignment;
  const draft = assignment.instrumentDraft;
  if (!draft) return { nextState: state, error: 'instrument_draft_not_found' };

  const validation = validateInstrumentDraft(draft, assignment.evaluationMethod);
  if (!validation.valid) {
    return { nextState: state, error: 'instrument_validation_failed', data: { issues: validation.issues } };
  }

  const activeItems = draft.items.filter((i) => i.reviewStatus === 'accepted' || i.reviewStatus === 'edited');
  const rolesMap = new Map<string, RubricRole>();
  const criteria: RubricCriterion[] = [];

  for (const item of activeItems) {
    if (!rolesMap.has(item.roleKey)) {
      rolesMap.set(item.roleKey, {
        id: item.roleKey,
        titleEn: item.roleTitleEn,
        titleFr: item.roleTitleFr,
        keyExpertRef: item.roleKind === 'firm' ? 'Firm & proposal criteria' : item.roleTitleEn,
        kind: item.roleKind,
        weightPoints: item.roleWeightPoints ?? 1,
        maxScore: 100,
        vacantTreatment: 'zero_contribution',
      });
    }
    criteria.push({
      id: `c-${item.id}`,
      roleId: item.roleKey,
      category: item.category,
      mandatory: item.mandatory === true,
      titleEn: item.titleEn,
      titleFr: item.titleFr,
      descriptionEn: item.descriptionEn,
      descriptionFr: item.descriptionFr,
      minimumThresholdMonths: item.minimumThresholdMonths,
      thresholdTextEn: item.thresholdTextEn,
      thresholdTextFr: item.thresholdTextFr,
      maxPoints: item.mandatory === true ? 100 : item.maxPoints ?? 100,
      weightPercent: item.mandatory === true ? 0 : item.weightPercent ?? 0,
      scoringRule: item.scoringRule,
      acceptableEvidenceEn: item.acceptableEvidenceEn,
      acceptableEvidenceFr: item.acceptableEvidenceFr,
      sourceRef: {
        docId: item.sourceDocId,
        section: item.sourceSection,
        page: item.sourcePage,
        quote: item.sourceQuote,
      },
      relevanceKeywords: item.titleEn.toLowerCase().split(/\s+/).filter((w) => w.length > 4).slice(0, 6),
    });
  }

  const currentDraft = getLatestDraftRubric(assignment);
  const activeApproved = getActiveRubric(assignment);
  const nextVersionNumber = Math.max(...assignment.rubricVersions.map((r) => r.version), 0) + 1;

  // Never overwrite a locked/approved rubric: create a new versioned amendment draft instead!
  const targetRubricId =
    currentDraft && currentDraft.status === 'draft'
      ? currentDraft.id
      : `rubric-${assignmentId}-v${nextVersionNumber}`;

  const nextRubric: RubricVersion = {
    id: targetRubricId,
    assignmentId,
    version: currentDraft && currentDraft.status === 'draft' ? currentDraft.version : nextVersionNumber,
    status: 'draft',
    createdAt: state.currentReferenceDate,
    createdBy: actor,
    roundingDecimals: activeApproved?.roundingDecimals ?? 2,
    roles: Array.from(rolesMap.values()),
    criteria,
    amendments: activeApproved?.status === 'approved'
      ? [
          ...(activeApproved.amendments ?? []),
          {
            id: `amend-${assignmentId}-v${nextVersionNumber}`,
            versionFrom: activeApproved.version,
            versionTo: nextVersionNumber,
            reason: amendmentReason?.trim() || 'Instrument regenerated from uploaded TOR / amendment document.',
            authority: amendmentAuthority?.trim() || 'Pending authorised review',
            affectedSubmissionIds: getEvaluationState(state).submissions
              .filter((s) => s.assignmentId === assignmentId && s.status !== 'late_rejected' && s.status !== 'withdrawn')
              .map((s) => s.id),
            requiresReassessment: true,
            createdAt: state.currentReferenceDate,
            createdBy: actor,
          },
        ]
      : [],
  };

  const rubricVersions =
    currentDraft && currentDraft.status === 'draft'
      ? assignment.rubricVersions.map((r) => (r.id === currentDraft.id ? nextRubric : r))
      : [...assignment.rubricVersions, nextRubric];

  return {
    nextState: updateAssignment(state, {
      ...assignment,
      updatedAt: state.currentReferenceDate,
      rubricVersions,
      instrumentDraft: { ...draft, appliedToRubricVersionId: nextRubric.id },
    }),
    data: { rubricVersionId: nextRubric.id, version: nextRubric.version, requiresAmendmentReview: activeApproved?.status === 'approved' },
  };
}
