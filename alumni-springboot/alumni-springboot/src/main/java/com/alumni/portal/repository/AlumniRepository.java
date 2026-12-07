package com.alumni.portal.repository;

import com.alumni.portal.dto.AlumniSummary;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class AlumniRepository {
    private static final String SELECT = """
            SELECT a.alumni_id, a.email, a.contact_number, a.updated_at,
                   s.student_id, s.roll_number, s.first_name, s.last_name, s.graduation_year
              FROM alumni a
              JOIN students s ON s.student_id = a.student_id
            """;

    private static final RowMapper<AlumniSummary> MAPPER = AlumniRepository::map;

    private final JdbcTemplate jdbc;

    public AlumniRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    private static AlumniSummary map(ResultSet rs, int rowNum) throws SQLException {
        int gradYear = rs.getInt("graduation_year");
        Integer graduationYear = rs.wasNull() ? null : gradYear;
        return new AlumniSummary(
                rs.getInt("alumni_id"), rs.getString("email"), rs.getString("contact_number"),
                rs.getObject("updated_at", OffsetDateTime.class),
                rs.getInt("student_id"), rs.getString("roll_number"),
                rs.getString("first_name"), rs.getString("last_name"), graduationYear);
    }

    public Optional<AlumniSummary> findById(int alumniId) {
        return jdbc.query(SELECT + " WHERE a.alumni_id = ?", MAPPER, alumniId).stream().findFirst();
    }

    /** E-mail comparison is case-insensitive (Google addresses are not case sensitive). */
    public Optional<AlumniSummary> findByEmail(String email) {
        return jdbc.query(SELECT + " WHERE LOWER(a.email) = LOWER(?)", MAPPER, email).stream().findFirst();
    }

    public void updateContactNumber(int alumniId, String contactNumber) {
        jdbc.update("UPDATE alumni SET contact_number = ? WHERE alumni_id = ?", contactNumber, alumniId);
    }

    /** Escapes LIKE wildcards so user text is matched literally. */
    static String escapeLike(String s) {
        return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    public long count(String q, Integer graduationYear) {
        List<Object> params = new ArrayList<>();
        String where = whereClause(q, graduationYear, params);
        Long total = jdbc.queryForObject(
                "SELECT COUNT(*) FROM alumni a JOIN students s ON s.student_id = a.student_id" + where,
                Long.class, params.toArray());
        return total == null ? 0 : total;
    }

    public List<AlumniSummary> search(String q, Integer graduationYear, int page, int pageSize) {
        List<Object> params = new ArrayList<>();
        String where = whereClause(q, graduationYear, params);
        params.add(pageSize);
        params.add((long) (page - 1) * pageSize);
        return jdbc.query(SELECT + where
                        + " ORDER BY s.last_name, s.first_name, a.alumni_id LIMIT ? OFFSET ?",
                MAPPER, params.toArray());
    }

    private static String whereClause(String q, Integer graduationYear, List<Object> params) {
        StringBuilder where = new StringBuilder();
        if (q != null && !q.isBlank()) {
            String like = "%" + escapeLike(q) + "%";
            where.append(" AND (s.first_name ILIKE ? ESCAPE '\\' OR s.last_name ILIKE ? ESCAPE '\\'"
                    + " OR (s.first_name || ' ' || s.last_name) ILIKE ? ESCAPE '\\'"
                    + " OR s.roll_number ILIKE ? ESCAPE '\\' OR a.email ILIKE ? ESCAPE '\\')");
            for (int i = 0; i < 5; i++) params.add(like);
        }
        if (graduationYear != null) {
            where.append(" AND s.graduation_year = ?");
            params.add(graduationYear);
        }
        return where.isEmpty() ? "" : " WHERE" + where.substring(4);
    }
}
