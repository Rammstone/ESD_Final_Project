-- =====================================================================
-- alter_academic_erp.sql                                   (PostgreSQL 13+)
-- Adds unique keys, foreign keys, check constraints, indexes and the
-- updated_at trigger. Run after create_academic_erp.sql.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Unique constraints
-- ---------------------------------------------------------------------
ALTER TABLE departments
    ADD CONSTRAINT uq_departments_name UNIQUE (name),
    ADD CONSTRAINT ck_departments_capacity CHECK (capacity > 0);

ALTER TABLE students
    ADD CONSTRAINT uq_students_roll_number UNIQUE (roll_number),
    ADD CONSTRAINT uq_students_email UNIQUE (email);

ALTER TABLE organisations
    ADD CONSTRAINT uq_organisations_name UNIQUE (name);

ALTER TABLE alumni
    ADD CONSTRAINT uq_alumni_student UNIQUE (student_id);

-- E-mail is the Google login identity. PostgreSQL text comparison is case-sensitive, so
-- uniqueness (and the application's look-ups) use LOWER(email).
CREATE UNIQUE INDEX uq_employees_email ON employees (LOWER(email));
CREATE UNIQUE INDEX uq_alumni_email    ON alumni (LOWER(email));

-- an alumnus cannot hold the same degree from the same college in the same year twice
ALTER TABLE alumni_education
    ADD CONSTRAINT uq_alumni_education UNIQUE (alumni_id, degree, college_name, passing_year);

-- an alumnus cannot hold the same position at the same organisation from the same date twice
ALTER TABLE alumni_organisation
    ADD CONSTRAINT uq_alumni_organisation UNIQUE (alumni_id, organisation_id, position, joining_date);

-- ---------------------------------------------------------------------
-- Foreign keys
-- ---------------------------------------------------------------------
ALTER TABLE employees
    ADD CONSTRAINT fk_employees_department
        FOREIGN KEY (department_id) REFERENCES departments (department_id)
        ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE alumni
    ADD CONSTRAINT fk_alumni_student
        FOREIGN KEY (student_id) REFERENCES students (student_id)
        ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE alumni_education
    ADD CONSTRAINT fk_alumni_education_alumni
        FOREIGN KEY (alumni_id) REFERENCES alumni (alumni_id)
        ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE alumni_organisation
    ADD CONSTRAINT fk_alumni_organisation_alumni
        FOREIGN KEY (alumni_id) REFERENCES alumni (alumni_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    ADD CONSTRAINT fk_alumni_organisation_organisation
        FOREIGN KEY (organisation_id) REFERENCES organisations (organisation_id)
        ON UPDATE CASCADE ON DELETE RESTRICT;

-- ---------------------------------------------------------------------
-- Check constraints (data rules enforced even if the API is bypassed)
-- ---------------------------------------------------------------------
ALTER TABLE alumni
    ADD CONSTRAINT ck_alumni_contact_number
        CHECK (contact_number IS NULL OR contact_number ~ '^[+]?[0-9]{7,15}$');

ALTER TABLE alumni_education
    ADD CONSTRAINT ck_alumni_education_years
        CHECK (joining_year BETWEEN 1950 AND 2100
           AND passing_year BETWEEN 1950 AND 2100
           AND joining_year <= passing_year);

ALTER TABLE alumni_organisation
    ADD CONSTRAINT ck_alumni_organisation_dates
        CHECK (leaving_date IS NULL OR leaving_date >= joining_date);

-- ---------------------------------------------------------------------
-- Indexes. PostgreSQL does not index foreign-key columns automatically, so they are added here.
-- (The UNIQUE constraints above already index alumni_id on both child tables.)
-- ---------------------------------------------------------------------
CREATE INDEX idx_employees_department      ON employees (department_id);
CREATE INDEX idx_students_name             ON students (last_name, first_name);
CREATE INDEX idx_students_graduation       ON students (graduation_year);
CREATE INDEX idx_alumni_org_organisation   ON alumni_organisation (organisation_id);

-- ---------------------------------------------------------------------
-- Keep alumni.updated_at current on every update
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_alumni_updated_at
    BEFORE UPDATE ON alumni
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
