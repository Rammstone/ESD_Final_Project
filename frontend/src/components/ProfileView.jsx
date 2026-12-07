import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { formatMonth } from '../lib/validate.js';
import ContactCard from './ContactCard.jsx';
import EducationForm from './EducationForm.jsx';
import WorkForm from './WorkForm.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';

/**
 * One alumnus's editable profile. Used by the alumnus (basePath "/alumni/me")
 * and by the admin (basePath "/admin/alumni/:id").
 */
export default function ProfileView({ basePath }) {
  const [profile, setProfile] = useState(null);
  const [organisations, setOrganisations] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState(null); // { type: 'education'|'work'|'delete-education'|'delete-work', item? }
  const noticeTimer = useRef(null);

  const load = useCallback(async () => {
    try {
      const [p, o] = await Promise.all([api.getProfile(basePath), api.organisations()]);
      setProfile(p);
      setOrganisations(o.items);
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    }
  }, [basePath]);

  useEffect(() => { setProfile(null); load(); }, [load]);
  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  const flash = (message) => {
    setNotice(message);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(''), 5000);
  };

  const afterChange = async (message) => { await load(); flash(message); };
  const close = () => setDialog(null);

  if (loadError && !profile) {
    return (
      <div className="state-block" role="alert">
        <p>{loadError}</p>
        <button type="button" className="btn" onClick={load}>Try again</button>
      </div>
    );
  }
  if (!profile) return <div className="state-block" role="status">Loading profile…</div>;

  const current = profile.organisations.filter((o) => !o.leavingDate);

  return (
    <div className="profile">
      <header className="profile-head">
        <h1>{profile.firstName} {profile.lastName}</h1>
        <p className="profile-sub">
          Roll number {profile.rollNumber}
          {profile.graduationYear ? `, class of ${profile.graduationYear}` : ''}
          {current.length > 0 && `, now ${current[0].position} at ${current[0].organisationName}`}
        </p>
      </header>

      <div className="notice-slot" aria-live="polite">
        {notice && <p className="notice">{notice}</p>}
      </div>

      <div className="profile-grid">
        <aside>
          <ContactCard basePath={basePath} profile={profile} onSaved={afterChange} />
        </aside>

        <div className="profile-main">
          <section aria-labelledby="career-heading">
            <div className="section-head">
              <h2 id="career-heading">Organisations</h2>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setDialog({ type: 'work' })}>Add organisation</button>
            </div>
            {profile.organisations.length === 0 ? (
              <p className="empty">No organisations yet. Add the first place you have worked.</p>
            ) : (
              <ol className="timeline">
                {profile.organisations.map((o) => (
                  <li key={o.id} className={o.leavingDate ? '' : 'is-current'}>
                    <div className="entry-main">
                      <h3>{o.position}</h3>
                      <p className="entry-org">{o.organisationName}</p>
                      <p className="entry-meta">
                        {formatMonth(o.joiningDate)} to {o.leavingDate ? formatMonth(o.leavingDate) : 'present'}
                        {!o.leavingDate && <span className="badge">Current</span>}
                      </p>
                    </div>
                    <div className="entry-actions">
                      <button type="button" className="btn btn-sm" onClick={() => setDialog({ type: 'work', item: o })} aria-label={`Edit ${o.position} at ${o.organisationName}`}>Edit</button>
                      <button type="button" className="btn btn-sm btn-quiet" onClick={() => setDialog({ type: 'delete-work', item: o })} aria-label={`Remove ${o.position} at ${o.organisationName}`}>Remove</button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section aria-labelledby="edu-heading">
            <div className="section-head">
              <h2 id="edu-heading">Further education</h2>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setDialog({ type: 'education' })}>Add qualification</button>
            </div>
            {profile.education.length === 0 ? (
              <p className="empty">No qualifications yet. Add a degree you earned after graduating.</p>
            ) : (
              <ul className="entries">
                {profile.education.map((e) => (
                  <li key={e.id}>
                    <div className="entry-main">
                      <h3>{e.degree}</h3>
                      <p className="entry-org">{e.collegeName}</p>
                      <p className="entry-meta">{e.joiningYear} to {e.passingYear}, {e.address}</p>
                    </div>
                    <div className="entry-actions">
                      <button type="button" className="btn btn-sm" onClick={() => setDialog({ type: 'education', item: e })} aria-label={`Edit ${e.degree} at ${e.collegeName}`}>Edit</button>
                      <button type="button" className="btn btn-sm btn-quiet" onClick={() => setDialog({ type: 'delete-education', item: e })} aria-label={`Remove ${e.degree} at ${e.collegeName}`}>Remove</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {dialog?.type === 'education' && (
        <EducationForm
          initial={dialog.item}
          onClose={close}
          onSave={async (data) => {
            if (dialog.item) await api.updateEducation(basePath, dialog.item.id, data);
            else await api.addEducation(basePath, data);
            close();
            await afterChange(dialog.item ? 'Qualification updated.' : 'Qualification added.');
          }}
        />
      )}

      {dialog?.type === 'work' && (
        <WorkForm
          initial={dialog.item}
          organisations={organisations}
          onClose={close}
          onSave={async (data) => {
            if (dialog.item) await api.updateOrganisation(basePath, dialog.item.id, data);
            else await api.addOrganisation(basePath, data);
            close();
            await afterChange(dialog.item ? 'Organisation updated.' : 'Organisation added.');
          }}
        />
      )}

      {dialog?.type === 'delete-education' && (
        <ConfirmDialog
          title="Remove this qualification?"
          message={`${dialog.item.degree} at ${dialog.item.collegeName} will be removed from the profile. This can't be undone.`}
          confirmLabel="Remove qualification"
          onCancel={close}
          onConfirm={async () => {
            try { await api.deleteEducation(basePath, dialog.item.id); } catch (err) { if (err.status !== 404) throw err; }
            close();
            await afterChange('Qualification removed.');
          }}
        />
      )}

      {dialog?.type === 'delete-work' && (
        <ConfirmDialog
          title="Remove this organisation?"
          message={`${dialog.item.position} at ${dialog.item.organisationName} will be removed from the profile. This can't be undone.`}
          confirmLabel="Remove organisation"
          onCancel={close}
          onConfirm={async () => {
            try { await api.deleteOrganisation(basePath, dialog.item.id); } catch (err) { if (err.status !== 404) throw err; }
            close();
            await afterChange('Organisation removed.');
          }}
        />
      )}
    </div>
  );
}
