import { useState } from 'react';
import CodeForm from '../auth/CodeForm';
import ErrorMessage from '../ErrorMessage';

// "idle": shows the button. "confirm": a code was mailed, waiting for it.
type Step = 'idle' | 'confirm';

const FALLBACK_FILENAME = 'magicdle-data.json';

// The backend suggests a name in `Content-Disposition: attachment; filename="..."`.
function filenameFrom(response: Response): string {
  const header = response.headers.get('Content-Disposition') ?? '';
  const match = header.match(/filename="([^"]+)"/);
  return match ? match[1] : FALLBACK_FILENAME;
}

// fetch() never saves a file by itself: we hand the bytes to the browser through a temporary link.
function saveFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob); // a temporary "blob:" address pointing to the bytes in memory
  const link = document.createElement('a');
  link.href = url;
  link.download = filename; // "save this", instead of "open this"
  link.click();
  URL.revokeObjectURL(url); // free the memory
}

export function ExportDataForm() {
  const [step, setStep] = useState<Step>('idle');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function requestCode(): Promise<string | null> {
    try {
      const response = await fetch('/api/users/me/data/request', { method: 'POST' });
      const body = await response.json();
      if (!response.ok) return body.error;
      return null;
    } catch (error) {
      console.error(error);
      return 'could not reach the server';
    }
  }

  async function confirm(code: string): Promise<string | null> {
    try {
      const response = await fetch('/api/users/me/data/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      // On failure the body is JSON ({ error }); on success it's the file. Read it only one way.
      if (!response.ok) {
        const body = await response.json();
        return body.error;
      }
      saveFile(await response.blob(), filenameFrom(response));
      setStep('idle');
      setInfo('Your data was downloaded.');
      return null;
    } catch (error) {
      console.error(error);
      return 'could not reach the server';
    }
  }

  async function handleStart() {
    setError(null);
    setInfo(null);
    const err = await requestCode();
    if (err) setError(err);
    else setStep('confirm');
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold">Your data</h3>
          <p className="text-sm opacity-70">
            Download a copy of the personal data we hold about you, as a JSON file.
          </p>
        </div>
        {step === 'idle' && (
          <button type="button" className="btn btn-sm btn-outline shrink-0" onClick={handleStart}>
            Download
          </button>
        )}
      </div>
      {step === 'confirm' && (
        <>
          <p>We emailed you a code. Enter it to download your data.</p>
          <CodeForm onSubmit={confirm} onResend={requestCode} submitLabel="Download" />
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep('idle')}>
            Cancel
          </button>
        </>
      )}
      {info && <p className="text-success">{info}</p>}
      <ErrorMessage message={error} />
    </div>
  );
}
