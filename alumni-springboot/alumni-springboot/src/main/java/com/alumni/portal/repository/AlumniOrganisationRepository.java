package com.alumni.portal.repository;

import com.alumni.portal.dto.WorkRecord;
import com.alumni.portal.validation.WorkInput;
import java.sql.Date;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class AlumniOrganisationRepository {
    private static final String SELECT = """
            SELECT ao.alumni_organisation_id, ao.alumni_id, ao.organisation_id,
                   o.name AS organisation_name, o.address AS organisation_address,
                   ao.position, ao.joining_date, ao.leaving_date
              FROM alumni_organisation ao
              JOIN organisations o ON o.organisation_id = ao.organisation_id
            """;

    private static final RowMapper<WorkRecord> MAPPER = (rs, i) -> {
        Date joined = rs.getDate("joining_date");
        Date left = rs.getDate("leaving_date");
        return new WorkRecord(
                rs.getInt("alumni_organisation_id"), rs.getInt("alumni_id"), rs.getInt("organisation_id"),
                rs.getString("organisation_name"), rs.getString("organisation_address"),
                rs.getString("position"),
                joined.toLocalDate(), left == null ? null : left.toLocalDate());
    };

    private final JdbcTemplate jdbc;

    public AlumniOrganisationRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    /** Current jobs first, then newest first. */
    public List<WorkRecord> findByAlumni(int alumniId) {
        return jdbc.query(SELECT + """
                 WHERE ao.alumni_id = ?
                 ORDER BY (ao.leaving_date IS NULL) DESC, ao.joining_date DESC, ao.alumni_organisation_id DESC
                """, MAPPER, alumniId);
    }

    public Optional<WorkRecord> findById(int id) {
        return jdbc.query(SELECT + " WHERE ao.alumni_organisation_id = ?", MAPPER, id).stream().findFirst();
    }

    public boolean existsDuplicate(int alumniId, WorkInput w, int ignoreId) {
        Boolean found = jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM alumni_organisation
                                WHERE alumni_id = ? AND organisation_id = ? AND position = ? AND joining_date = ?
                                  AND alumni_organisation_id <> ?)
                """, Boolean.class, alumniId, w.organisationId(), w.position(), Date.valueOf(w.joiningDate()), ignoreId);
        return Boolean.TRUE.equals(found);
    }

    public int insert(int alumniId, WorkInput w) {
        Integer id = jdbc.queryForObject("""
                INSERT INTO alumni_organisation (alumni_id, organisation_id, position, joining_date, leaving_date)
                VALUES (?, ?, ?, ?, ?)
                RETURNING alumni_organisation_id
                """, Integer.class, alumniId, w.organisationId(), w.position(),
                Date.valueOf(w.joiningDate()), w.leavingDate() == null ? null : Date.valueOf(w.leavingDate()));
        return id;
    }

    public void update(int id, WorkInput w) {
        jdbc.update("""
                UPDATE alumni_organisation
                   SET organisation_id = ?, position = ?, joining_date = ?, leaving_date = ?
                 WHERE alumni_organisation_id = ?
                """, w.organisationId(), w.position(), Date.valueOf(w.joiningDate()),
                w.leavingDate() == null ? null : Date.valueOf(w.leavingDate()), id);
    }

    public void delete(int id) {
        jdbc.update("DELETE FROM alumni_organisation WHERE alumni_organisation_id = ?", id);
    }
}
