package com.alumni.portal.repository;

import com.alumni.portal.dto.EducationRecord;
import com.alumni.portal.validation.EducationInput;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class EducationRepository {
    private static final String SELECT = """
            SELECT education_id, alumni_id, degree, joining_year, passing_year, college_name, address
              FROM alumni_education
            """;

    private static final RowMapper<EducationRecord> MAPPER = (rs, i) -> new EducationRecord(
            rs.getInt("education_id"), rs.getInt("alumni_id"), rs.getString("degree"),
            rs.getInt("joining_year"), rs.getInt("passing_year"),
            rs.getString("college_name"), rs.getString("address"));

    private final JdbcTemplate jdbc;

    public EducationRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public List<EducationRecord> findByAlumni(int alumniId) {
        return jdbc.query(SELECT + " WHERE alumni_id = ? ORDER BY passing_year DESC, education_id DESC", MAPPER, alumniId);
    }

    public Optional<EducationRecord> findById(int educationId) {
        return jdbc.query(SELECT + " WHERE education_id = ?", MAPPER, educationId).stream().findFirst();
    }

    /** True when another row of this alumnus has the same degree, college and passing year. */
    public boolean existsDuplicate(int alumniId, EducationInput e, int ignoreId) {
        Boolean found = jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM alumni_education
                                WHERE alumni_id = ? AND degree = ? AND college_name = ? AND passing_year = ?
                                  AND education_id <> ?)
                """, Boolean.class, alumniId, e.degree(), e.collegeName(), e.passingYear(), ignoreId);
        return Boolean.TRUE.equals(found);
    }

    public int insert(int alumniId, EducationInput e) {
        Integer id = jdbc.queryForObject("""
                INSERT INTO alumni_education (alumni_id, degree, joining_year, passing_year, college_name, address)
                VALUES (?, ?, ?, ?, ?, ?)
                RETURNING education_id
                """, Integer.class, alumniId, e.degree(), e.joiningYear(), e.passingYear(), e.collegeName(), e.address());
        return id;
    }

    public void update(int educationId, EducationInput e) {
        jdbc.update("""
                UPDATE alumni_education
                   SET degree = ?, joining_year = ?, passing_year = ?, college_name = ?, address = ?
                 WHERE education_id = ?
                """, e.degree(), e.joiningYear(), e.passingYear(), e.collegeName(), e.address(), educationId);
    }

    public void delete(int educationId) {
        jdbc.update("DELETE FROM alumni_education WHERE education_id = ?", educationId);
    }
}
