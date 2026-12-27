/** The invited person's side: review what a firm read from their CV, correct it, then accept or decline. */
import React, { useState } from 'react';
import { readClaim, type CvProfile, type DemoState, type Language, type VisibilityLevel } from '../../domain';
import { CvReviewFields } from './SavedPassports';
import { Field, L, card, input, message, muted, primary, own, secondary } from './ui';

export type ClaimAnswer = { reference: string; email: string; password: string; accept: boolean; profile?: CvProfile; visibility?: VisibilityLevel | 'firm' };

export const ClaimCv: React.FC<{ state: DemoState; lang: Language; onRespond: (answer: ClaimAnswer) => string | undefined }> = ({ state, lang, onRespond }) => {
  const [reference, setReference] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profile, setProfile] = useState<CvProfile | null>(null);
  const [firm, setFirm] = useState('');
  const [visibility, setVisibility] = useState<VisibilityLevel | 'firm'>('private');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const agency = state.organisations.some((o) => o.name === firm && o.workspaceType === 'recruitment');
  const open = () => {
    const read = readClaim(state, reference, email);
    if ('error' in read) return setError(read.error);
    setError('');
    setFirm(read.firmName);
    setProfile(read.profile);
  };
  const respond = (accept: boolean) => {
    const failed = onRespond({ reference, email, password, accept, profile: profile ?? undefined, visibility });
    if (failed) return setError(failed);
    setError('');
    setProfile(null);
    if (!accept) setDone(own(agency, L(lang, 'You declined. The extracted details have been removed from the firm’s draft.', 'Vous avez refusé. Les informations extraites ont été retirées du brouillon du cabinet.')));
  };

  return (
    <details data-testid="claim-cv" className="mt-4 rounded-2xl border border-[#D9E0E3] bg-white p-5">
      <summary className="cursor-pointer text-base font-semibold text-[#101820]">{L(lang, 'Invited to claim a Work Passport?', 'Invité à revendiquer un Passeport de travail ?')}</summary>
      <div className="mt-3 space-y-3">
        {done ? (
          <p role="status" className="text-sm">{done}</p>
        ) : !profile ? (
          <form className="space-y-3" noValidate onSubmit={(e) => { e.preventDefault(); open(); }}>
            <p className={muted}>{L(lang, 'Simulated invitation. Enter the claim reference and the email address it was sent to.', 'Invitation simulée. Saisissez la référence et l’adresse à laquelle elle a été envoyée.')}</p>
            <Field label={L(lang, 'Claim reference', 'Référence de revendication')}><input name="claimReference" className={input} value={reference} onChange={(e) => setReference(e.target.value)} /></Field>
            <Field label={L(lang, 'Your email address', 'Votre adresse électronique')}><input name="claimEmail" type="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <button type="submit" className={primary}>{L(lang, 'Review the information', 'Examiner les informations')}</button>
          </form>
        ) : (
          <div className="space-y-3">
            <p className="text-sm">{L(lang, `${firm} read these details from a CV. Nothing is published, and nothing is verified by claiming. Correct anything that is wrong.`, `${firm} a lu ces informations dans un CV. Rien n’est publié et la revendication ne vérifie rien. Corrigez toute erreur.`)}</p>
            <CvReviewFields lang={lang} organisations={state.organisations} value={profile} onChange={(p) => setProfile({ ...p, email: profile.email })} />
            <fieldset className={`${card} space-y-1 text-sm`}>
              <legend className="px-1 font-semibold">{L(lang, 'Who may see it?', 'Qui peut le voir ?')}</legend>
              {([
                ['private', 'Only me', 'Moi seulement'],
                ['firm', `Me, and ${firm} may keep using these records`, `Moi, et ${firm} peut continuer à utiliser ces éléments`],
                ['public', 'Publish my Work Passport', 'Publier mon Passeport de travail'],
              ] as const).map(([v, en, fr]) => (
                <label key={v} className="flex min-h-[36px] items-center gap-2"><input type="radio" name="claimVisibility" value={v} checked={visibility === v} onChange={() => setVisibility(v)} /> {L(lang, en, fr)}</label>
              ))}
            </fieldset>
            <Field label={L(lang, 'Choose a password to accept (synthetic, not stored)', 'Choisissez un mot de passe pour accepter (fictif, non conservé)')}><input name="claimPassword" type="password" autoComplete="new-password" className={input} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primary} data-testid="claim-accept" onClick={() => respond(true)}>{L(lang, 'Accept ownership', 'Accepter la propriété')}</button>
              <button type="button" className={secondary} data-testid="claim-decline" onClick={() => respond(false)}>{L(lang, 'Decline', 'Refuser')}</button>
            </div>
          </div>
        )}
        {error && <p role="alert" className="text-xs text-[#B42318]">{own(agency, message(lang, error))}{agency && error === 'invite_email_in_use' && ` ${L(lang, 'Sign in instead, then enter this reference under Recruitment Agencies.', 'Connectez-vous, puis saisissez la référence sous Agences de recrutement.')}`}</p>}
      </div>
    </details>
  );
};
