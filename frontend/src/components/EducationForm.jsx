import { useState } from 'react';
import Modal from './Modal.jsx';
import Field from './Field.jsx';
import { ApiError } from '../lib/api.js';
import { validateEducation } from '../lib/validate.js';

const EMPTY = { degree: '', collegeName: '', address: '', joiningYear: '', passingYear: '' };

export default function EducationForm({ initial, onSave, onClose }) {
  const editing = Boolean(initial);
  const [form, setForm] = useState(initial
    ? { degree: initial.degree, collegeName: initial.collegeName, address: initial.address,
        joiningYear: String(initial.joiningYear), passingYear: String(initial.passingYear) }
    : EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    const found = validateEducation(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await onSave({
        degree: form.degree.trim(),
        collegeName: form.collegeName.trim(),
        address: form.address.trim(),
        joiningYear: Number(form.joiningYear),
        passingYear: Number(form.passingYear),
      });
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.details).length) setErrors(err.details);
      setFormError(err.message || 'Could not save. Please try again.');
      setBusy(false);
    }
  };

  return (
    <Modal title={editing ? 'Edit qualification' : 'Add a qualification'} onClose={onClose} busy={busy}>
      <form onSubmit={submit} noValidate>
        <Field label="Degree" error={errors.degree} hint="For example MBA, M.Tech, PhD in Physics">
          {(p) => <input {...p} value={form.degree} onChange={set('degree')} maxLength={100} autoComplete="off" />}
        </Field>
        <Field label="College or university" error={errors.collegeName}>
          {(p) => <input {...p} value={form.collegeName} onChange={set('collegeName')} maxLength={200} autoComplete="off" />}
        </Field>
        <Field label="College address" error={errors.address} hint="City and country are enough">
          {(p) => <textarea {...p} rows={2} value={form.address} onChange={set('address')} maxLength={500} />}
        </Field>
        <div className="field-row">
          <Field label="Joining year" error={errors.joiningYear}>
            {(p) => <input {...p} inputMode="numeric" value={form.joiningYear} onChange={set('joiningYear')} maxLength={4} placeholder="2022" />}
          </Field>
          <Field label="Passing year" error={errors.passingYear} hint="Use the expected year if you are still studying">
            {(p) => <input {...p} inputMode="numeric" value={form.passingYear} onChange={set('passingYear')} maxLength={4} placeholder="2024" />}
          </Field>
        </div>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save qualification'}</button>
        </div>
      </form>
    </Modal>
  );
}
