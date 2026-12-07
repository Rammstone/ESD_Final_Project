import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProfileView from '../components/ProfileView.jsx';

const orgs = { items: [{ id: 1, name: 'Infosys', address: 'x' }, { id: 2, name: 'Google India', address: 'y' }] };
const makeProfile = () => ({
  id: 1, email: 'a@x.com', contactNumber: '9876543210', firstName: 'Aarav', lastName: 'Sharma', rollNumber: 'IMT2018001', graduationYear: 2023,
  education: [{ id: 10, degree: 'MBA', collegeName: 'IIM Bangalore', address: 'Bengaluru', joiningYear: 2023, passingYear: 2025 }],
  organisations: [
    { id: 20, organisationId: 1, organisationName: 'Infosys', position: 'Engineer', joiningDate: '2023-07-10', leavingDate: null },
  ],
});

let profile; let calls;
const json = (status, body) => Promise.resolve({ status, ok: status < 400, json: () => Promise.resolve(body) });

beforeEach(() => {
  profile = makeProfile();
  calls = [];
  sessionStorage.setItem('alumni-portal-session', JSON.stringify({ token: 't', user: {} }));
  global.fetch = vi.fn((url, opts = {}) => {
    const method = opts.method || 'GET';
    const body = opts.body ? JSON.parse(opts.body) : undefined;
    calls.push({ method, url, body });
    if (url.endsWith('/organisations') && url.includes('/api/organisations')) return json(200, orgs);
    if (method === 'GET' && url.endsWith('/alumni/me')) return json(200, profile);
    if (method === 'PUT' && url.endsWith('/contact')) {
      if (body.contactNumber === '5555555') return json(409, { error: { code: 'CONFLICT', message: 'Number in use.' } });
      profile.contactNumber = body.contactNumber || null;
      return json(200, profile);
    }
    if (method === 'POST' && url.endsWith('/alumni/me/organisations')) {
      profile.organisations.push({ id: 21, organisationName: 'Google India', ...body });
      return json(201, {});
    }
    if (method === 'DELETE' && url.includes('/education/')) { profile.education = []; return Promise.resolve({ status: 204, ok: true }); }
    return json(404, { error: { message: 'nope' } });
  });
});
afterEach(() => { vi.restoreAllMocks(); });

const renderProfile = async () => {
  render(<ProfileView basePath="/alumni/me" />);
  await screen.findByRole('heading', { name: /Aarav Sharma/ });
};

describe('ProfileView', () => {
  it('shows contact, organisations and education', async () => {
    await renderProfile();
    expect(screen.getByText('9876543210')).toBeInTheDocument();
    expect(screen.getByText('Current')).toBeInTheDocument();
    expect(screen.getByText('IIM Bangalore')).toBeInTheDocument();
    expect(screen.getByText(/Jul 2023 to present/)).toBeInTheDocument();
  });

  it('validates the phone number before calling the server', async () => {
    const user = userEvent.setup();
    await renderProfile();
    await user.click(screen.getByRole('button', { name: 'Change number' }));
    const input = screen.getByLabelText('Phone number');
    await user.clear(input);
    await user.type(input, 'abc');
    await user.click(screen.getByRole('button', { name: 'Save number' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/7 to 15 digits/);
    expect(calls.some((c) => c.method === 'PUT')).toBe(false);
  });

  it('saves a new phone number and confirms', async () => {
    const user = userEvent.setup();
    await renderProfile();
    await user.click(screen.getByRole('button', { name: 'Change number' }));
    const input = screen.getByLabelText('Phone number');
    await user.clear(input);
    await user.type(input, '+91 91234 56789');
    await user.click(screen.getByRole('button', { name: 'Save number' }));
    expect(await screen.findByText('Contact number saved.')).toBeInTheDocument();
    expect(calls.find((c) => c.method === 'PUT').body).toEqual({ contactNumber: '+919123456789' });
    expect(await screen.findByText('+919123456789')).toBeInTheDocument();
  });

  it('shows a server error for the phone number', async () => {
    const user = userEvent.setup();
    await renderProfile();
    await user.click(screen.getByRole('button', { name: 'Change number' }));
    const input = screen.getByLabelText('Phone number');
    await user.clear(input);
    await user.type(input, '5555555');
    await user.click(screen.getByRole('button', { name: 'Save number' }));
    expect(await screen.findByText('Number in use.')).toBeInTheDocument();
  });

  it('adds an organisation through the drop-down form', async () => {
    const user = userEvent.setup();
    await renderProfile();
    await user.click(screen.getByRole('button', { name: 'Add organisation' }));
    const dialog = await screen.findByRole('dialog');
    // empty submit -> field errors, no request
    await user.click(within(dialog).getByRole('button', { name: 'Save organisation' }));
    expect(within(dialog).getByText('Select an organisation.')).toBeInTheDocument();
    expect(calls.some((c) => c.method === 'POST')).toBe(false);

    await user.selectOptions(within(dialog).getByLabelText('Organisation'), '2');
    await user.type(within(dialog).getByLabelText('Position'), 'Staff Engineer');
    await user.type(within(dialog).getByLabelText('Joined'), '2020-02-03');
    await user.click(within(dialog).getByLabelText('I still work here'));
    expect(within(dialog).getByLabelText('Left')).toBeDisabled();
    await user.click(within(dialog).getByRole('button', { name: 'Save organisation' }));

    await waitFor(() => expect(calls.find((c) => c.method === 'POST')).toBeTruthy());
    expect(calls.find((c) => c.method === 'POST').body).toEqual({
      organisationId: 2, position: 'Staff Engineer', joiningDate: '2020-02-03', leavingDate: null,
    });
    expect(await screen.findByText('Organisation added.')).toBeInTheDocument();
    expect(await screen.findByText('Staff Engineer')).toBeInTheDocument();
  });

  it('asks for confirmation before removing a qualification', async () => {
    const user = userEvent.setup();
    await renderProfile();
    await user.click(screen.getByRole('button', { name: /Remove MBA at IIM Bangalore/ }));
    const dialog = await screen.findByRole('dialog');
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
    await user.click(within(dialog).getByRole('button', { name: 'Remove qualification' }));
    expect(await screen.findByText('Qualification removed.')).toBeInTheDocument();
    expect(await screen.findByText(/No qualifications yet/)).toBeInTheDocument();
  });
});
