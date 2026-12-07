package com.alumni.portal.repository;

import com.alumni.portal.dto.OutreachEmployee;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class EmployeeRepository {
    /** Employees of this department receive the ADMIN role. */
    public static final String OUTREACH_DEPARTMENT = "Outreach";

    private final JdbcTemplate jdbc;

    public EmployeeRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public Optional<OutreachEmployee> findOutreachEmployeeByEmail(String email) {
        List<OutreachEmployee> rows = jdbc.query("""
                SELECT e.employee_id, e.first_name, e.last_name, e.email
                  FROM employees e
                  JOIN departments d ON d.department_id = e.department_id
                 WHERE LOWER(e.email) = LOWER(?) AND d.name = ?
                """,
                (rs, i) -> new OutreachEmployee(rs.getInt("employee_id"), rs.getString("first_name"),
                        rs.getString("last_name"), rs.getString("email")),
                email, OUTREACH_DEPARTMENT);
        return rows.stream().findFirst();
    }
}
