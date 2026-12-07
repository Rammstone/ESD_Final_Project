import { useState } from 'react';
import Modal from './Modal.jsx';
import Field from './Field.jsx';
import { ApiError } from '../lib/api.js';
import { todayISO, validateWork } from '../lib/validate.js';

export default function WorkForm({ initial, organisations, onSave, onClose }) {
  const editing = Boolean(initial);
  const [form, setForm] = useState(initial
    ? { organisationId: String(initial.organisationId), position: initial.position, joiningDate: initial.joiningDate,
        leavingDate: initial.leavingDate || '', currentlyWorking: !initial.leavingDate }
    : { organisationId: '', position: '', joiningDate: '', leavingDate: '', currentlyWorking: false });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const toggleCurrent = (e) => {
    setForm((f) => ({ ...f, currentlyWorking: e.target.checked, leavingDate: e.target.checked ? '' : f.leavingDate }));
    setErrors((er) => ({ ...er, leavingDate: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    const found = validateWork(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await onSave({
        organisationId: Number(form.organisationId),
        position: form.position.trim(),
        joiningDate: form.joiningDate,
        leavingDate: form.currentlyWorking ? null : form.leavingDate,
      });
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.details).length) setErrors(err.details);
      setFormError(err.message || 'Could not save. Please try again.');
      setBusy(false);
    }
  };

  const today = todayISO();

  return (
    <Modal title={editing ? 'Edit organisation' : 'Add an organisation'} onClose={onClose} busy={busy}>
      <form onSubmit={submit} noValidate>
        <Field
          label="Organisation"
          error={errors.organisationId}
          hint={organisations.length ? undefined : 'No organisations are registered yet. Ask the Outreach office to add yours.'}
        >
          {(p) => (
            <select {...p} value={form.organisationId} onChange={set('organisationId')}>
              <option value="">Select an organisation</option>
              {organisations.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          )}
        </Field>
        <Field label="Position" error={errors.position}>
          {(p) => <input {...p} value={form.position} onChange={set('position')} maxLength={100} autoComplete="off" />}
        </Field>
        <div className="field-row">
          <Field label="Joined" error={errors.joiningDate}>
            {(p) => <input {...p} type="date" max={today} value={form.joiningDate} onChange={set('joiningDate')} />}
          </Field>
          <Field label="Left" error={errors.leavingDate}>
            {(p) => <input {...p} type="date" max={today} value={form.leavingDate} onChange={set('leavingDate')} disabled={form.currentlyWorking} />}
          </Field>
        </div>
        <label className="check">
          <input type="checkbox" checked={form.currentlyWorking} onChange={toggleCurrent} />
          I still work here
        </label>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save organisation'}</button>
        </div>
      </form>
    </Modal>
  );
}
