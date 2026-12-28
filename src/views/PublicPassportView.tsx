import { ContributionSummary, FieldScopeList } from '../components/Contribution';
import React, { useState } from 'react';
import { ExperienceTotal } from '../components/ExperienceTotal';
import { ArrowLeft, Lock, Mail, MapPin, ShieldCheck } from 'lucide-react';
import {
  DemoState,
  Language,
  PersonaId,
  RelationshipType,
  VisibilityLevel,
  projectPublicPassport,
  projectPublicSearch,
  uniqueSkills,
} from '../domain';
import { formatLocation } from '../components/PublicSummary';
import { ReviewLine, TrustChip } from '../components/TrustChip';
import { awardedLine, studyPeriod } from '../i18n/studyPeriod';
import { formatPartialDate, REFINE_COPY, presentLabel, experienceText } from '../i18n/passportRefine';
import { PassportRelationshipPanel } from '../components/PassportRelationshipPanel';
import { AttestationBreakdown, EvidenceBadge } from '../components/EvidenceBadge';
import { formatFullDate, formatMonthYear } from '../i18n/dictionary';
import { CREATION_COPY } from '../i18n/passportCreation';
import { PrivateAccess } from '../components/PrivateAccess';

const NO_FILTERS = { country: 'all', sector: 'all', skill: 'all', availability: 'all', evidenceSource: 'all' } as const;

interface PublicPassportViewProps {
  state: DemoState;
  passportId: string;
  lang: Language;
  t: (k: string) => string;
  onBack: () => void;
  onRequestAccess?: (passportId: string, purpose: string) => string | undefined;
  onCancelAccess?: (requestId: string) => void;
  onSignInAsPersona: (id: Exclude<PersonaId, 'visitor'>) => void;
  onSendEnquiry: (
    toPersonId: Exclude<PersonaId, 'visitor'>,
    purpose: string,
    message: string
  ) => void;
  onRequestRelationship: (
    to: Exclude<PersonaId, 'visitor'>,
    type: RelationshipType,
    context: string
  ) => void;
  onRespondRelationship: (relId: string, accept: boolean) => void;
  onEndorseOrRecommend: (
    kind: 'endorsement' | 'recommendation',
    p: {
      recipientId: Exclude<PersonaId, 'visitor'>;
      skillOrTitle: string;
      context: string;
      body?: string;
      visibility: VisibilityLevel;
    }
  ) => void;
}

export const PublicPassportView: React.FC<PublicPassportViewProps> = ({
  state,
  passportId,
  lang,
  t,
  onBack,
  onRequestAccess,
  onCancelAccess,
  onSignInAsPersona,
  onSendEnquiry,
  onRequestRelationship,
  onRespondRelationship,
  onEndorseOrRecommend,
}) => {
  const projection = projectPublicPassport(state, passportId, state.activePersona);
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);
  const [purpose, setPurpose] = useState('');
  const [message, setMessage] = useState('');
  const [sentFeedback, setSentFeedback] = useState(false);

  if (!projection.authorized) {
    const summary = projectPublicSearch(state, '', NO_FILTERS).find((x) => x.passportId === passportId);
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#176480]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t('nav.back')}</span>
        </button>

        {summary ? (
          <PrivateAccess state={state} item={summary} lang={lang} t={t} onRequest={onRequestAccess} onCancel={onCancelAccess} />
        ) : (
          <div className="rounded-lg border border-[#D9E0E3] bg-white p-6">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-5 w-5 text-[#52616B]" aria-hidden="true" />
              <div>
                <h1 className="text-lg font-semibold text-[#101820]">{t('passport.deniedTitle')}</h1>
                <p className="mt-1 text-sm text-[#52616B]">{t('passport.deniedBody')}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const handleEnquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purpose.trim() || !message.trim()) return;
    onSendEnquiry(projection.ownerId, purpose, message);
    setPurpose('');
    setMessage('');
    setShowEnquiryModal(false);
    setSentFeedback(true);
  };

  const r = REFINE_COPY[lang];
  const location = formatLocation(projection.city, projection.country);
  // Only skills already shown to this viewer, so endorsing never reveals anything private.
  const shownSkills = uniqueSkills([
    ...projection.skills,
    ...projection.records.flatMap((x) => x.activeVersion.skills),
    ...projection.qualifications.flatMap((x) => x.skills),
  ]);

  const privateHolder = state.passports.find((p) => p.id === passportId)?.visibility === 'private';
  const connected = state.relationships.some(
    (x) => x.status === 'accepted' && [x.fromPersonId, x.toPersonId].includes(state.activePersona as never) && [x.fromPersonId, x.toPersonId].includes(projection.ownerId)
  );

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#176480]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{t('nav.back')}</span>
      </button>

      {sentFeedback && (
        <div
          role="status"
          className="rounded border border-[#C5DEC0] bg-[#EEF5EC] px-4 py-2.5 text-sm font-medium text-[#35642B]"
        >
          {t('passport.enquirySent')}
        </div>
      )}

      {/* Identity & Overview */}
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            {projection.photo && (
              <img src={projection.photo} alt={r.photo.alt(projection.fullName)} data-testid="public-photo" className="h-16 w-16 shrink-0 rounded-full md:h-20 md:w-20" />
            )}
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold text-[#101820] md:text-2xl">
              {projection.fullName}
            </h1>
            <p className="text-sm font-medium text-[#52616B]">
              {lang === 'fr' ? projection.headlineFr : projection.headlineEn}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#52616B]">
              {location && (
                <>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {location}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              {projection.sectorEn && (
                <>
                  <span>{lang === 'fr' ? projection.sectorFr : projection.sectorEn}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span className="font-medium text-[#176480]">
                {t(`availability.${projection.availability}`)}
              </span>
            </div>
            {(projection.telephone || projection.birth) && (
              <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#52616B]">
                {projection.telephone && (
                  <div data-testid="public-telephone">
                    <dt className="inline font-medium">{r.discover.contact}: </dt>
                    <dd className="inline tabular-nums">{projection.telephone}</dd>
                  </div>
                )}
                {projection.birth && (
                  <div data-testid="public-birth">
                    <dt className="inline font-medium">{'age' in projection.birth ? '' : `${r.discover.birth}: `}</dt>
                    <dd className="inline">
                      {'age' in projection.birth ? r.discover.age(projection.birth.age) : formatPartialDate(projection.birth.date, lang)}
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </div>
          </div>

          {/* Approved access to a private passport is not permission to contact its holder. */}
          {state.activePersona !== projection.ownerId && !privateHolder && (
            <button
              type="button"
              onClick={() => setShowEnquiryModal(true)}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded bg-[#176480] px-4 py-2 text-sm font-medium text-white hover:bg-[#125066]"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>{t('term.collaborationEnquiry')}</span>
            </button>
          )}
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#101820]">
          {lang === 'fr' ? projection.bioFr : projection.bioEn}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#D9E0E3] pt-3 text-xs text-[#52616B]">
          <ShieldCheck className="h-4 w-4 text-[#487838]" aria-hidden="true" />
          <span className="tabular-nums font-medium text-[#101820]">
            <ExperienceTotal months={projection.uniqueMonths} incomplete={projection.monthsIncomplete} lang={lang} />
          </span>
          <span aria-hidden="true">·</span>
          <span>{t('discover.overlapNote')}</span>
        </div>

        <p className="mt-2 text-xs text-[#52616B]">{t('passport.privateBoundaryNotice')}</p>
      </section>

      {/* Work History & Attributed Evidence */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#101820]">{t('passport.workHistory')}</h2>
        {projection.records.length === 0 && projection.qualifications.length === 0 && (
          <p className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-sm text-[#52616B]" data-testid="no-public-claims">
            {r.discover.noClaims}
          </p>
        )}
        {projection.records.map((item) => {
          const v = item.activeVersion;
          return (
            <article
              key={item.recordId}
              className="rounded-lg border border-[#D9E0E3] bg-white p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[#101820]">{v.roleTitle}</h3>
                  <p className="text-sm font-medium text-[#176480]">{v.organisationName}</p>
                </div>
                <span className="flex flex-wrap items-center gap-1.5">
                  <TrustChip lang={lang} status={item.trust} />
                  {item.evidence.needsRenewedConfirmation && (
                    <EvidenceBadge category={item.evidence.primaryCategory} needsReconfirm t={t} />
                  )}
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#52616B]">
                <span>{t(`engagement.${v.engagementType}`)}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {formatMonthYear(v.startDate, lang)} —{' '}
                  {v.isOngoing ? presentLabel(lang) : formatMonthYear(v.endDate, lang)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatLocation(v.location, v.country)}</span>
                {item.versionCount > 1 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">v{v.versionNumber}</span>
                  </>
                )}
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-[#101820]">{v.description}</p>
              <p className="mt-2 text-xs text-[#52616B]">{v.skills.join(' · ')}</p>

              <ContributionSummary lang={lang} value={v} />
              <FieldScopeList lang={lang} statuses={item.fields} />
              <AttestationBreakdown evidence={item.evidence} lang={lang} t={t} />
            </article>
          );
        })}
      </section>

      {(projection.qualifications.length > 0 || projection.credentials.length > 0 || projection.languages.length > 0) && (
        <section className="grid gap-4 md:grid-cols-2" data-testid="public-edu-lang">
          {projection.qualifications.length + projection.credentials.length > 0 && (
            <div className="rounded-lg border border-[#D9E0E3] bg-white p-4">
              <h2 className="text-base font-semibold text-[#101820]">
                {lang === 'fr' ? 'Formation et qualifications' : 'Education and qualifications'}
              </h2>
              <ul className="mt-2 space-y-2">
                {projection.qualifications.map((q) => (
                  <li key={q.id} className="text-sm text-[#101820]">
                    <span className="font-semibold">{q.title}</span>
                    <span className="text-[#52616B]">
                      {' · '}
                      {q.institutionName}
                      {q.field ? ` · ${q.field}` : ''}
                    </span>
                    <span className="block text-xs tabular-nums text-[#52616B]" data-testid="public-qualification-dates">
                      {[
                        studyPeriod(lang, q),
                        q.declaredPeriod && studyPeriod(lang, q.declaredPeriod) ? `${studyPeriod(lang, q.declaredPeriod)} (${lang === 'fr' ? 'période déclarée par le titulaire' : 'period declared by the holder'})` : '',
                        awardedLine(lang, q.awardDate),
                      ].filter(Boolean).join(' · ')}
                    </span>
                    {q.skills.length > 0 && <span className="block text-xs text-[#3A4953]">{q.skills.join(' · ')}</span>}
                    <span className="mt-1 block">
                      {q.validity ? (
                        <span className="text-xs font-semibold text-[#8A4B00]" data-testid="qualification-validity">
                          {q.validity === 'revoked' ? (lang === 'fr' ? 'Révoquée par l’émetteur' : 'Revoked by the issuer') : lang === 'fr' ? 'Expirée' : 'Expired'}
                        </span>
                      ) : (
                        <TrustChip lang={lang} status={q.trust} />
                      )}
                    </span>
                    <ReviewLine lang={lang} review={q.review} />
                  </li>
                ))}
                {projection.credentials.map((q) => (
                  <li key={q.id} className="text-sm text-[#101820]" data-testid="public-credential">
                    <span className="font-semibold">{q.title}</span>
                    <span className="text-[#52616B]"> · {q.institutionName}{[studyPeriod(lang, { startDate: q.startDate, endDate: q.endDate, status: q.studyStatus }), awardedLine(lang, q.date)].filter(Boolean).map((d) => ` · ${d}`).join('')}</span>
                    <span className="block text-xs text-[#3A4953]">
                      {q.validity === 'revoked'
                        ? lang === 'fr' ? 'Révoquée par l’émetteur' : 'Revoked by the issuer'
                        : q.validity === 'expired'
                        ? lang === 'fr' ? 'Expirée' : 'Expired'
                        : q.standing === 'institution_issued'
                        ? lang === 'fr' ? 'Délivrée par l’établissement' : 'Issued by the institution'
                        : q.standing === 'institution_confirmed'
                        ? lang === 'fr' ? 'Confirmée par l’établissement' : 'Confirmed by the institution'
                        : lang === 'fr' ? 'Non confirmée par l’établissement' : 'Not confirmed by the institution'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {projection.languages.length > 0 && (
            <div className="rounded-lg border border-[#D9E0E3] bg-white p-4">
              <h2 className="text-base font-semibold text-[#101820]">{lang === 'fr' ? 'Langues' : 'Languages'}</h2>
              <ul className="mt-2 space-y-1">
                {projection.languages.map((l) => (
                  <li key={l.id} className="text-sm text-[#101820]">
                    <span className="font-semibold">{l.name}</span>
                    {l.proficiency && <span className="text-[#52616B]"> · {CREATION_COPY[lang].skills.levels[l.proficiency]}</span>}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-[#52616B]">
                {lang === 'fr' ? 'Niveaux déclarés par la personne.' : 'Levels described by the person.'}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Skills & Observed Endorsements */}
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4">
        <h2 className="text-base font-semibold text-[#101820]">{t('passport.skills')}</h2>
        <p className="mt-2 text-sm text-[#101820]">{projection.skills.join(' · ')}</p>

        {projection.endorsements.length > 0 && (
          <div className="mt-3 space-y-2 border-t border-[#D9E0E3] pt-3">
            {projection.endorsements.map((end) => (
              <div key={end.id} className="text-xs text-[#52616B]">
                <span className="font-semibold text-[#101820]">{end.skill}</span>
                <span aria-hidden="true"> · </span>
                <span>{end.endorserName}</span>
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">{formatFullDate(end.issuedAt, lang)}</span>
                <p className="mt-0.5 text-[#52616B]">{end.observedContext}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Voluntary Recommendations */}
      {projection.recommendations.length > 0 && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4">
          <h2 className="text-base font-semibold text-[#101820]">
            {t('passport.recommendations')}
          </h2>
          <div className="mt-3 space-y-3">
            {projection.recommendations.map((rec) => (
              <div key={rec.id} className="border-t border-[#D9E0E3] pt-3 first:border-t-0 first:pt-0">
                <p className="text-sm leading-relaxed text-[#101820]">“{rec.body}”</p>
                <p className="mt-1 text-xs text-[#52616B]">
                  <span className="font-medium text-[#101820]">{rec.authorName}</span> ·{' '}
                  {rec.authorRole} · {rec.context} ·{' '}
                  <span className="tabular-nums">{formatFullDate(rec.issuedAt, lang)}</span>
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {(!privateHolder || connected) && (
        <PassportRelationshipPanel
          state={state}
          lang={lang}
          ownerId={projection.ownerId}
          ownerSkills={shownSkills}
          onRequest={onRequestRelationship}
          onRespond={onRespondRelationship}
          onEndorseOrRecommend={onEndorseOrRecommend}
        />
      )}

      {/* Collaboration enquiry / Simulated sign-in modal */}
      {showEnquiryModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#101820]/45 md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-t-2xl border border-[#D9E0E3] bg-white p-5 md:rounded-xl">
            {state.activePersona === 'visitor' ? (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-[#101820]">
                  {t('passport.signInToEnquireTitle')}
                </h2>
                <p className="text-sm text-[#52616B]">{t('passport.signInToEnquireBody')}</p>
                <div className="grid grid-cols-1 gap-2">
                  {(['grace', 'kevin', 'aline'] as const)
                    .filter((id) => id !== projection.ownerId)
                    .map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSignInAsPersona(id)}
                        className="min-h-[44px] rounded border border-[#D9E0E3] bg-white px-3 py-2 text-left text-sm font-medium text-[#101820] hover:border-[#176480]"
                      >
                        {state.people[id].fullName} — {state.people[id].country}
                      </button>
                    ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowEnquiryModal(false)}
                  className="min-h-[44px] w-full rounded border border-[#D9E0E3] bg-[#F8F8F8] text-sm font-medium text-[#52616B]"
                >
                  {t('form.cancel')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} className="space-y-4">
                <h2 className="text-base font-semibold text-[#101820]">
                  {t('term.collaborationEnquiry')} — {projection.fullName}
                </h2>
                <label className="block text-sm">
                  <span className="font-medium text-[#101820]">{t('passport.enquiryPurpose')}</span>
                  <input
                    type="text"
                    required
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="e.g. Q1 bilingual field guide consultancy"
                    className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-sm">
                  <span className="font-medium text-[#101820]">{t('passport.enquiryMessage')}</span>
                  <textarea
                    required
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="mt-1 w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm"
                  />
                </label>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEnquiryModal(false)}
                    className="min-h-[44px] rounded border border-[#D9E0E3] bg-white px-4 py-2 text-sm font-medium"
                  >
                    {t('form.cancel')}
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] rounded bg-[#176480] px-4 py-2 text-sm font-medium text-white"
                  >
                    {t('passport.sendEnquiry')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
