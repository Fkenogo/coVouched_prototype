/** Who the agency represents, the private drafts it imported, invitations and requests, and import history. */
import React, { useState } from 'react';
import {
  SAMPLE_BID_CVS,
  agencyCan,
  deleteCvDraft,
  endRepresentation,
  extractTextFromBytes,
  importBatch,
  inviteDrafts,
  listBatches,
  listDrafts,
  listRepresentations,
  loadRecruitmentExample,
  parseCv,
  resolveImportDuplicate,
  sampleImportRows,
  searchWorkPassports,
  type CvProfile,
} from '../../domain';
import { CandidateCard } from '../bidder/Discovery';
import { CvIntake } from '../bidder/SavedPassports';
import { Badge, Field, Heading, L, card, input, muted, primary, secondary, useRun, type ScreenProps } from '../bidder/ui';
import { OfferForm } from './shared';

export type TalentView = 'represented' | 'drafts' | 'invitations' | 'history';
type Panel = '' | 'bulk' | 'cv';

export const SAMPLE_DATABASE = `name,email,phone,headline,country,city,skills
Brian Ssentongo,brian.ssentongo@example.com,+256 77 111 0001,Finance Officer,Uganda,Kampala,Budgeting;Grant reporting
Faith Wanjiru,faith.wanjiru@example.com,+254 70 111 0002,Human Resources Lead,Kenya,Nairobi,Recruitment;Staff development
Olivier Ndikumana,olivier.copy@example.com,,Logistics Coordinator,Burundi,Bujumbura,Fleet management`;

/** A structured database: one person per line under a header row. Columns it does not have stay empty. */
export function rowsFromCsv(text: string): { sourceFile: string; profile: CvProfile; notInterpreted: string[] }[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const cells = (l: string) => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)].slice(0, -1).map((m) => m[1].replace(/^"|"$/g, '').replace(/""/g, '"').trim());
  const header = cells(lines[0] ?? '').map((h) => h.toLowerCase());
  return lines.slice(1).map((line, i) => {
    const row = cells(line);
    const get = (name: string) => row[header.indexOf(name)] ?? '';
    const country = (['Uganda', 'Kenya', 'Rwanda', 'Burundi'] as const).find((c) => c === get('country')) ?? '';
    return {
      sourceFile: `database row ${i + 2}`,
      notInterpreted: [],
      profile: { fullName: get('name'), email: get('email'), phone: get('phone'), headline: get('headline'), country, city: get('city'), languages: [], skills: get('skills').split(';').map((s) => s.trim()).filter(Boolean), records: [], qualifications: [] },
    };
  });
}

const BulkImport: React.FC<ScreenProps & { onImported: () => void }> = ({ state, lang, actor, orgId, update, notify, onImported }) => {
  const [csv, setCsv] = useState('');
  const { run, alert } = useRun(lang, update, notify);
  const load = (name: string, source: 'cv_collection' | 'database', rows: Parameters<typeof importBatch>[3]['rows']) =>
    run(importBatch(state, actor, orgId, { name, source, rows }), L(lang, 'Imported as private drafts. Review them before inviting anyone.', 'Importés comme brouillons privés. Vérifiez-les avant d’inviter.')) && onImported();
  const files = async (list: FileList) => {
    const rows = [];
    for (const file of Array.from(list)) {
      const read = await extractTextFromBytes(file.name, new Uint8Array(await file.arrayBuffer()));
      const { notInterpreted, ...profile } = parseCv(read.extractedText);
      rows.push({ sourceFile: file.name, profile, notInterpreted });
    }
    load(`${rows.length} CV`, 'cv_collection', rows);
  };
  return (
    <section className={`${card} space-y-3`} data-testid="bulk-import">
      <h2 className="text-base font-semibold">{L(lang, 'Bulk candidate onboarding', 'Intégration de candidats en lot')}</h2>
      <p className={muted}>{L(lang, 'Simulated import with synthetic data. Every row becomes a private draft Work Passport: nothing is published, nobody is contacted and no representation is created.', 'Import simulé avec des données fictives. Chaque ligne devient un brouillon privé : rien n’est publié, personne n’est contacté et aucune représentation n’est créée.')}</p>
      <div className="space-y-2">
        <h3 className="text-sm font-semibold">{L(lang, 'CV collection', 'Collection de CV')}</h3>
        <Field label={L(lang, 'Upload several CVs (TXT, DOCX or PDF)', 'Téléverser plusieurs CV (TXT, DOCX ou PDF)')}>
          <input type="file" multiple accept=".txt,.md,.docx,.pdf" className="block w-full text-xs" onChange={(e) => e.target.files?.length && void files(e.target.files)} />
        </Field>
        <button type="button" className={secondary} data-testid="import-sample-cvs" onClick={() => load('Synthetic CV collection', 'cv_collection', sampleImportRows())}>{L(lang, `Import ${SAMPLE_BID_CVS.length} synthetic CVs`, `Importer ${SAMPLE_BID_CVS.length} CV fictifs`)}</button>
      </div>
      <div className="space-y-2">
        <h3 className="text-sm font-semibold">{L(lang, 'Structured candidate database (CSV)', 'Base de candidats structurée (CSV)')}</h3>
        <button type="button" className={secondary} data-testid="sample-database" onClick={() => setCsv(SAMPLE_DATABASE)}>{L(lang, 'Use the synthetic database', 'Utiliser la base fictive')}</button>
        <Field label={L(lang, 'Rows: name,email,phone,headline,country,city,skills', 'Lignes : name,email,phone,headline,country,city,skills')}>
          <textarea name="csv" className={`${input} min-h-[96px] py-2 font-mono text-xs`} value={csv} onChange={(e) => setCsv(e.target.value)} />
        </Field>
        <button type="button" className={primary} data-testid="import-database" disabled={!csv.trim()} onClick={() => load('Candidate database', 'database', rowsFromCsv(csv)) && setCsv('')}>{L(lang, 'Import as private drafts', 'Importer comme brouillons privés')}</button>
      </div>
      {!agencyCan(state, actor, orgId, 'passports.intake') && <p role="status" className={muted}>{L(lang, 'Your access does not include imports.', 'Vos accès ne comprennent pas les imports.')}</p>}
      {alert}
    </section>
  );
};

export const TalentDatabase: React.FC<ScreenProps & { initialView?: TalentView; initialPanel?: Panel }> = (props) => {
  const { state, lang, actor, orgId, update, notify } = props;
  const [view, setView] = useState<TalentView>(props.initialView ?? 'represented');
  const [panel, setPanel] = useState<Panel>(props.initialPanel ?? '');
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [offering, setOffering] = useState('');
  const { run, alert } = useRun(lang, update, notify);

  const representations = listRepresentations(state, actor, orgId);
  const active = representations.filter((r) => r.status === 'active');
  const pending = representations.filter((r) => r.status === 'pending');
  const drafts = listDrafts(state, actor, orgId);
  const unclaimed = drafts.filter((d) => d.status === 'claim_sent');
  const fresh = drafts.filter((d) => d.status === 'draft');
  const batches = listBatches(state, actor, orgId);
  const mayIntake = agencyCan(state, actor, orgId, 'passports.intake');
  const readable = new Map(searchWorkPassports(state, actor, orgId, {}).map((m) => [m.personId, m]));
  const matches = (name: string, where: string, extra = '') => (!query.trim() || `${name} ${extra}`.toLowerCase().includes(query.trim().toLowerCase())) && (!country || where === country);
  const name = (id: string) => state.people[id as keyof typeof state.people]?.fullName ?? drafts.find((d) => d.id === id)?.fullName ?? '—';

  const tiles: [string, string, number, TalentView][] = [
    ['represented', L(lang, 'Represented talent', 'Talents représentés'), active.length, 'represented'],
    ['pending', L(lang, 'Pending requests', 'Demandes en attente'), pending.length, 'invitations'],
    ['unclaimed', L(lang, 'Unclaimed passports', 'Passeports non revendiqués'), unclaimed.length, 'invitations'],
    ['new', L(lang, 'New candidates', 'Nouveaux candidats'), fresh.length, 'drafts'],
  ];

  return (
    <div className="space-y-3" data-testid="talent-database">
      <Heading title={L(lang, 'Talent database', 'Base de talents')} note={L(lang, 'Representation is accepted by each person and gives no right to edit, verify or share their Work Passport. Saved Work Passports are bookmarks, kept separately.', 'Chaque personne accepte la représentation, qui ne permet ni de modifier, ni de vérifier, ni de partager son Passeport. Les Passeports enregistrés sont de simples favoris, à part.')} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map(([id, label, value, go]) => (
          <button key={id} type="button" className={`${card} text-left hover:bg-[#EEF6FA]`} data-testid={`talent-${id}`} onClick={() => setView(go)}>
            <span className={`${muted} block`}>{label}</span><span className="text-2xl font-semibold tabular-nums">{value}</span>
          </button>
        ))}
      </div>
      {/* Intake controls show only to members who may add candidates; the commands check the same permission. */}
      {!mayIntake && <p role="status" className={muted} data-testid="no-intake">{L(lang, 'Your access does not include adding or inviting candidates.', 'Vos accès ne comprennent pas l’ajout ou l’invitation de candidats.')}</p>}
      {mayIntake && <div className="flex flex-wrap gap-2">
        <button type="button" className={primary} aria-expanded={panel === 'bulk'} data-testid="open-bulk" onClick={() => setPanel(panel === 'bulk' ? '' : 'bulk')}>{L(lang, 'Bulk import candidates', 'Importer des candidats en lot')}</button>
        <button type="button" className={secondary} aria-expanded={panel === 'cv'} data-testid="open-cv" onClick={() => setPanel(panel === 'cv' ? '' : 'cv')}>{L(lang, 'Upload a CV', 'Téléverser un CV')}</button>
      </div>}
      {mayIntake && panel === 'bulk' && <BulkImport {...props} onImported={() => { setPanel(''); setView('history'); }} />}
      {mayIntake && panel === 'cv' && <CvIntake {...props} />}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {([['represented', 'Represented talent', 'Talents représentés'], ['drafts', 'Imported candidates', 'Candidats importés'], ['invitations', 'Invitations and requests', 'Invitations et demandes'], ['history', 'Import history', 'Historique des imports']] as const).map(([id, en, fr]) => (
          <button key={id} type="button" data-testid={`view-${id}`} aria-pressed={view === id} className={`${view === id ? primary : secondary} whitespace-nowrap`} onClick={() => setView(id)}>{L(lang, en, fr)}</button>
        ))}
      </div>
      {view !== 'history' && (
        <div className={`${card} grid gap-2 sm:grid-cols-2`}>
          <Field label={L(lang, 'Search by name or skill', 'Rechercher par nom ou compétence')}><input name="talentQuery" className={input} value={query} onChange={(e) => setQuery(e.target.value)} /></Field>
          <Field label={L(lang, 'Country', 'Pays')}>
            <select name="talentCountry" className={input} value={country} onChange={(e) => setCountry(e.target.value)}>
              <option value="">{L(lang, 'All', 'Tous')}</option>
              {['Burundi', 'Rwanda', 'Kenya', 'Uganda'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
        </div>
      )}
      {alert}

      {view === 'represented' && (
        <ul className="space-y-3">
          {active.length === 0 && <li className={`${card} ${muted}`}>{L(lang, 'Nobody has accepted representation yet.', 'Personne n’a encore accepté la représentation.')}</li>}
          {active.filter((r) => matches(name(r.personId), readable.get(r.personId)?.country ?? '', readable.get(r.personId)?.skills.join(' '))).map((r) => {
            const match = readable.get(r.personId);
            const actions = (
              <>
                <Badge tone="good">{L(lang, 'Represented since', 'Représenté depuis le')} {r.respondedAt}</Badge>
                <button type="button" className={secondary} onClick={() => setOffering(offering === r.personId ? '' : r.personId)}>{L(lang, 'Offer an opportunity', 'Proposer une opportunité')}</button>
                {agencyCan(state, actor, orgId, 'representation.manage') && <button type="button" className={secondary} data-testid="end-representation" onClick={() => run(endRepresentation(state, actor, r.id), L(lang, 'Representation ended.', 'Représentation terminée.'))}>{L(lang, 'End representation', 'Mettre fin')}</button>}
              </>
            );
            return (
              <React.Fragment key={r.id}>
                {match ? <CandidateCard {...props} match={match}>{actions}</CandidateCard> : (
                  <li className={`${card} space-y-2`} data-testid="candidate" data-person={r.personId}>
                    <h3 className="text-sm font-semibold">{name(r.personId)}</h3>
                    <p className={muted}>{L(lang, 'Their Work Passport is private. Representation does not open it.', 'Son Passeport est privé. La représentation n’y donne pas accès.')}</p>
                    <div className="flex flex-wrap gap-2">{actions}</div>
                  </li>
                )}
                {offering === r.personId && <li><OfferForm {...props} personIds={[r.personId]} onDone={() => setOffering('')} /></li>}
              </React.Fragment>
            );
          })}
        </ul>
      )}

      {view === 'drafts' && (
        <section className={`${card} space-y-2`} data-testid="imported-drafts">
          {drafts.length === 0 && <p className={muted}>{L(lang, 'No imported candidate.', 'Aucun candidat importé.')}</p>}
          <ul className="divide-y divide-[#D9E0E3]">
            {drafts.filter((d) => matches(d.fullName, d.country, d.skills.join(' '))).map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-2 py-2 text-xs" data-testid="draft-row">
                {mayIntake && (d.status === 'draft' || d.status === 'claim_sent') && (
                  <input type="checkbox" aria-label={L(lang, `Select ${d.fullName}`, `Sélectionner ${d.fullName}`)} checked={selected.includes(d.id)} onChange={(e) => setSelected(e.target.checked ? [...selected, d.id] : selected.filter((x) => x !== d.id))} />
                )}
                <span className="min-w-0 flex-1 break-words"><strong className="text-sm">{d.fullName || L(lang, 'Declined invitation', 'Invitation refusée')}</strong> <span className={muted}>{[d.headline, d.country, d.email || L(lang, 'no email', 'sans courriel')].filter(Boolean).join(' · ')}</span></span>
                <Badge tone={d.status === 'claimed' ? 'good' : 'warn'}>{{ draft: L(lang, 'Private draft', 'Brouillon privé'), claim_sent: L(lang, 'Invited, awaiting claim', 'Invité, en attente'), claimed: L(lang, 'Claimed', 'Revendiqué'), declined: L(lang, 'Declined: data removed', 'Refusé : données supprimées') }[d.status]}</Badge>
                {mayIntake && d.status === 'draft' && <button type="button" className={secondary} onClick={() => run(deleteCvDraft(state, actor, orgId, d.id), L(lang, 'Draft deleted.', 'Brouillon supprimé.'))}>{L(lang, 'Delete', 'Supprimer')}</button>}
              </li>
            ))}
          </ul>
          {mayIntake && drafts.length > 0 && (
            <button type="button" className={primary} data-testid="invite-selected" disabled={!selected.length} onClick={() => run(inviteDrafts(state, actor, orgId, selected.filter((id) => drafts.some((d) => d.id === id && (d.status === 'draft' || d.status === 'claim_sent')))), L(lang, 'Invitations prepared (simulated: nothing is emailed).', 'Invitations préparées (simulation : aucun courriel).')) && setSelected([])}>
              {L(lang, `Invite ${selected.length} selected to claim`, `Inviter ${selected.length} sélectionné(s)`)}
            </button>
          )}
          <p className={muted}>{L(lang, 'To correct a draft before inviting, use “Upload a CV” above: drafts are listed there with a Correct action.', 'Pour corriger un brouillon avant invitation, utilisez « Téléverser un CV » : les brouillons y figurent avec l’action Corriger.')}</p>
        </section>
      )}

      {view === 'invitations' && (
        <>
          <section className={`${card} space-y-2`} data-testid="claim-invitations">
            <h2 className="text-base font-semibold">{L(lang, 'Invitations awaiting claim', 'Invitations en attente')}</h2>
            {unclaimed.length === 0 && <p className={muted}>{L(lang, 'None.', 'Aucune.')}</p>}
            <ul className="space-y-1 text-xs">
              {unclaimed.filter((d) => matches(d.fullName, d.country)).map((d) => (
                <li key={d.id} className="break-all" data-testid="claim-row">{d.fullName} · {d.email} · <code className="font-semibold">{d.claimReference}</code></li>
              ))}
            </ul>
            <p className={muted}>{L(lang, 'The person opens a new account with the reference on the sign-in page, or signs in and enters it under Recruitment Agencies. Representation is then a separate question to them.', 'La personne ouvre un compte avec la référence depuis la page de connexion, ou se connecte et la saisit sous Agences de recrutement. La représentation lui est ensuite demandée séparément.')}</p>
          </section>
          <section className={`${card} space-y-2`} data-testid="representation-requests">
            <h2 className="text-base font-semibold">{L(lang, 'Representation requests', 'Demandes de représentation')}</h2>
            {representations.filter((r) => r.status !== 'active').length === 0 && <p className={muted}>{L(lang, 'None.', 'Aucune.')}</p>}
            <ul className="divide-y divide-[#D9E0E3] text-xs">
              {representations.filter((r) => r.status !== 'active' && matches(name(r.personId), readable.get(r.personId)?.country ?? '')).map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2" data-testid="request-row" data-status={r.status}>
                  <span className="min-w-0 break-words">{name(r.personId)} · {r.requestedAt}</span>
                  <span className="flex items-center gap-2">
                    <Badge tone={r.status === 'pending' ? 'warn' : 'plain'}>{{ pending: L(lang, 'Awaiting their decision', 'En attente de sa décision'), declined: L(lang, 'Declined', 'Refusée'), ended: r.endedBy === 'individual' ? L(lang, 'Ended by them', 'Terminée par la personne') : L(lang, 'Ended by the agency', 'Terminée par l’agence'), active: '' }[r.status]}</Badge>
                    {r.status === 'pending' && agencyCan(state, actor, orgId, 'representation.manage') && <button type="button" className={secondary} onClick={() => run(endRepresentation(state, actor, r.id), L(lang, 'Request withdrawn.', 'Demande retirée.'))}>{L(lang, 'Withdraw', 'Retirer')}</button>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {view === 'history' && (
        <section className="space-y-3" data-testid="import-history">
          {batches.length === 0 && (
            <div className={`${card} space-y-2`}>
              <p className={muted}>{L(lang, 'No import yet. The walkthrough example imports synthetic CVs, invites two and prepares one client assignment with a shortlist.', 'Aucun import. L’exemple importe des CV fictifs, en invite deux et prépare une mission cliente avec présélection.')}</p>
              <button type="button" className={secondary} data-testid="load-recruitment-example" onClick={() => run(loadRecruitmentExample(state, actor, orgId), L(lang, 'Synthetic example added.', 'Exemple fictif ajouté.'))}>{L(lang, 'Load the synthetic example', 'Charger l’exemple fictif')}</button>
            </div>
          )}
          {[...batches].reverse().map((b) => (
            <div key={b.id} className={`${card} space-y-2`} data-testid="batch">
              <h2 className="text-sm font-semibold">{b.name} <Badge>{b.items.filter((i) => i.status === 'imported').length}/{b.items.length} {L(lang, 'imported', 'importés')}</Badge></h2>
              <p className={muted}>{b.createdAt} · {state.people[b.createdByPersonId]?.fullName}</p>
              <ul className="divide-y divide-[#D9E0E3] text-xs">
                {b.items.map((i) => (
                  <li key={i.key} className="flex flex-wrap items-center justify-between gap-2 py-1.5" data-testid="batch-item" data-status={i.status}>
                    <span className="min-w-0 break-words">{i.name || (i.status === 'skipped' ? L(lang, '(details not kept)', '(détails non conservés)') : L(lang, '(no name read)', '(nom non lu)'))} {i.sourceFile && <span className={muted}>· {i.sourceFile}</span>}</span>
                    {i.status === 'possible_duplicate' ? (
                      <span className="flex flex-wrap items-center gap-2">
                        <Badge tone="warn">{i.nameOnly ? (i.matchDraftId ? L(lang, 'Same name as a draft you hold', 'Même nom qu’un brouillon détenu') : L(lang, 'Waiting: shared a name with a removed draft', 'En attente : même nom qu’un brouillon supprimé')) : L(lang, 'Possible duplicate of a published passport', 'Doublon possible d’un passeport publié')}</Badge>
                        <button type="button" className={secondary} onClick={() => run(resolveImportDuplicate(state, actor, b.id, i.key, true))}>{L(lang, 'Different person: keep draft', 'Autre personne : garder')}</button>
                        <button type="button" className={secondary} onClick={() => run(resolveImportDuplicate(state, actor, b.id, i.key, false))}>{L(lang, 'Skip', 'Ignorer')}</button>
                      </span>
                    ) : <Badge tone={i.status === 'imported' ? 'good' : 'plain'}>{{ imported: L(lang, 'Private draft', 'Brouillon privé'), already_held: L(lang, 'Already held', 'Déjà détenu'), skipped: L(lang, 'Skipped', 'Ignoré'), no_name: L(lang, 'No name: not imported', 'Sans nom : non importé') }[i.status]}</Badge>}
                  </li>
                ))}
              </ul>
              <button type="button" className={secondary} onClick={() => setView('drafts')}>{L(lang, 'Review and select for invitation', 'Vérifier et sélectionner')}</button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
