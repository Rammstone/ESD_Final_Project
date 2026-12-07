// Client-side checks mirror backend/src/utils/validators.js so people get instant feedback.
// The server remains the authority and its messages are shown if it disagrees.

const MIN_YEAR = 1950;

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const isRealDate = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};

export const normaliseContact = (value) => String(value ?? '').trim().replace(/[\s-]/g, '');

export const validateContact = (value) => {
  const compact = normaliseContact(value);
  if (compact === '') return null; // empty means "remove my number"
  if (!/^\+?[0-9]{7,15}$/.test(compact)) {
    return 'Enter 7 to 15 digits, optionally starting with + (spaces and hyphens are fine).';
  }
  return null;
};

const requiredText = (errors, form, key, label, min, max) => {
  const v = String(form[key] ?? '').trim().replace(/\s+/g, ' ');
  if (!v) errors[key] = `${label} is required.`;
  else if (v.length < min) errors[key] = `${label} must be at least ${min} characters.`;
  else if (v.length > max) errors[key] = `${label} must be at most ${max} characters.`;
};

export const validateEducation = (form) => {
  const errors = {};
  const thisYear = new Date().getFullYear();
  requiredText(errors, form, 'degree', 'Degree', 2, 100);
  requiredText(errors, form, 'collegeName', 'College name', 2, 200);
  requiredText(errors, form, 'address', 'Address', 3, 500);

  const jy = String(form.joiningYear ?? '').trim();
  const py = String(form.passingYear ?? '').trim();
  if (!jy) errors.joiningYear = 'Joining year is required.';
  else if (!/^\d{4}$/.test(jy) || Number(jy) < MIN_YEAR || Number(jy) > thisYear) {
    errors.joiningYear = `Joining year must be between ${MIN_YEAR} and ${thisYear}.`;
  }
  if (!py) errors.passingYear = 'Passing year is required.';
  else if (!/^\d{4}$/.test(py) || Number(py) < MIN_YEAR || Number(py) > thisYear + 10) {
    errors.passingYear = `Passing year must be between ${MIN_YEAR} and ${thisYear + 10}.`;
  }
  if (!errors.joiningYear && !errors.passingYear && Number(py) < Number(jy)) {
    errors.passingYear = 'Passing year cannot be earlier than the joining year.';
  }
  return errors;
};

export const validateWork = (form) => {
  const errors = {};
  const today = todayISO();
  if (!form.organisationId) errors.organisationId = 'Select an organisation.';
  requiredText(errors, form, 'position', 'Position', 2, 100);

  if (!form.joiningDate) errors.joiningDate = 'Joining date is required.';
  else if (!isRealDate(form.joiningDate)) errors.joiningDate = 'Enter a valid joining date.';
  else if (form.joiningDate < `${MIN_YEAR}-01-01`) errors.joiningDate = `Joining date cannot be before ${MIN_YEAR}.`;
  else if (form.joiningDate > today) errors.joiningDate = 'Joining date cannot be in the future.';

  if (!form.currentlyWorking) {
    if (!form.leavingDate) errors.leavingDate = 'Add a leaving date, or tick "I still work here".';
    else if (!isRealDate(form.leavingDate)) errors.leavingDate = 'Enter a valid leaving date.';
    else if (form.leavingDate > today) errors.leavingDate = 'Leaving date cannot be in the future.';
    else if (!errors.joiningDate && form.leavingDate < form.joiningDate) {
      errors.leavingDate = 'Leaving date cannot be before the joining date.';
    }
  }
  return errors;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 'YYYY-MM-DD' -> 'Mar 2021' without any timezone conversion. */
export const formatMonth = (iso) => {
  if (!isRealDate(iso)) return '';
  const [y, m] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};
