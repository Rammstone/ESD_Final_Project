-- =====================================================================
-- insert_academic_erp.sql                                  (PostgreSQL 13+)
-- Sample data for the Alumni module.
--
-- IMPORTANT: Google login matches the e-mail below. Replace the placeholder
-- addresses with two REAL, different Google accounts before the demo:
--   * employees.email  (Outreach employee, id 1)  -> logs in as ADMIN
--   * alumni.email     (alumni id 1)              -> logs in as NORMAL USER
-- Edit the two lines marked CHANGE, or afterwards run:
--   UPDATE employees SET email = lower('your.admin@gmail.com')   WHERE employee_id = 1;
--   UPDATE alumni    SET email = lower('your.alumnus@gmail.com') WHERE alumni_id    = 1;
-- (store e-mails in lower case)
-- =====================================================================

INSERT INTO departments (department_id, name, capacity) VALUES
    (1, 'Admin',    10),
    (2, 'Accounts', 10),
    (3, 'Outreach', 10),
    (4, 'Estate',   10);

INSERT INTO employees (employee_id, first_name, last_name, email, title, department_id) VALUES
    (1, 'Meera',  'Nair',   'samridhramesha@gmail.com', 'Outreach Officer',  3),   -- CHANGE: admin Google account
    (2, 'Rahul',  'Verma',  'samrassgn74@gmail.com', 'Accounts Officer', 2);

INSERT INTO students (student_id, roll_number, first_name, last_name, email, graduation_year) VALUES
    (1, 'IMT2018001', 'Aarav',  'Sharma', 'aarav.sharma@iiitb.example',  2023),
    (2, 'MT2019014',  'Diya',   'Patel',  'diya.patel@iiitb.example',    2021),
    (3, 'IMT2017022', 'Kabir',  'Rao',    'kabir.rao@iiitb.example',     2022),
    (4, 'MS2020007',  'Ishita', 'Menon',  'ishita.menon@iiitb.example',  2022),
    (5, 'IMT2019031', 'Rohan',  'Iyer',   'rohan.iyer@iiitb.example',    2024);

INSERT INTO alumni (alumni_id, student_id, email, contact_number) VALUES
    (1, 1, 'samrassgn74@gmail.com',     '9876543210'),                              -- CHANGE: alumni Google account
    (2, 2, 'diya.patel@alumni.example',  '+919812345678'),
    (3, 3, 'kabir.rao@alumni.example',   NULL),
    (4, 4, 'ishita.menon@alumni.example','9123456780'),
    (5, 5, 'rohan.iyer@alumni.example',  '9000011111');

INSERT INTO organisations (organisation_id, name, address) VALUES
    (1, 'Infosys',            'Electronics City, Bengaluru, Karnataka'),
    (2, 'Google India',       'Embassy Tech Village, Bengaluru, Karnataka'),
    (3, 'Microsoft IDC',      'Gachibowli, Hyderabad, Telangana'),
    (4, 'Flipkart',           'Embassy Tech Village, Bengaluru, Karnataka'),
    (5, 'Goldman Sachs',      'Whitefield, Bengaluru, Karnataka'),
    (6, 'Indian Institute of Science', 'CV Raman Road, Bengaluru, Karnataka');

INSERT INTO alumni_education (alumni_id, degree, joining_year, passing_year, college_name, address) VALUES
    (1, 'MBA',          2023, 2025, 'IIM Bangalore',        'Bannerghatta Road, Bengaluru, Karnataka'),
    (2, 'PhD Computer Science', 2021, 2026, 'IISc Bangalore', 'CV Raman Road, Bengaluru, Karnataka'),
    (4, 'MS Data Science', 2022, 2024, 'Carnegie Mellon University', 'Pittsburgh, Pennsylvania, USA');

INSERT INTO alumni_organisation (alumni_id, organisation_id, position, joining_date, leaving_date) VALUES
    (1, 1, 'Systems Engineer',          '2023-07-10', '2024-12-31'),
    (1, 4, 'Software Development Engineer', '2025-01-15', NULL),
    (3, 2, 'Software Engineer',         '2022-08-01', NULL),
    (4, 3, 'Software Engineer Intern',  '2021-05-17', '2021-07-30'),
    (5, 5, 'Analyst',                   '2024-07-01', NULL);

-- Explicit ids were inserted above, so move every identity sequence past the highest id.
-- Without this, the first INSERT made by the application would collide with sample data.
SELECT setval(pg_get_serial_sequence('departments',         'department_id'),         (SELECT MAX(department_id)         FROM departments));
SELECT setval(pg_get_serial_sequence('employees',           'employee_id'),           (SELECT MAX(employee_id)           FROM employees));
SELECT setval(pg_get_serial_sequence('students',            'student_id'),            (SELECT MAX(student_id)            FROM students));
SELECT setval(pg_get_serial_sequence('organisations',       'organisation_id'),       (SELECT MAX(organisation_id)       FROM organisations));
SELECT setval(pg_get_serial_sequence('alumni',              'alumni_id'),             (SELECT MAX(alumni_id)             FROM alumni));
SELECT setval(pg_get_serial_sequence('alumni_education',    'education_id'),          (SELECT MAX(education_id)          FROM alumni_education));
SELECT setval(pg_get_serial_sequence('alumni_organisation', 'alumni_organisation_id'),(SELECT MAX(alumni_organisation_id) FROM alumni_organisation));
