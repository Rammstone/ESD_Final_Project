package com.alumni.portal.repository;

import com.alumni.portal.dto.Organisation;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class OrganisationRepository {
    private final JdbcTemplate jdbc;

    public OrganisationRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public List<Organisation> findAll() {
        return jdbc.query("SELECT organisation_id, name, address FROM organisations ORDER BY name, organisation_id",
                (rs, i) -> new Organisation(rs.getInt("organisation_id"), rs.getString("name"), rs.getString("address")));
    }

    public boolean exists(int organisationId) {
        Boolean found = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM organisations WHERE organisation_id = ?)", Boolean.class, organisationId);
        return Boolean.TRUE.equals(found);
    }
}
