package com.alumni.portal.security;

import com.alumni.portal.dto.SessionUser;

/** The identity carried by the session token. alumniId is only set for ALUMNI, employeeId only for ADMIN. */
public record AuthenticatedUser(Role role, String email, String name, Integer alumniId, Integer employeeId) {
    public SessionUser toSessionUser() {
        return new SessionUser(role.name(), email, name, alumniId, employeeId);
    }
}
