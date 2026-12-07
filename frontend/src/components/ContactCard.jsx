import { useId, useState } from 'react';
import { api, ApiError } from '../lib/api.js';
import { normaliseContact, validateContact } from '../lib/validate.js';

export default function ContactCard({ basePath, profile, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputId = useId();

  const start = () => { setValue(profile.contactNumber || ''); setError(''); setEditing(true); };

  const save = async (e) => {
    e.preventDefault();
    const problem = validateContact(value);
    if (problem) { setError(problem); return; }
    setBusy(true);
    setError('');
    try {
      await api.updateContact(basePath, normaliseContact(value));
      setEditing(false);
      await onSaved('Contact number saved.');
    } catch (err) {
      setError(err instanceof ApiError ? (err.details.contactNumber || err.message) : 'Could not save. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card" aria-labelledby="contact-heading">
      <h2 id="contact-heading" className="card-title">Contact</h2>

      <div className="facts">
        <div>
          <p className="fact-label">Email</p>
          <p className="fact-value">{profile.email}</p>
          <p className="field-hint">This is the Google account used to sign in. Ask the Outreach office if it has to change.</p>
        </div>

        <div>
          <p className="fact-label"><label htmlFor={editing ? inputId : undefined}>Phone number</label></p>
          {editing ? (
            <form onSubmit={save} noValidate className="inline-edit">
              <input
                id={inputId}
                value={value}
                onChange={(e) => { setValue(e.target.value); setError(''); }}
                inputMode="tel"
                autoComplete="tel"
                placeholder="+91 98765 43210"
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? `${inputId}-err` : undefined}
                autoFocus
              />
              {error && <p className="field-error" id={`${inputId}-err`} role="alert">{error}</p>}
              <div className="inline-actions">
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Save number'}</button>
                <button type="button" className="btn btn-sm" onClick={() => setEditing(false)} disabled={busy}>Cancel</button>
              </div>
            </form>
          ) : (
            <>
              <p className="fact-value">{profile.contactNumber || <span className="muted">Not added yet</span>}</p>
              <button type="button" className="btn btn-sm" onClick={start}>
                {profile.contactNumber ? 'Change number' : 'Add number'}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
