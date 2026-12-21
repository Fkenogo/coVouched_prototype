import { Country, Language, WorkRecordInput } from '../domain';

export interface SampleCvSource {
  id: 'fr_jeanne' | 'en_regional';
  language: Language;
  titleEn: string;
  titleFr: string;
  fileName: string;
  rawText: string;
  extractedHeadline: string;
  extractedRecords: (WorkRecordInput & {
    sourceExcerpt: string;
    uncertainFields: string[];
    missingNotesEn?: string;
    missingNotesFr?: string;
  })[];
}

export const SAMPLE_CVS: SampleCvSource[] = [
  {
    id: 'fr_jeanne',
    language: 'fr',
    titleEn: 'Synthetic French CV — Jeanne Habimana (Burundi)',
    titleFr: 'CV synthétique en français — Jeanne Habimana (Burundi)',
    fileName: 'CV_Jeanne_Habimana_2026_FR.pdf (fictif)',
    rawText: `JEANNE HABIMANA — Gitega, Burundi
Tél : +257 76 000 725 | Email : jeanne.habimana@example.com

EXPÉRIENCES
• Chargée de terrain en santé communautaire — Clinique Mobile Gitega
  Avril 2022 – Août 2025 (à confirmer) | Gitega
  Animation d’ateliers de prévention maternelle et suivi des relais communautaires dans 12 communes. Rédaction des rapports mensuels en français.

• Traductrice bénévole (Kirundi / Français) — Cedar Bridge Comms
  Janvier 2024 – Septembre 2024 | Gitega
  Relecture des fiches audio de sensibilisation communautaire.

FORMATION
• Attestation en coordination sanitaire de district — Institut de Santé Gitega (année non précisée)`,
    extractedHeadline: 'Chargée de terrain en santé communautaire',
    extractedRecords: [
      {
        engagementType: 'employment',
        organisationName: 'Clinique Mobile Gitega',
        roleTitle: 'Chargée de terrain en santé communautaire',
        startDate: '2022-04',
        endDate: '2025-08',
        isOngoing: false,
        location: 'Gitega',
        country: 'Burundi' as Country,
        sector: 'Community Health & Training',
        description:
          'Animation d’ateliers de prévention maternelle et suivi des relais communautaires dans 12 communes. Rédaction des rapports mensuels en français.',
        skills: ['Community Training', 'French Reporting', 'Field Data Collection'],
        visibility: 'private',
        sourceExcerpt:
          'Chargée de terrain en santé communautaire — Clinique Mobile Gitega · Avril 2022 – Août 2025 (à confirmer)',
        uncertainFields: ['endDate'],
        missingNotesEn: 'End month marked "(à confirmer)" in CV — verify before saving.',
        missingNotesFr: 'Mois de fin indiqué « (à confirmer) » sur le CV — veuillez vérifier.',
      },
      {
        engagementType: 'volunteer',
        organisationName: 'Cedar Bridge Comms',
        roleTitle: 'Traductrice bénévole (Kirundi / Français)',
        startDate: '2024-01',
        endDate: '2024-09',
        isOngoing: false,
        location: 'Gitega',
        country: 'Burundi' as Country,
        sector: 'Public Health & Development Communications',
        description: 'Relecture des fiches audio de sensibilisation communautaire.',
        skills: ['French Reporting', 'Community Training'],
        visibility: 'private',
        sourceExcerpt: 'Traductrice bénévole — Cedar Bridge Comms · Janvier 2024 – Septembre 2024',
        uncertainFields: ['organisationName'],
        missingNotesEn:
          'Organisation name may match claimed directory entry "Cedar Bridge Communications".',
        missingNotesFr:
          'Le nom peut correspondre à l’organisation « Cedar Bridge Communications ».',
      },
      {
        engagementType: 'learning',
        organisationName: 'Institut de Santé Gitega',
        roleTitle: 'Attestation en coordination sanitaire de district',
        startDate: '2023-06',
        endDate: '2023-06',
        isOngoing: false,
        location: 'Gitega',
        country: 'Burundi' as Country,
        sector: 'Community Health & Training',
        description: 'Formation certifiante en coordination sanitaire de district.',
        skills: ['District Coordination'],
        visibility: 'private',
        sourceExcerpt: 'Attestation en coordination sanitaire de district — Institut de Santé Gitega (année non précisée)',
        uncertainFields: ['startDate', 'endDate'],
        missingNotesEn: 'The year is not stated in the CV. 2023-06 is a placeholder: please correct it.',
        missingNotesFr: 'L’année n’est pas précisée dans le CV. 2023-06 est provisoire : veuillez la corriger.',
      },
    ],
  },
  {
    id: 'en_regional',
    language: 'en',
    titleEn: 'Synthetic English CV — Regional Project Coordinator',
    titleFr: 'CV synthétique en anglais — Coordinatrice de projet régional',
    fileName: 'Regional_Coordinator_Sample_EN.pdf (fictional)',
    rawText: `SYNTHETIC ENGLISH CV SAMPLE
Location: Kampala, Uganda

EXPERIENCE
• Field Monitoring Officer — Lakeview Project Studio
  Feb 2023 – Nov 2025 | Kampala & Kigali
  Coordinated district household survey teams, field data quality checks, and bilingual summary notes.

• Youth Facilitation Fellow — Great Lakes Civic Lab
  2024 – Present (start month omitted)
  Facilitated civic feedback workshops with local youth councils.

EDUCATION
• Certificate in Project Coordination — Horizon Skills Institute
  Sep – Dec 2022 | Kampala`,
    extractedHeadline: 'Field Monitoring & Facilitation Officer',
    extractedRecords: [
      {
        engagementType: 'contract',
        organisationId: 'org-lakeview',
        organisationName: 'Lakeview Project Studio',
        roleTitle: 'Field Monitoring Officer',
        startDate: '2023-02',
        endDate: '2025-11',
        isOngoing: false,
        location: 'Kampala & Kigali',
        country: 'Uganda' as Country,
        sector: 'Logistics & Programme Operations',
        description:
          'Coordinated district household survey teams, field data quality checks, and bilingual summary notes.',
        skills: ['Field Data Collection', 'Workshop Facilitation'],
        visibility: 'private',
        sourceExcerpt: 'Field Monitoring Officer — Lakeview Project Studio · Feb 2023 – Nov 2025',
        uncertainFields: [],
      },
      {
        engagementType: 'internship',
        organisationId: 'org-kivu-civic',
        organisationName: 'Great Lakes Civic Lab',
        roleTitle: 'Youth Facilitation Fellow',
        startDate: '2024-01',
        isOngoing: true,
        location: 'Kampala',
        country: 'Uganda' as Country,
        sector: 'Civic Research',
        description: 'Facilitated civic feedback workshops with local youth councils.',
        skills: ['Workshop Facilitation', 'Community Outreach'],
        visibility: 'private',
        sourceExcerpt: 'Youth Facilitation Fellow — Great Lakes Civic Lab · 2024 – Present (start month omitted)',
        uncertainFields: ['startDate'],
        missingNotesEn: 'Exact start month omitted in source CV; defaulted to 2024-01 for your correction.',
        missingNotesFr: 'Mois de début omis dans le CV ; valeur provisoire 2024-01 à corriger.',
      },
      {
        engagementType: 'learning',
        organisationName: 'Horizon Skills Institute',
        roleTitle: 'Certificate in Project Coordination',
        startDate: '2022-09',
        endDate: '2022-12',
        isOngoing: false,
        location: 'Kampala',
        country: 'Uganda' as Country,
        sector: 'Logistics & Programme Operations',
        description: 'Short course covering project planning, monitoring and reporting.',
        skills: ['Project Coordination'],
        visibility: 'private',
        sourceExcerpt: 'Certificate in Project Coordination — Horizon Skills Institute · Sep – Dec 2022',
        uncertainFields: [],
      },
    ],
  },
];

export async function simulateCvExtraction(
  sampleId: SampleCvSource['id'],
  simulateFailure = false
): Promise<{ ok: true; sample: SampleCvSource } | { ok: false; errorKey: string }> {
  await new Promise((resolve) => setTimeout(resolve, 350));
  if (simulateFailure) {
    return { ok: false, errorKey: 'cv.errorSimulated' };
  }
  const sample = SAMPLE_CVS.find((s) => s.id === sampleId) ?? SAMPLE_CVS[0];
  return { ok: true, sample };
}
