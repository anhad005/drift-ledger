
import { useState } from 'react';
import { useAction } from '../api/client';

const sampleCsv = [
  'name,type,criticality,description,ownerEmail,backupEmail,ownerActivityShare,reviewEveryDays,lastReviewedAt,expiresAt,runbookUrl',
  'csv-demo-catalog,service,high,Customer catalog API,arjun@example.com,kabir@example.com,65,90,2026-11-20,2027-12-31,https://docs.example.com/catalog',
  'search-api,service,high,Duplicate asset test,arjun@example.com,kabir@example.com,65,90,2026-11-20,2027-12-31,https://docs.example.com/search',
].join('\n');

export default function ImportAssets() {
  const [csv, setCsv] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileError, setFileError] = useState('');
  const [result, setResult] = useState(null);

  const action = useAction((data) => setResult(data));

  async function loadFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setFileError('Please select a CSV file.');
      return;
    }

    try {
      setCsv(await file.text());
      setFileName(file.name);
      setFileError('');
      setResult(null);
    } catch {
      setFileError('Could not read this file.');
    }
  }

  function submit(event) {
    event.preventDefault();
    setResult(null);

    action.mutate({
      path: '/assets/import',
      method: 'POST',
      body: { csv },
    });
  }

  return (
    <section>
      <h1>Import assets</h1>
      <p>Import assets from a CSV file. Each row is validated independently.</p>

      <div className="panel">
        <label>
          Select CSV file
          <input type="file" accept=".csv,text/csv" onChange={loadFile} />
        </label>

        {fileName && <p>Selected file: {fileName}</p>}

        <label>
          CSV content
          <textarea
            value={csv}
            onChange={(e) => {
              setCsv(e.target.value);
              setResult(null);
            }}
            placeholder="Paste CSV content here..."
            required
            rows={12}
            style={{
              width: 'min(100%, 56rem)',
              minHeight: '16rem',
              padding: '.75rem',
              font: 'inherit',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
            }}
          />
        </label>

        <button
          type="button"
          onClick={() => {
            setCsv(sampleCsv);
            setFileName('sample.csv');
            setResult(null);
            setFileError('');
          }}
        >
          Load sample CSV
        </button>

        <button
          type="submit"
          disabled={action.isPending || !csv.trim()}
          onClick={submit}
        >
          {action.isPending ? 'Importing...' : 'Import CSV'}
        </button>

        {fileError && <p className="error" role="alert">{fileError}</p>}
        {action.isError && (
          <p className="error" role="alert">{action.error.message}</p>
        )}
      </div>

      {result && (
        <section aria-live="polite">
          <h2>Import results</h2>
          <p>
            Successfully imported: <strong>{result.created}</strong>
          </p>
          <p>
            Failed rows: <strong>{result.errors.length}</strong>
          </p>

          {result.errors.length > 0 ? (
            <>
              <h3>Row errors</h3>
              <ul>
                {result.errors.map((error, index) => (
                  <li key={`${error.row}-${index}`}>
                    Row {error.row}: {error.message}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>All rows were imported successfully.</p>
          )}
        </section>
      )}
    </section>
  );
}
