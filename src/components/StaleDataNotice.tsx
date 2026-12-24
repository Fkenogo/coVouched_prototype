import React from 'react';

const COPY = {
  en: {
    title: 'This browser holds demo data from an earlier version',
    body: 'It predates the current rules on confirmations, certificate standing and withheld text, so it is not opened. Nothing has been changed or deleted.',
    reset: 'Reset demo data',
    warn: 'Reset replaces the saved data with the current fictional demo. Download a copy first if you want to keep it.',
    copy: 'Download a copy',
  },
  fr: {
    title: 'Ce navigateur contient des données de démonstration d’une version antérieure',
    body: 'Elles précèdent les règles actuelles sur les confirmations, la valeur des certificats et le texte masqué : elles ne sont donc pas ouvertes. Rien n’a été modifié ni supprimé.',
    reset: 'Réinitialiser les données de démonstration',
    warn: 'La réinitialisation remplace les données enregistrées par la démonstration fictive actuelle. Téléchargez d’abord une copie si vous voulez les conserver.',
    copy: 'Télécharger une copie',
  },
};

export const StaleDataNotice: React.FC<{ saved: string; onReset: () => void }> = ({ saved, onReset }) => {
  const download = () => {
    const url = URL.createObjectURL(new Blob([saved], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'covouched-saved-demo-data.json';
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <main className="mx-auto max-w-xl space-y-4 p-4" data-testid="stale-data">
      {(['en', 'fr'] as const).map((lang) => (
        <section key={lang} lang={lang} className="space-y-1">
          <h1 className="text-base font-semibold text-[#101820]">{COPY[lang].title}</h1>
          <p className="text-sm text-[#52616B]">{COPY[lang].body}</p>
          <p className="text-sm text-[#93370D]">{COPY[lang].warn}</p>
        </section>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#176480]" onClick={download}>
          {COPY.en.copy} · {COPY.fr.copy}
        </button>
        <button type="button" className="min-h-[40px] rounded bg-[#176480] px-3 text-xs font-medium text-white" onClick={onReset}>
          {COPY.en.reset} · {COPY.fr.reset}
        </button>
      </div>
    </main>
  );
};
