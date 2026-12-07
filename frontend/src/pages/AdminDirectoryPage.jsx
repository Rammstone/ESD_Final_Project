import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';

const PAGE_SIZE = 15;

export default function AdminDirectoryPage() {
  const [q, setQ] = useState('');
  const [year, setYear] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // Debounce typing; reset to page 1 whenever the filters change.
  const [applied, setApplied] = useState({ q: '', year: '' });
  useEffect(() => {
    const t = setTimeout(() => { setApplied({ q: q.trim(), year }); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [q, year]);

  const yearInvalid = year !== '' && !/^\d{4}$/.test(year);

  useEffect(() => {
    if (applied.year !== '' && !/^\d{4}$/.test(applied.year)) { setLoading(false); return undefined; }
    let cancelled = false;
    setLoading(true);
    api.listAlumni({ q: applied.q, graduationYear: applied.year, page, pageSize: PAGE_SIZE })
      .then((d) => { if (!cancelled) { setData(d); setError(''); } })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [applied, page]);

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div>
      <header className="profile-head">
        <h1>Alumni directory</h1>
        <p className="profile-sub">Open an alumnus to view or correct their contact details, education and organisations.</p>
      </header>

      <div className="filters" role="search">
        <div className="field">
          <label htmlFor="q">Search</label>
          <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, roll number or email" maxLength={100} />
        </div>
        <div className={`field${yearInvalid ? ' has-error' : ''}`}>
          <label htmlFor="year">Graduation year</label>
          <input id="year" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value.trim())} placeholder="2023" maxLength={4}
                 aria-invalid={yearInvalid ? 'true' : undefined} aria-describedby={yearInvalid ? 'year-err' : undefined} />
          {yearInvalid && <p className="field-error" id="year-err" role="alert">Enter a 4-digit year.</p>}
        </div>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      {data && (
        <div className={loading ? 'table-wrap is-loading' : 'table-wrap'}>
          <table className="table">
            <caption className="sr-only">Alumni</caption>
            <thead>
              <tr><th scope="col">Name</th><th scope="col">Roll number</th><th scope="col">Class of</th><th scope="col">Email</th><th scope="col">Phone</th></tr>
            </thead>
            <tbody>
              {data.items.map((a) => (
                <tr key={a.id}>
                  <th scope="row"><Link to={`/admin/alumni/${a.id}`}>{a.firstName} {a.lastName}</Link></th>
                  <td>{a.rollNumber}</td>
                  <td>{a.graduationYear ?? ''}</td>
                  <td>{a.email}</td>
                  <td>{a.contactNumber || <span className="muted">None</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.items.length === 0 && <p className="empty">No alumni match these filters. Try a shorter search or clear the year.</p>}
        </div>
      )}
      {!data && loading && <div className="state-block" role="status">Loading alumni…</div>}

      {data && data.total > 0 && (
        <nav className="pager" aria-label="Pagination">
          <button type="button" className="btn btn-sm" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span>Page {page} of {pages}, {data.total} alumni</span>
          <button type="button" className="btn btn-sm" disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)}>Next</button>
        </nav>
      )}
    </div>
  );
}
