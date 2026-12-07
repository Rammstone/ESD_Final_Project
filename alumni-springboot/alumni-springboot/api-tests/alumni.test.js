'use strict';
const { before, after, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { resetDatabase, startServer, makeClient, runSql } = require('./helpers');

const ALUMNUS = 'alumni.one@example.com';      // alumni id 1 (sample data)
const OTHER = 'diya.patel@alumni.example';     // alumni id 2
const ADMIN = 'admin.outreach@example.com';    // Outreach employee
const NON_OUTREACH = 'rahul.verma.accounts@example.com';

let base; let close; let api; let alumniToken; let adminToken; let otherToken;

before(async () => {
  await resetDatabase();
  ({ base, close } = await startServer());
  api = makeClient(base);
  alumniToken = (await api.login(ALUMNUS)).body.token;
  otherToken = (await api.login(OTHER)).body.token;
  adminToken = (await api.login(ADMIN)).body.token;
});
after(async () => { await close(); });

const noServerError = (r) => assert.ok(r.status < 500, `unexpected ${r.status}: ${r.text}`);

describe('authentication & RBAC', () => {
  it('logs an alumnus in with the ALUMNI role', async () => {
    const r = await api.login(ALUMNUS);
    assert.equal(r.status, 200);
    assert.equal(r.body.user.role, 'ALUMNI');
    assert.equal(r.body.user.alumniId, 1);
    assert.ok(r.body.token);
  });
  it('is case-insensitive on e-mail', async () => {
    const r = await api.login('Alumni.One@Example.com');
    assert.equal(r.status, 200);
  });
  it('logs an Outreach employee in with the ADMIN role', async () => {
    const r = await api.login(ADMIN);
    assert.equal(r.status, 200);
    assert.equal(r.body.user.role, 'ADMIN');
  });
  it('refuses an employee outside Outreach (403)', async () => {
    const r = await api.login(NON_OUTREACH);
    assert.equal(r.status, 403);
  });
  it('refuses an unregistered Google account (403)', async () => {
    assert.equal((await api.login('stranger@example.com')).status, 403);
  });
  it('rejects an invalid Google credential (401)', async () => {
    const r = await api.call('POST', '/auth/google', { body: { credential: 'not-a-real-token-123' } });
    assert.equal(r.status, 401);
  });
  it('rejects missing / wrong-typed credential (400)', async () => {
    assert.equal((await api.call('POST', '/auth/google', { body: {} })).status, 400);
    assert.equal((await api.call('POST', '/auth/google', { body: { credential: 12345 } })).status, 400);
    assert.equal((await api.call('POST', '/auth/google')).status, 400);
  });
  it('requires a token (401)', async () => {
    assert.equal((await api.call('GET', '/alumni/me')).status, 401);
    assert.equal((await api.call('GET', '/alumni/me', { token: 'garbage' })).status, 401);
    assert.equal((await api.call('GET', '/admin/alumni')).status, 401);
  });
  it('alumnus cannot use admin endpoints; admin cannot use /alumni/me (403)', async () => {
    assert.equal((await api.call('GET', '/admin/alumni', { token: alumniToken })).status, 403);
    assert.equal((await api.call('GET', '/admin/alumni/2', { token: alumniToken })).status, 403);
    assert.equal((await api.call('GET', '/alumni/me', { token: adminToken })).status, 403);
  });
  it('/auth/me returns the session user', async () => {
    const r = await api.call('GET', '/auth/me', { token: alumniToken });
    assert.equal(r.status, 200);
    assert.equal(r.body.user.email, ALUMNUS);
  });
  it('unknown endpoint is a JSON 404', async () => {
    const r = await api.call('GET', '/nope');
    assert.equal(r.status, 404);
    assert.equal(r.body.error.code, 'NOT_FOUND');
  });
});

describe('profile & reference data', () => {
  it('returns own profile with education and organisations', async () => {
    const r = await api.call('GET', '/alumni/me', { token: alumniToken });
    assert.equal(r.status, 200);
    assert.equal(r.body.firstName, 'Aarav');
    assert.equal(r.body.email, ALUMNUS);
    assert.equal(r.body.education.length, 1);
    assert.equal(r.body.organisations.length, 2);
    assert.equal(r.body.organisations[0].leavingDate, null, 'current job is listed first');
    assert.match(r.body.organisations[1].joiningDate, /^\d{4}-\d{2}-\d{2}$/);
  });
  it('lists organisations for the drop-down', async () => {
    const r = await api.call('GET', '/organisations', { token: alumniToken });
    assert.equal(r.status, 200);
    assert.equal(r.body.items.length, 6);
    assert.equal((await api.call('GET', '/organisations')).status, 401);
  });
});

describe('contact information', () => {
  it('updates and normalises the contact number', async () => {
    const r = await api.call('PUT', '/alumni/me/contact', { token: alumniToken, body: { contactNumber: '+91 98765-43210' } });
    assert.equal(r.status, 200);
    assert.equal(r.body.contactNumber, '+919876543210');
    const again = await api.call('GET', '/alumni/me', { token: alumniToken });
    assert.equal(again.body.contactNumber, '+919876543210');
  });
  it('does not allow changing the e-mail through this endpoint', async () => {
    const r = await api.call('PUT', '/alumni/me/contact', { token: alumniToken, body: { contactNumber: '9876543210', email: 'x@y.com' } });
    assert.equal(r.status, 200);
    assert.equal(r.body.email, ALUMNUS);
  });
  it('clears the number with an empty value', async () => {
    const r = await api.call('PUT', '/alumni/me/contact', { token: alumniToken, body: { contactNumber: '' } });
    assert.equal(r.status, 200);
    assert.equal(r.body.contactNumber, null);
    await api.call('PUT', '/alumni/me/contact', { token: alumniToken, body: { contactNumber: '9876543210' } });
  });
  for (const bad of ['abc', '12345', '1234567890123456', '98765 4321a', '++919876543210', '<script>', { a: 1 }, [1]]) {
    it(`rejects ${JSON.stringify(bad)} (400)`, async () => {
      const r = await api.call('PUT', '/alumni/me/contact', { token: alumniToken, body: { contactNumber: bad } });
      assert.equal(r.status, 400);
      assert.ok(r.body.error.details.contactNumber);
    });
  }
  it('rejects a missing field, malformed JSON and non-object bodies (400)', async () => {
    assert.equal((await api.call('PUT', '/alumni/me/contact', { token: alumniToken, body: {} })).status, 400);
    assert.equal((await api.call('PUT', '/alumni/me/contact', { token: alumniToken, raw: '{bad json' })).status, 400);
    assert.equal((await api.call('PUT', '/alumni/me/contact', { token: alumniToken, raw: '[]' })).status, 400);
    assert.equal((await api.call('PUT', '/alumni/me/contact', { token: alumniToken, raw: 'null' })).status, 400);
  });
});

describe('education CRUD', () => {
  const valid = { degree: 'M.Tech', collegeName: 'IIT Madras', address: 'Chennai, Tamil Nadu', joiningYear: 2023, passingYear: 2025 };
  let createdId;

  it('adds a qualification', async () => {
    const r = await api.call('POST', '/alumni/me/education', { token: alumniToken, body: valid });
    assert.equal(r.status, 201);
    assert.equal(r.body.degree, 'M.Tech');
    createdId = r.body.id;
  });
  it('accepts numeric strings for years and trims text', async () => {
    const r = await api.call('POST', '/alumni/me/education', {
      token: alumniToken, body: { ...valid, degree: '  Diploma   in  AI ', joiningYear: '2020', passingYear: '2021' },
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.degree, 'Diploma in AI');
    assert.equal(r.body.joiningYear, 2020);
    await api.call('DELETE', `/alumni/me/education/${r.body.id}`, { token: alumniToken });
  });
  it('rejects a duplicate (409)', async () => {
    const r = await api.call('POST', '/alumni/me/education', { token: alumniToken, body: valid });
    assert.equal(r.status, 409);
  });
  it('rejects missing required fields with per-field details (400)', async () => {
    const r = await api.call('POST', '/alumni/me/education', { token: alumniToken, body: {} });
    assert.equal(r.status, 400);
    for (const k of ['degree', 'collegeName', 'address', 'joiningYear', 'passingYear']) assert.ok(r.body.error.details[k], k);
  });
  it('rejects bad years', async () => {
    const thisYear = new Date().getFullYear();
    const cases = [
      { joiningYear: 2025, passingYear: 2023 },
      { joiningYear: 1900, passingYear: 2000 },
      { joiningYear: thisYear + 1, passingYear: thisYear + 2 },
      { joiningYear: 2020, passingYear: thisYear + 11 },
      { joiningYear: 'abcd', passingYear: 2020 },
      { joiningYear: 2020.5, passingYear: 2021 },
    ];
    for (const c of cases) {
      const r = await api.call('POST', '/alumni/me/education', { token: alumniToken, body: { ...valid, degree: 'Y', ...c } });
      assert.equal(r.status, 400, JSON.stringify(c));
    }
  });
  it('rejects too-long and non-string text', async () => {
    assert.equal((await api.call('POST', '/alumni/me/education', { token: alumniToken, body: { ...valid, degree: 'x'.repeat(101) } })).status, 400);
    assert.equal((await api.call('POST', '/alumni/me/education', { token: alumniToken, body: { ...valid, collegeName: ['a'] } })).status, 400);
    assert.equal((await api.call('POST', '/alumni/me/education', { token: alumniToken, body: { ...valid, address: '   ' } })).status, 400);
  });
  it('updates a qualification', async () => {
    const r = await api.call('PUT', `/alumni/me/education/${createdId}`, { token: alumniToken, body: { ...valid, collegeName: 'IIT Bombay', address: 'Mumbai' } });
    assert.equal(r.status, 200);
    assert.equal(r.body.collegeName, 'IIT Bombay');
  });
  it('rejects an update that duplicates another record (409)', async () => {
    // alumnus 1 already has the sample MBA from IIM Bangalore (2025)
    const r = await api.call('PUT', `/alumni/me/education/${createdId}`, {
      token: alumniToken, body: { degree: 'MBA', collegeName: 'IIM Bangalore', address: 'x y z', joiningYear: 2023, passingYear: 2025 },
    });
    assert.equal(r.status, 409);
  });
  it('allows saving a record unchanged (no false duplicate)', async () => {
    const r = await api.call('PUT', `/alumni/me/education/${createdId}`, { token: alumniToken, body: { ...valid, collegeName: 'IIT Bombay', address: 'Mumbai' } });
    assert.equal(r.status, 200);
  });
  it("cannot touch another alumnus's record (404)", async () => {
    assert.equal((await api.call('PUT', `/alumni/me/education/${createdId}`, { token: otherToken, body: valid })).status, 404);
    assert.equal((await api.call('DELETE', `/alumni/me/education/${createdId}`, { token: otherToken })).status, 404);
  });
  it('rejects invalid ids (400) and unknown ids (404)', async () => {
    for (const id of ['abc', '0', '-1', '1.5', '99999999999']) {
      assert.equal((await api.call('DELETE', `/alumni/me/education/${id}`, { token: alumniToken })).status, 400, id);
    }
    assert.equal((await api.call('DELETE', '/alumni/me/education/987654', { token: alumniToken })).status, 404);
  });
  it('deletes a qualification, then 404', async () => {
    assert.equal((await api.call('DELETE', `/alumni/me/education/${createdId}`, { token: alumniToken })).status, 204);
    assert.equal((await api.call('DELETE', `/alumni/me/education/${createdId}`, { token: alumniToken })).status, 404);
  });
});

describe('organisations worked / working for', () => {
  const valid = { organisationId: 2, position: 'Senior Engineer', joiningDate: '2021-03-01', leavingDate: null };
  let createdId;

  it('adds a past job', async () => {
    const r = await api.call('POST', '/alumni/me/organisations', { token: alumniToken, body: { ...valid, leavingDate: '2022-02-28' } });
    assert.equal(r.status, 201);
    assert.equal(r.body.organisationName, 'Google India');
    assert.equal(r.body.leavingDate, '2022-02-28');
    createdId = r.body.id;
  });
  it('adds a current job (no leaving date)', async () => {
    const r = await api.call('POST', '/alumni/me/organisations', { token: alumniToken, body: { ...valid, organisationId: 3, leavingDate: '' } });
    assert.equal(r.status, 201);
    assert.equal(r.body.leavingDate, null);
    await api.call('DELETE', `/alumni/me/organisations/${r.body.id}`, { token: alumniToken });
  });
  it('rejects a duplicate (409)', async () => {
    const r = await api.call('POST', '/alumni/me/organisations', { token: alumniToken, body: { ...valid, leavingDate: '2022-02-28' } });
    assert.equal(r.status, 409);
  });
  it('rejects missing fields (400)', async () => {
    const r = await api.call('POST', '/alumni/me/organisations', { token: alumniToken, body: {} });
    assert.equal(r.status, 400);
    for (const k of ['organisationId', 'position', 'joiningDate']) assert.ok(r.body.error.details[k], k);
  });
  it('rejects an organisation that does not exist (400)', async () => {
    const r = await api.call('POST', '/alumni/me/organisations', { token: alumniToken, body: { ...valid, organisationId: 9999 } });
    assert.equal(r.status, 400);
    assert.ok(r.body.error.details.organisationId);
  });
  it('rejects bad organisation ids (400)', async () => {
    for (const v of [0, -3, 'x', 1.5, null]) {
      assert.equal((await api.call('POST', '/alumni/me/organisations', { token: alumniToken, body: { ...valid, organisationId: v } })).status, 400, String(v));
    }
  });
  it('rejects bad dates (400)', async () => {
    const cases = [
      { joiningDate: '2021-02-30' }, { joiningDate: '01/03/2021' }, { joiningDate: 'yesterday' }, { joiningDate: 20210301 },
      { joiningDate: '2999-01-01' }, { joiningDate: '1800-01-01' },
      { leavingDate: '2020-01-01' }, { leavingDate: '2999-01-01' }, { leavingDate: '2022-13-01' },
    ];
    for (const c of cases) {
      const r = await api.call('POST', '/alumni/me/organisations', { token: alumniToken, body: { ...valid, position: 'Zed', ...c } });
      assert.equal(r.status, 400, JSON.stringify(c));
    }
  });
  it('accepts a leaving date equal to the joining date', async () => {
    const r = await api.call('POST', '/alumni/me/organisations', { token: alumniToken, body: { ...valid, position: 'Same day', joiningDate: '2021-05-05', leavingDate: '2021-05-05' } });
    assert.equal(r.status, 201);
    await api.call('DELETE', `/alumni/me/organisations/${r.body.id}`, { token: alumniToken });
  });
  it('updates a record (change organisation and mark as left)', async () => {
    const r = await api.call('PUT', `/alumni/me/organisations/${createdId}`, {
      token: alumniToken, body: { organisationId: 5, position: 'Lead Engineer', joiningDate: '2021-03-01', leavingDate: '2023-01-31' },
    });
    assert.equal(r.status, 200);
    assert.equal(r.body.organisationName, 'Goldman Sachs');
    assert.equal(r.body.position, 'Lead Engineer');
  });
  it('rejects an update with invalid data (400)', async () => {
    const r = await api.call('PUT', `/alumni/me/organisations/${createdId}`, {
      token: alumniToken, body: { organisationId: 5, position: 'Lead', joiningDate: '2021-03-01', leavingDate: '2000-01-01' },
    });
    assert.equal(r.status, 400);
  });
  it("cannot touch another alumnus's record (404)", async () => {
    assert.equal((await api.call('PUT', `/alumni/me/organisations/${createdId}`, { token: otherToken, body: valid })).status, 404);
    assert.equal((await api.call('DELETE', `/alumni/me/organisations/${createdId}`, { token: otherToken })).status, 404);
  });
  it('deletes a record, then 404', async () => {
    assert.equal((await api.call('DELETE', `/alumni/me/organisations/${createdId}`, { token: alumniToken })).status, 204);
    assert.equal((await api.call('DELETE', `/alumni/me/organisations/${createdId}`, { token: alumniToken })).status, 404);
    assert.equal((await api.call('DELETE', '/alumni/me/organisations/abc', { token: alumniToken })).status, 400);
  });
});

describe('admin (Outreach employee)', () => {
  it('lists alumni with paging info', async () => {
    const r = await api.call('GET', '/admin/alumni', { token: adminToken });
    assert.equal(r.status, 200);
    assert.equal(r.body.total, 5);
    assert.equal(r.body.items.length, 5);
    assert.equal(r.body.page, 1);
  });
  it('searches by name, roll number, e-mail and filters by graduation year', async () => {
    const byName = await api.call('GET', '/admin/alumni?q=diya', { token: adminToken });
    assert.equal(byName.body.total, 1);
    assert.equal((await api.call('GET', '/admin/alumni?q=IMT2017', { token: adminToken })).body.total, 1);
    assert.equal((await api.call('GET', '/admin/alumni?q=Aarav%20Sharma', { token: adminToken })).body.total, 1);
    assert.equal((await api.call('GET', '/admin/alumni?q=menon@alumni', { token: adminToken })).body.total, 1);
    assert.equal((await api.call('GET', '/admin/alumni?graduationYear=2022', { token: adminToken })).body.total, 2);
    assert.equal((await api.call('GET', '/admin/alumni?q=ishita&graduationYear=2021', { token: adminToken })).body.total, 0);
  });
  it('treats % and quotes in search literally and safely', async () => {
    assert.equal((await api.call('GET', '/admin/alumni?q=%25', { token: adminToken })).body.total, 0);
    const r = await api.call('GET', `/admin/alumni?q=${encodeURIComponent("' OR 1=1 --")}`, { token: adminToken });
    assert.equal(r.status, 200);
    assert.equal(r.body.total, 0);
  });
  it('paginates', async () => {
    const r = await api.call('GET', '/admin/alumni?pageSize=2&page=3', { token: adminToken });
    assert.equal(r.status, 200);
    assert.equal(r.body.items.length, 1);
    assert.equal(r.body.total, 5);
  });
  it('rejects bad query parameters (400)', async () => {
    for (const q of ['page=0', 'page=abc', 'pageSize=1000', 'pageSize=0', 'graduationYear=20', 'q=a&q=b', 'page=1&page=2']) {
      const r = await api.call('GET', `/admin/alumni?${q}`, { token: adminToken });
      assert.equal(r.status, 400, q);
    }
  });
  it('views and edits any alumnus', async () => {
    const view = await api.call('GET', '/admin/alumni/2', { token: adminToken });
    assert.equal(view.status, 200);
    assert.equal(view.body.firstName, 'Diya');
    const upd = await api.call('PUT', '/admin/alumni/2/contact', { token: adminToken, body: { contactNumber: '9123456789' } });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.contactNumber, '9123456789');
    const edu = await api.call('POST', '/admin/alumni/2/education', {
      token: adminToken, body: { degree: 'Postdoc', collegeName: 'ETH Zurich', address: 'Zurich', joiningYear: 2026, passingYear: 2027 },
    });
    assert.equal(edu.status, 201);
    assert.equal((await api.call('DELETE', `/admin/alumni/2/education/${edu.body.id}`, { token: adminToken })).status, 204);
  });
  it("admin cannot reach a record through the wrong alumnus (404)", async () => {
    // education sample record id 1 belongs to alumnus 1, not 2
    assert.equal((await api.call('DELETE', '/admin/alumni/2/education/1', { token: adminToken })).status, 404);
  });
  it('returns 404 for an unknown alumnus and 400 for a malformed id', async () => {
    assert.equal((await api.call('GET', '/admin/alumni/9999', { token: adminToken })).status, 404);
    assert.equal((await api.call('PUT', '/admin/alumni/9999/contact', { token: adminToken, body: { contactNumber: '9123456789' } })).status, 404);
    assert.equal((await api.call('GET', '/admin/alumni/abc', { token: adminToken })).status, 400);
    assert.equal((await api.call('GET', '/admin/alumni/0', { token: adminToken })).status, 400);
  });
});

describe('robustness', () => {
  it('never answers 5xx to bad input', async () => {
    const attempts = [
      api.call('POST', '/alumni/me/education', { token: alumniToken, raw: '{"degree":' }),
      api.call('POST', '/alumni/me/organisations', { token: alumniToken, raw: '"just a string"' }),
      api.call('POST', '/alumni/me/education', { token: alumniToken, body: { degree: '😀😀', collegeName: '😀😀', address: '😀😀😀', joiningYear: 2020, passingYear: 2021 } }),
      api.call('PUT', '/alumni/me/contact', { token: alumniToken, body: { contactNumber: 'x'.repeat(60000) } }),
      api.call('GET', '/alumni/me/unknown', { token: alumniToken }),
      api.call('PATCH', '/alumni/me', { token: alumniToken }),
    ];
    for (const r of await Promise.all(attempts)) noServerError(r);
  });
  it('a deleted alumnus with a still-valid token gets 404, not 500', async () => {
    const ghost = await api.login('kabir.rao@alumni.example');
    // kabir has no email in sample set; log in with a registered one then remove it
    const t = (await api.login('rohan.iyer@alumni.example')).body.token;
    runSql('DELETE FROM alumni WHERE alumni_id = 5');
    const r = await api.call('GET', '/alumni/me', { token: t });
    assert.equal(r.status, 404);
    assert.equal(ghost.status, 200);
  });
});
