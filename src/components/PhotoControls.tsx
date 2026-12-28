/** Choose, preview, replace and remove the profile photograph. Local only: nothing is uploaded. */
import React, { useState } from 'react';
import type { Language } from '../domain';
import { L, primary, secondary, muted } from '../views/bidder/ui';
import { Avatar } from './PassportSummaryCard';

const SIZE = 192;

/** Re-encodes to a small square JPEG, which also drops file metadata such as location. */
async function toSquare(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export const PhotoControls: React.FC<{
  lang: Language;
  name: string;
  photo?: string;
  onSave: (dataUrl: string) => void;
}> = ({ lang, name, photo, onSave }) => {
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const choose = async (file?: File) => {
    if (!file) return;
    try {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('type');
      setPreview(await toSquare(file));
      setError('');
    } catch {
      setError(L(lang, 'Choose a PNG, JPEG or WebP picture.', 'Choisissez une image PNG, JPEG ou WebP.'));
    }
  };
  return (
    <div className="space-y-2" data-testid="photo-controls">
      <div className="flex flex-wrap items-center gap-3">
        {preview ? <img src={preview} alt={L(lang, 'Preview of the chosen photograph', 'Aperçu de la photo choisie')} data-testid="photo-preview" className="h-20 w-20 rounded-full object-cover" /> : <Avatar name={name} photo={photo} testId="profile" />}
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#101820]">{L(lang, 'Profile photograph', 'Photo de profil')}</p>
          <div className="flex flex-wrap gap-2">
            {preview ? (
              <>
                <button type="button" className={primary} data-testid="photo-use" onClick={() => { onSave(preview); setPreview(''); }}>{L(lang, 'Use this photo', 'Utiliser cette photo')}</button>
                <button type="button" className={secondary} onClick={() => setPreview('')}>{L(lang, 'Cancel', 'Annuler')}</button>
              </>
            ) : (
              <>
                <label className={`${secondary} inline-flex cursor-pointer items-center focus-within:ring-2`}>
                  {photo ? L(lang, 'Replace photo', 'Remplacer la photo') : L(lang, 'Upload photo', 'Ajouter une photo')}
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" data-testid="photo-file" onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ''; }} />
                </label>
                {photo && <button type="button" className={secondary} data-testid="photo-remove" onClick={() => onSave('')}>{L(lang, 'Remove', 'Retirer')}</button>}
              </>
            )}
          </div>
        </div>
      </div>
      {error && <p role="alert" className="text-xs text-[#B42318]">{error}</p>}
      <p className={muted}>{L(lang, 'Your profile photograph appears on your Work Passport summary card, including when your passport is private.', 'Votre photo figure sur la fiche résumée de votre Work Passport, y compris s’il est privé.')}</p>
    </div>
  );
};
