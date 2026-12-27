import { useMutation } from '@tanstack/react-query';
import { getHistoryPdf } from '../api/client';
import type { Motorcycle } from '../api/types';
import { ErrorMessage } from './ErrorMessage';

/** Prenese zgodovino servisov v datoteki PDF. */
export function ExportButton({ motorcycle }: { motorcycle: Motorcycle }) {
  const { id, make, model } = motorcycle;
  const download = useMutation({
    // Prenos potrebuje žeton, zato navadna povezava ne zadošča.
    mutationFn: () => getHistoryPdf(id),
    onSuccess: (pdf) => saveFile(pdf, `Servisna knjižica ${make} ${model}.pdf`),
  });

  return (
    <div className="export">
      <button
        type="button"
        disabled={download.isPending}
        onClick={() => download.mutate()}
      >
        {download.isPending ? 'Pripravljam PDF …' : 'Izvozi v PDF'}
      </button>
      {download.isError && <ErrorMessage error={download.error} />}
    </div>
  );
}

function saveFile(content: Blob, name: string): void {
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Brskalnik potrebuje naslov, dokler se prenos ne začne.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
