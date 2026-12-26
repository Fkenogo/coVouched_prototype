import type { DemoState, PersonaId } from './types';
import { hasInstitutionalPermission } from './institutional';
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
  conflictBlock,
  type EvaluationResult,
  findAssignment,
  assignmentMutationBlock,
  getActiveRubric,
  getAssignmentRole,
  actsByDelegation,
  getEvaluationState,
  getLatestDraftRubric,
  validateRubric,
} from './evaluation';

export const MAX_DOCUMENT_BYTES = 2 * 1024 * 1024; // 2 MB local-only prototype cap
export const MAX_DECOMPRESSED_BYTES = 1 * 1024 * 1024; // 1 MB decompressed stream cap
export const MAX_EXTRACTED_CHARS = 120_000;
export const MAX_PDF_STREAMS = 50;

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
  truncated?: boolean;
  noteEn: string;
  noteFr: string;
}

function splitTextIntoSections(raw: string): ExtractedDocumentSection[] {
  const normalized = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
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
    const streamMatch = line.match(/^(?:---\s*)?text stream\s*(\d+)(?:\s*\(page unknown\))?(?:\s*---)?$/i);
    if (streamMatch) {
      flush();
      currentPage = undefined;
      currentSection = `Text stream ${streamMatch[1]}`;
      continue;
    }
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
  const input = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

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

async function inflateBytes(
  data: Uint8Array,
  format: 'deflate' | 'deflate-raw',
  maxBytes = MAX_DECOMPRESSED_BYTES
): Promise<{ bytes: Uint8Array | null; truncated: boolean }> {
  if (typeof DecompressionStream === 'undefined') return { bytes: null, truncated: false };
  try {
    const stream = new DecompressionStream(format);
    const writer = stream.writable.getWriter();
    const reader = stream.readable.getReader();

    // Feed compressed input concurrently with reading so DecompressionStream
    // never deadlocks on internal backpressure when output exceeds the buffer.
    const writePromise = (async () => {
      try {
        await writer.write(new Uint8Array(data));
        await writer.close();
      } catch {
        // Expected if reader cancels early once maxBytes is reached.
      }
    })();

    const chunks: Uint8Array[] = [];
    let total = 0;
    let truncated = false;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          const remaining = maxBytes - total;
          if (remaining <= 0) {
            truncated = true;
            void reader.cancel().catch(() => undefined);
            void writer.abort().catch(() => undefined);
            break;
          }
          if (value.byteLength > remaining) {
            chunks.push(value.slice(0, remaining));
            total += remaining;
            truncated = true;
            void reader.cancel().catch(() => undefined);
            void writer.abort().catch(() => undefined);
            break;
          }
          chunks.push(value);
          total += value.byteLength;
        }
      }
    } finally {
      await writePromise;
    }

    const out = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return { bytes: out, truncated };
  } catch {
    return { bytes: null, truncated: false };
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

async function extractDocxText(bytes: Uint8Array): Promise<{ text: string | null; truncated: boolean }> {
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
    if (dataStart + compSize > bytes.byteLength) break;
    const entryName = decoder.decode(bytes.slice(nameStart, nameStart + nameLen));
    const entryData = bytes.slice(dataStart, dataStart + compSize);
    offset = dataStart + compSize;

    if (entryName === 'word/document.xml') {
      let xmlBytes: Uint8Array | null = null;
      let truncated = false;
      if (method === 0) {
        if (entryData.byteLength > MAX_DECOMPRESSED_BYTES) {
          xmlBytes = entryData.slice(0, MAX_DECOMPRESSED_BYTES);
          truncated = true;
        } else {
          xmlBytes = entryData;
        }
      } else if (method === 8) {
        const res = await inflateBytes(entryData, 'deflate-raw', MAX_DECOMPRESSED_BYTES);
        xmlBytes = res.bytes;
        truncated = res.truncated;
      }
      if (!xmlBytes) return { text: null, truncated };
      return { text: extractTextFromWordXml(decoder.decode(xmlBytes)), truncated };
    }
  }
  return { text: null, truncated: false };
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

async function extractPdfText(bytes: Uint8Array): Promise<{ text: string; truncated: boolean }> {
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const chunks: string[] = [];
  let streamNum = 0;
  let inspectedStreams = 0;
  let totalDecodedBytes = 0;
  let truncated = false;

  // Inspect each stream ... endstream block locally.
  // Because stream order does not reliably establish PDF physical page numbers,
  // streams are labeled as "Text stream N (page unknown)" rather than "Page N".
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(latin1)) !== null) {
    inspectedStreams += 1;
    if (inspectedStreams > MAX_PDF_STREAMS) {
      truncated = true;
      break;
    }
    const headerStart = Math.max(0, match.index - 220);
    const dict = latin1.slice(headerStart, match.index);
    const rawStr = match[1];
    const isFlate = /\/FlateDecode/i.test(dict);
    let streamText = rawStr;

    const remainingBytes = MAX_DECOMPRESSED_BYTES - totalDecodedBytes;
    if (remainingBytes <= 0) {
      truncated = true;
      break;
    }

    if (isFlate) {
      const startByte = match.index + match[0].indexOf(rawStr);
      const endByte = startByte + rawStr.length;
      const compressed = bytes.slice(startByte, endByte);
      const res = await inflateBytes(compressed, 'deflate', remainingBytes);
      if (!res.bytes) continue;
      if (res.truncated) truncated = true;
      totalDecodedBytes += res.bytes.byteLength;
      streamText = new TextDecoder('latin1').decode(res.bytes);
    } else if (rawStr.length > remainingBytes) {
      streamText = rawStr.slice(0, remainingBytes);
      totalDecodedBytes += remainingBytes;
      truncated = true;
    } else {
      totalDecodedBytes += rawStr.length;
    }

    const lines = extractPdfOperatorsText(streamText);
    if (lines.length > 0) {
      streamNum += 1;
      chunks.push(`--- Text stream ${streamNum} (page unknown) ---\n${lines.join('\n')}`);
    }
  }
  return { text: chunks.join('\n\n').trim(), truncated };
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
      const decoded = new TextDecoder('utf-8').decode(bytes).replace(/^\uFEFF/, '').trim();
      const truncated = decoded.length > MAX_EXTRACTED_CHARS;
      const text = decoded.slice(0, MAX_EXTRACTED_CHARS);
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
        status: truncated ? 'partial' : 'extracted',
        extractedText: text,
        sections: splitTextIntoSections(text),
        truncated,
        noteEn: truncated
          ? `Content was truncated at the ${MAX_EXTRACTED_CHARS.toLocaleString('en-US')} character local limit. Split the document or enter remaining sections manually.`
          : 'Extracted locally from plain text. No external AI service or server upload was used.',
        noteFr: truncated
          ? `Contenu tronqué à la limite locale de ${MAX_EXTRACTED_CHARS.toLocaleString('fr-FR')} caractères. Divisez le document ou saisissez le reste manuellement.`
          : 'Extrait localement depuis le texte brut. Aucun service d’IA externe ni téléversement serveur n’a été utilisé.',
      };
    }

    if (format === 'csv') {
      const decoded = new TextDecoder('utf-8').decode(bytes).replace(/^\uFEFF/, '').trim();
      const truncated = decoded.length > MAX_EXTRACTED_CHARS;
      const text = decoded.slice(0, MAX_EXTRACTED_CHARS);
      const rows = parseCsvRows(text);
      if (rows.length < 2) {
        return {
          format,
          status: 'empty',
          extractedText: text,
          sections: [],
          truncated,
          noteEn: 'CSV schedule must contain a header row and at least one requirement row.',
          noteFr: 'Le fichier CSV doit contenir une ligne d’en-tête et au moins une ligne d’exigence.',
        };
      }
      const header = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]+/g, '_'));
      const hasTitleCol = header.some((h) => ['criterion', 'requirement', 'title'].some((k) => h === k || h.includes(k)));
      if (!hasTitleCol) {
        return {
          format,
          status: 'partial',
          extractedText: text,
          sections: [{ section: 'CSV Schedule', text }],
          truncated,
          noteEn: 'CSV is missing a required criterion/requirement/title column. Add the column or enter requirements manually.',
          noteFr: 'Le CSV n’a pas de colonne critère/exigence/titre requise. Ajoutez-la ou saisissez les exigences manuellement.',
        };
      }
      const shortRows = rows.slice(1).filter((r) => r.length < header.length).length;
      const warningsEn: string[] = [];
      const warningsFr: string[] = [];
      if (truncated) {
        warningsEn.push(`truncated at ${MAX_EXTRACTED_CHARS.toLocaleString('en-US')} characters`);
        warningsFr.push(`tronqué à ${MAX_EXTRACTED_CHARS.toLocaleString('fr-FR')} caractères`);
      }
      if (shortRows > 0) {
        warningsEn.push(`${shortRows} incomplete row(s) with missing cells`);
        warningsFr.push(`${shortRows} ligne(s) incomplète(s) avec cellules manquantes`);
      }
      return {
        format,
        status: truncated || shortRows > 0 ? 'partial' : 'extracted',
        extractedText: text,
        sections: [{ section: 'CSV Schedule', text }],
        truncated,
        noteEn:
          warningsEn.length > 0
            ? `Parsed ${rows.length - 1} schedule row(s) locally from CSV (${warningsEn.join('; ')}). Review proposed weights and thresholds before approval.`
            : `Parsed ${rows.length - 1} schedule row(s) locally from CSV. Review proposed weights and thresholds before approval.`,
        noteFr:
          warningsFr.length > 0
            ? `${rows.length - 1} ligne(s) analysée(s) localement depuis le CSV (${warningsFr.join(' ; ')}). Vérifiez les poids et seuils proposés avant approbation.`
            : `${rows.length - 1} ligne(s) analysée(s) localement depuis le CSV. Vérifiez les poids et seuils proposés avant approbation.`,
      };
    }

    if (format === 'docx') {
      const docxRes = await extractDocxText(bytes);
      const rawText = docxRes.text ?? '';
      const truncated = docxRes.truncated || rawText.length > MAX_EXTRACTED_CHARS;
      const text = rawText.slice(0, MAX_EXTRACTED_CHARS);
      if (!text.trim()) {
        return {
          format,
          status: 'failed',
          extractedText: '',
          sections: [],
          truncated,
          noteEn: 'Could not extract readable text from this DOCX archive (corrupt, encrypted, or image-only). Paste text manually.',
          noteFr: 'Impossible d’extraire du texte lisible depuis ce DOCX (corrompu, chiffré ou image). Collez le texte manuellement.',
        };
      }
      return {
        format,
        status: truncated ? 'partial' : 'extracted',
        extractedText: text,
        sections: splitTextIntoSections(text),
        truncated,
        noteEn: truncated
          ? `DOCX content exceeded local extraction limits (${Math.round(MAX_DECOMPRESSED_BYTES / (1024 * 1024))} MB decompressed / ${MAX_EXTRACTED_CHARS.toLocaleString('en-US')} chars) and was truncated. Verify missing sections manually.`
          : 'Extracted locally from DOCX word/document.xml. Check citations and tables manually.',
        noteFr: truncated
          ? `Le contenu DOCX dépasse les limites locales (${Math.round(MAX_DECOMPRESSED_BYTES / (1024 * 1024))} Mo décompressés / ${MAX_EXTRACTED_CHARS.toLocaleString('fr-FR')} car.) et a été tronqué. Vérifiez les sections manquantes manuellement.`
          : 'Extrait localement depuis word/document.xml. Vérifiez les références et tableaux manuellement.',
      };
    }

    // PDF
    const pdfRes = await extractPdfText(bytes);
    const truncated = pdfRes.truncated || pdfRes.text.length > MAX_EXTRACTED_CHARS;
    const text = pdfRes.text.slice(0, MAX_EXTRACTED_CHARS);
    if (!text || text.length < 24) {
      return {
        format,
        status: 'scanned_or_unreadable',
        extractedText: text,
        sections: splitTextIntoSections(text),
        truncated,
        noteEn: 'No selectable text was found in this PDF (it may be scanned, image-only, encrypted, or use unsupported font encoding). Use the manual text entry path below.',
        noteFr: 'Aucun texte sélectionnable trouvé dans ce PDF (il peut être numérisé, chiffré ou utiliser un encodage non pris en charge). Utilisez la saisie manuelle ci-dessous.',
      };
    }
    return {
      format,
      status: 'partial',
      extractedText: text,
      sections: splitTextIntoSections(text),
      truncated,
      noteEn: truncated
        ? `PDF extraction was truncated at local limits (${MAX_PDF_STREAMS} streams / ${Math.round(MAX_DECOMPRESSED_BYTES / (1024 * 1024))} MB decoded / ${MAX_EXTRACTED_CHARS.toLocaleString('en-US')} chars). Physical page numbers cannot be established from text streams — verify citations and missing sections manually.`
        : 'Extracted selectable text streams locally from PDF. Physical page numbers cannot be established reliably from raw streams (marked as page unknown) — verify every requirement and citation before locking.',
      noteFr: truncated
        ? `Extraction PDF tronquée aux limites locales (${MAX_PDF_STREAMS} flux / ${Math.round(MAX_DECOMPRESSED_BYTES / (1024 * 1024))} Mo décodés / ${MAX_EXTRACTED_CHARS.toLocaleString('fr-FR')} car.). Les numéros de page physiques ne peuvent pas être établis — vérifiez manuellement.`
        : 'Flux de texte extraits localement depuis le PDF. Les numéros de page physiques ne sont pas fiables depuis les flux bruts (indiqués comme page inconnue) — vérifiez chaque exigence avant verrouillage.',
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

function parseStrictPositiveNumber(raw: string | undefined): { value: number | null; invalid: boolean } {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return { value: null, invalid: false };
  // Reject non-numeric junk such as "12pts", "abc", "NaN", "Infinity", negative or zero values.
  if (!/^-?\d+(?:\.\d+)?$/.test(trimmed)) return { value: null, invalid: true };
  const val = Number(trimmed);
  if (!Number.isFinite(val) || val <= 0) return { value: null, invalid: true };
  return { value: val, invalid: false };
}

function parseStrictNonNegativeNumber(raw: string | undefined): { value: number | null; invalid: boolean } {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return { value: null, invalid: false };
  if (!/^-?\d+(?:\.\d+)?$/.test(trimmed)) return { value: null, invalid: true };
  const val = Number(trimmed);
  if (!Number.isFinite(val) || val < 0) return { value: null, invalid: true };
  return { value: val, invalid: false };
}

function getConflictingRoleKeys(items: ProposedRequirementItem[]): Set<string> {
  const weightsByRole = new Map<string, Set<number>>();
  for (const item of items) {
    if (item.reviewStatus === 'rejected') continue;
    if (item.roleWeightPoints === null || !Number.isFinite(item.roleWeightPoints) || item.roleWeightPoints <= 0) {
      continue;
    }
    const set = weightsByRole.get(item.roleKey) ?? new Set<number>();
    set.add(item.roleWeightPoints);
    weightsByRole.set(item.roleKey, set);
  }
  const conflicting = new Set<string>();
  for (const [roleKey, set] of weightsByRole.entries()) {
    if (set.size > 1) conflicting.add(roleKey);
  }
  return conflicting;
}

type NumericRequirementField =
  | 'roleWeightPoints'
  | 'weightPercent'
  | 'maxPoints'
  | 'minimumThresholdMonths';

function isValidNumericField(item: ProposedRequirementItem, field: NumericRequirementField): boolean {
  const raw = item[field];
  if (field === 'weightPercent' && item.mandatory === true) return true;
  if (raw === undefined || raw === null) return true; // cleared field is not an invalid numeric value
  if (!Number.isFinite(raw) || raw <= 0) return false;
  if (field === 'weightPercent') return raw <= 100;
  return true;
}

function getInvalidNumericFields(item: ProposedRequirementItem): NumericRequirementField[] {
  if (Array.isArray(item.invalidNumericFields)) return item.invalidNumericFields;
  if (!item.ambiguityFlags.includes('invalid_numeric_value')) return [];
  // Legacy stored rows without field-level tracking: keep suspect null fields flagged until corrected.
  const inferred: NumericRequirementField[] = [];
  if (item.roleWeightPoints === null) inferred.push('roleWeightPoints');
  if (item.mandatory === false && item.weightPercent === null) inferred.push('weightPercent');
  if (item.mandatory !== true && item.maxPoints === null) inferred.push('maxPoints');
  if (item.minimumThresholdMonths === undefined) inferred.push('minimumThresholdMonths');
  return inferred.length ? inferred : ['roleWeightPoints'];
}

function hasValidThreshold(item: ProposedRequirementItem): boolean {
  return (
    item.minimumThresholdMonths !== undefined &&
    item.minimumThresholdMonths !== null &&
    Number.isFinite(item.minimumThresholdMonths) &&
    item.minimumThresholdMonths > 0
  );
}

function recomputeItemFlags(
  item: ProposedRequirementItem,
  conflictingRoles: Set<string>
): AmbiguityFlag[] {
  const flags: AmbiguityFlag[] = [];
  if (getInvalidNumericFields(item).length > 0) {
    flags.push('invalid_numeric_value');
  }
  if (item.roleWeightPoints === null || !Number.isFinite(item.roleWeightPoints) || item.roleWeightPoints <= 0) {
    flags.push('missing_role_weight');
  } else if (conflictingRoles.has(item.roleKey)) {
    flags.push('conflicting_role_weight');
  }
  if (item.mandatory === null) flags.push('ambiguous_mandatory');
  if (item.mandatory === false) {
    if (item.weightPercent === null || !Number.isFinite(item.weightPercent) || item.weightPercent <= 0 || item.weightPercent > 100) {
      flags.push('missing_criterion_weight');
    }
    if (item.maxPoints === null || !Number.isFinite(item.maxPoints) || item.maxPoints <= 0) {
      flags.push('missing_max_points');
    }
  }
  if ((item.category === 'general_experience' || item.scoringRule === 'threshold_months') && !hasValidThreshold(item)) {
    flags.push('missing_threshold');
  }
  if (!item.acceptableEvidenceEn.trim()) flags.push('missing_evidence_rule');
  return flags;
}

function recomputeAllDraftFlags(items: ProposedRequirementItem[]): ProposedRequirementItem[] {
  const conflictingRoles = getConflictingRoleKeys(items);
  return items.map((item) => ({
    ...item,
    ambiguityFlags: recomputeItemFlags(item, conflictingRoles),
  }));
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
  if (cTitle < 0) return [];
  const cCategory = idx(['category']);
  const cMandatory = idx(['mandatory', 'pass_fail', 'required']);
  const cWeight = idx(['weight_percent', 'criterion_weight', 'weight'], ['role_weight', 'position_weight']);
  const cMax = idx(['max_points', 'max']);
  const cMonths = idx(['threshold_months', 'months']);
  const cRule = idx(['scoring_rule', 'rule']);
  const cEvidence = idx(['evidence']);
  const cSection = idx(['section']);
  const cPage = idx(['page']);

  const rawItems: ProposedRequirementItem[] = [];

  for (let r = 1; r < rows.length; r += 1) {
    const row = rows[r];
    const title = (row[cTitle] ?? '').trim();
    if (!title) continue;
    const roleTitle = (cRole >= 0 ? row[cRole] ?? '' : '').trim() || 'General Requirement';
    const rawKind = (cRoleKind >= 0 ? row[cRoleKind] ?? '' : '').trim().toLowerCase();
    const roleKind: 'expert' | 'firm' =
      rawKind === 'firm' || /firm|proposal|methodology|cabinet/.test(roleTitle.toLowerCase()) ? 'firm' : 'expert';
    const rawMand = (cMandatory >= 0 ? row[cMandatory] ?? '' : '').trim().toLowerCase();
    const mandatory: boolean | null =
      rawMand === 'true' || rawMand === 'yes' || rawMand === 'mandatory'
        ? true
        : rawMand === 'false' || rawMand === 'no' || rawMand === 'scored'
          ? false
          : null;

    const roleWeightParsed = cRoleWeight >= 0 ? parseStrictPositiveNumber(row[cRoleWeight]) : { value: null, invalid: false };
    const weightParsed =
      cWeight >= 0
        ? mandatory === true
          ? parseStrictNonNegativeNumber(row[cWeight])
          : parseStrictPositiveNumber(row[cWeight])
        : { value: null, invalid: false };
    const maxParsed = cMax >= 0 ? parseStrictPositiveNumber(row[cMax]) : { value: null, invalid: false };
    const monthsParsed = cMonths >= 0 ? parseStrictPositiveNumber(row[cMonths]) : { value: null, invalid: false };

    const invalidNumericFields: NumericRequirementField[] = [];
    if (roleWeightParsed.invalid) invalidNumericFields.push('roleWeightPoints');
    if (mandatory !== true && weightParsed.invalid) invalidNumericFields.push('weightPercent');
    if (mandatory !== true && maxParsed.invalid) invalidNumericFields.push('maxPoints');
    if (monthsParsed.invalid) invalidNumericFields.push('minimumThresholdMonths');
    const hasInvalidNumeric = invalidNumericFields.length > 0;

    const roleWeightPoints = roleWeightParsed.value;
    const weightPercent = mandatory === true ? 0 : weightParsed.value;
    const maxPoints = mandatory === true ? 100 : maxParsed.value;
    const minimumThresholdMonths = monthsParsed.value ?? undefined;

    const categoryRaw = (cCategory >= 0 ? row[cCategory] ?? '' : '').trim().toLowerCase();
    const category: CriterionCategory = (
      ['qualification', 'registration', 'general_experience', 'specific_experience', 'sector_project', 'firm_experience', 'methodology', 'work_plan', 'deliverables'].includes(categoryRaw)
        ? categoryRaw
        : guessCategory(`${title} ${roleTitle}`)
    ) as CriterionCategory;
    const evidence = (cEvidence >= 0 ? row[cEvidence] ?? '' : '').trim();
    const ruleRaw = (cRule >= 0 ? row[cRule] ?? '' : '').trim().toLowerCase();
    const scoringRule: CriterionScoringRule =
      mandatory === true
        ? ruleRaw === 'threshold_months'
          ? 'threshold_months'
          : 'pass_fail'
        : ['threshold_months', 'points_scale', 'weighted_score'].includes(ruleRaw)
          ? (ruleRaw as CriterionScoringRule)
          : minimumThresholdMonths
            ? 'threshold_months'
            : 'weighted_score';

    const id = `prop-${doc.id}-row-${r}`;

    rawItems.push({
      id,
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
      maxPoints,
      weightPercent,
      scoringRule,
      acceptableEvidenceEn: evidence,
      acceptableEvidenceFr: evidence,
      sourceDocId: doc.id,
      sourceDocName: doc.name,
      sourceSection: cSection >= 0 ? (row[cSection] ?? '').trim() || `Row ${r + 1}` : `Row ${r + 1}`,
      sourcePage: cPage >= 0 ? (row[cPage] ?? '').trim() || undefined : undefined,
      sourceQuote: row.join(' | ').slice(0, 180),
      ambiguityFlags: hasInvalidNumeric ? ['invalid_numeric_value'] : [],
      invalidNumericFields,
      reviewStatus: 'pending',
    });
  }

  return recomputeAllDraftFlags(rawItems);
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

    const streamMatch = line.match(/^(?:---\s*)?text stream\s*(\d+)(?:\s*\(page unknown\))?(?:\s*---)?$/i);
    if (streamMatch) {
      currentPage = undefined;
      currentSection = `Text stream ${streamMatch[1]}`;
      continue;
    }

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
    items: recomputeAllDraftFlags(items),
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

  const roleTotals = new Map<
    string,
    { title: string; weightSum: number; hasScored: boolean; distinctRoleWeights: Set<number> }
  >();

  for (const item of active) {
    if (item.mandatory === null) {
      issues.push({
        code: 'ambiguous_mandatory',
        itemId: item.id,
        messageEn: `“${item.titleEn}”: specify whether this criterion is mandatory or scored.`,
        messageFr: `« ${item.titleFr} » : précisez si ce critère est obligatoire ou noté.`,
      });
    }
    if (
      item.roleWeightPoints === null ||
      !Number.isFinite(item.roleWeightPoints) ||
      item.roleWeightPoints <= 0
    ) {
      issues.push({
        code: 'missing_role_weight',
        itemId: item.id,
        roleKey: item.roleKey,
        messageEn: `Role “${item.roleTitleEn}” is missing a valid positive position weight.`,
        messageFr: `Le rôle « ${item.roleTitleFr} » n’a pas de pondération numérique positive valide.`,
      });
    }
    if (item.mandatory === true) {
      if (item.scoringRule !== 'pass_fail' && item.scoringRule !== 'threshold_months') {
        issues.push({
          code: 'mandatory_rule_mismatch',
          itemId: item.id,
          messageEn: `“${item.titleEn}”: mandatory criteria must use pass/fail or threshold months scoring.`,
          messageFr: `« ${item.titleFr} » : un critère obligatoire doit utiliser réussi/échec ou un seuil en mois.`,
        });
      }
      if (item.maxPoints !== null && (!Number.isFinite(item.maxPoints) || item.maxPoints <= 0)) {
        issues.push({
          code: 'missing_max_points',
          itemId: item.id,
          messageEn: `“${item.titleEn}”: maximum points must be greater than 0.`,
          messageFr: `« ${item.titleFr} » : le maximum de points doit être supérieur à 0.`,
        });
      }
    }
    if (item.mandatory === false) {
      if (item.scoringRule === 'pass_fail') {
        issues.push({
          code: 'scored_rule_mismatch',
          itemId: item.id,
          messageEn: `“${item.titleEn}”: scored criteria cannot use pass/fail scoring rule.`,
          messageFr: `« ${item.titleFr} » : un critère noté ne peut pas utiliser la règle réussi/échec.`,
        });
      }
      if (
        item.weightPercent === null ||
        !Number.isFinite(item.weightPercent) ||
        item.weightPercent <= 0 ||
        item.weightPercent > 100
      ) {
        issues.push({
          code: 'missing_criterion_weight',
          itemId: item.id,
          messageEn: `“${item.titleEn}”: enter a valid weight percentage (1–100).`,
          messageFr: `« ${item.titleFr} » : saisissez un pourcentage de pondération valide (1–100).`,
        });
      }
      if (item.maxPoints === null || !Number.isFinite(item.maxPoints) || item.maxPoints <= 0) {
        issues.push({
          code: 'missing_max_points',
          itemId: item.id,
          messageEn: `“${item.titleEn}”: enter maximum points (> 0).`,
          messageFr: `« ${item.titleFr} » : saisissez un maximum de points (> 0).`,
        });
      }
    }
    if ((item.category === 'general_experience' || item.scoringRule === 'threshold_months') && !hasValidThreshold(item)) {
      issues.push({
        code: 'missing_threshold',
        itemId: item.id,
        messageEn:
          item.scoringRule === 'threshold_months'
            ? `“${item.titleEn}”: threshold-months scoring requires a valid positive threshold in months.`
            : `“${item.titleEn}”: general experience threshold (months) is missing or invalid.`,
        messageFr:
          item.scoringRule === 'threshold_months'
            ? `« ${item.titleFr} » : la règle de seuil en mois exige un seuil positif valide en mois.`
            : `« ${item.titleFr} » : le seuil d’expérience générale (mois) est manquant ou invalide.`,
      });
    }
    if (item.ambiguityFlags.includes('invalid_numeric_value')) {
      issues.push({
        code: 'invalid_numeric_value',
        itemId: item.id,
        messageEn: `“${item.titleEn}”: contains an invalid numeric value from the source file — review and save a valid number.`,
        messageFr: `« ${item.titleFr} » : contient une valeur numérique invalide depuis la source — corrigez et enregistrez un nombre valide.`,
      });
    }

    const entry = roleTotals.get(item.roleKey) ?? {
      title: item.roleTitleEn,
      weightSum: 0,
      hasScored: false,
      distinctRoleWeights: new Set<number>(),
    };
    if (item.mandatory === false && item.weightPercent !== null && Number.isFinite(item.weightPercent) && item.weightPercent > 0) {
      entry.weightSum += item.weightPercent;
      entry.hasScored = true;
    }
    if (item.roleWeightPoints !== null && Number.isFinite(item.roleWeightPoints) && item.roleWeightPoints > 0) {
      entry.distinctRoleWeights.add(item.roleWeightPoints);
    }
    roleTotals.set(item.roleKey, entry);
  }

  for (const [roleKey, entry] of roleTotals.entries()) {
    if (entry.distinctRoleWeights.size > 1) {
      const values = Array.from(entry.distinctRoleWeights).sort((a, b) => a - b).join(', ');
      issues.push({
        code: 'inconsistent_role_weight_values',
        roleKey,
        messageEn: `Role “${entry.title}”: criteria specify conflicting role weights (${values}). Set one role weight for the entire role.`,
        messageFr: `Rôle « ${entry.title} » : les critères indiquent des poids contradictoires (${values}). Définissez un poids unique pour le rôle.`,
      });
    }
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

function requireBuyerPermission(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  permission: 'tor.manage' | 'rubric.edit'
): { assignment?: AssignmentRecord; error?: string } {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { error: mutationBlock };
  const role = getAssignmentRole(state, actor, assignment);
  if (role !== 'owner' && role !== 'chair' && !actsByDelegation(state, actor, assignment, role)) return { error: 'assignment_not_authorized' };
  if (!hasInstitutionalPermission(state, actor, assignment.buyerOrgId, permission)) {
    return { error: 'institutional_permission_required' };
  }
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
    truncated?: boolean;
    isSample?: boolean;
  }
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const check = requireBuyerPermission(state, actor, assignmentId, 'tor.manage');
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
    truncated: input.truncated,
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
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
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
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const check = requireBuyerPermission(state, actor, assignmentId, 'rubric.edit');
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

export function updateProposedRoleWeight(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  roleKey: string,
  roleWeightPoints: number | null
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const check = requireBuyerPermission(state, actor, assignmentId, 'rubric.edit');
  if (check.error || !check.assignment) return { nextState: state, error: check.error };
  const draft = check.assignment.instrumentDraft;
  if (!draft) return { nextState: state, error: 'instrument_draft_not_found' };
  const sanitized =
    roleWeightPoints !== null && Number.isFinite(roleWeightPoints) && roleWeightPoints > 0
      ? roleWeightPoints
      : null;
  const updated = draft.items.map((item) => {
    if (item.roleKey !== roleKey) return item;
    let invalidFields = getInvalidNumericFields(item);
    if (roleWeightPoints === null) {
      // Field cleared: no invalid numeric value remains (missing weight is flagged separately).
      invalidFields = invalidFields.filter((f) => f !== 'roleWeightPoints');
    } else if (sanitized !== null) {
      invalidFields = invalidFields.filter((f) => f !== 'roleWeightPoints');
    } else if (!invalidFields.includes('roleWeightPoints')) {
      invalidFields = [...invalidFields, 'roleWeightPoints'];
    }
    return {
      ...item,
      roleWeightPoints: sanitized,
      invalidNumericFields: invalidFields,
    };
  });
  return {
    nextState: updateAssignment(state, {
      ...check.assignment,
      updatedAt: state.currentReferenceDate,
      instrumentDraft: { ...draft, items: recomputeAllDraftFlags(updated) },
    }),
  };
}

export function updateProposedRequirement(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  itemId: string,
  patch: Partial<ProposedRequirementItem>
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const check = requireBuyerPermission(state, actor, assignmentId, 'rubric.edit');
  if (check.error || !check.assignment) return { nextState: state, error: check.error };
  const draft = check.assignment.instrumentDraft;
  if (!draft) return { nextState: state, error: 'instrument_draft_not_found' };

  const numericFields: NumericRequirementField[] = [
    'roleWeightPoints',
    'weightPercent',
    'maxPoints',
    'minimumThresholdMonths',
  ];

  const nextItems = draft.items.map((item) => {
    if (item.id !== itemId) return item;
    const merged: ProposedRequirementItem = { ...item, ...patch };

    if (patch.mandatory === true) {
      merged.weightPercent = 0;
      if (merged.scoringRule !== 'pass_fail' && merged.scoringRule !== 'threshold_months') {
        merged.scoringRule = 'pass_fail';
      }
      if (merged.maxPoints === null || merged.maxPoints <= 0) {
        merged.maxPoints = 100;
      }
    } else if (patch.mandatory === false) {
      if (merged.scoringRule === 'pass_fail') {
        merged.scoringRule = merged.minimumThresholdMonths ? 'threshold_months' : 'weighted_score';
      }
      if (item.mandatory === true && patch.weightPercent === undefined && merged.weightPercent === 0) {
        merged.weightPercent = null;
      }
    }

    // Only clear the invalid-numeric marker for the specific field being corrected.
    let invalidFields = getInvalidNumericFields(item);
    const touchedFields = new Set<NumericRequirementField>();
    for (const field of numericFields) {
      if (Object.prototype.hasOwnProperty.call(patch, field)) touchedFields.add(field);
    }
    if (patch.mandatory === true) touchedFields.add('weightPercent');
    for (const field of touchedFields) {
      if (isValidNumericField(merged, field)) {
        invalidFields = invalidFields.filter((f) => f !== field);
      } else if (!invalidFields.includes(field)) {
        invalidFields = [...invalidFields, field];
      }
    }
    merged.invalidNumericFields = invalidFields;

    if (!patch.reviewStatus) merged.reviewStatus = 'edited';
    return merged;
  });

  return {
    nextState: updateAssignment(state, {
      ...check.assignment,
      updatedAt: state.currentReferenceDate,
      instrumentDraft: { ...draft, items: recomputeAllDraftFlags(nextItems) },
    }),
  };
}

export function addProposedRequirement(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  item: Omit<ProposedRequirementItem, 'id' | 'ambiguityFlags' | 'reviewStatus'>
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const check = requireBuyerPermission(state, actor, assignmentId, 'rubric.edit');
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
  const scoringRule: CriterionScoringRule =
    item.mandatory === true
      ? item.scoringRule === 'threshold_months'
        ? 'threshold_months'
        : 'pass_fail'
      : item.scoringRule === 'pass_fail'
        ? item.minimumThresholdMonths
          ? 'threshold_months'
          : 'weighted_score'
        : item.scoringRule;
  const created: ProposedRequirementItem = {
    ...item,
    id,
    scoringRule,
    weightPercent: item.mandatory === true ? 0 : item.weightPercent,
    maxPoints: item.mandatory === true ? item.maxPoints ?? 100 : item.maxPoints,
    ambiguityFlags: [],
    reviewStatus: 'edited',
  };
  return {
    nextState: updateAssignment(state, {
      ...check.assignment,
      updatedAt: state.currentReferenceDate,
      instrumentDraft: {
        ...existingDraft,
        items: recomputeAllDraftFlags([...existingDraft.items, created]),
      },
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
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const check = requireBuyerPermission(state, actor, assignmentId, 'rubric.edit');
  if (check.error || !check.assignment) return { nextState: state, error: check.error };
  const draft = check.assignment.instrumentDraft;
  if (!draft) return { nextState: state, error: 'instrument_draft_not_found' };
  const remaining = draft.items.filter((i) => i.id !== itemId);
  return {
    nextState: updateAssignment(state, {
      ...check.assignment,
      updatedAt: state.currentReferenceDate,
      instrumentDraft: { ...draft, items: recomputeAllDraftFlags(remaining) },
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
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const check = requireBuyerPermission(state, actor, assignmentId, 'rubric.edit');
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

  const rubricValidation = validateRubric(nextRubric);
  if (!rubricValidation.valid) {
    return {
      nextState: state,
      error: 'instrument_validation_failed',
      data: {
        issues: rubricValidation.errors.map((code) => ({
          code,
          messageEn: `Generated rubric failed structural validation (${code}).`,
          messageFr: `La grille générée a échoué la validation structurelle (${code}).`,
        })),
      },
    };
  }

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
