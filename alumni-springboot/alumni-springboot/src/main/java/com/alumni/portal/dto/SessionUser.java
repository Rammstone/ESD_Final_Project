package com.alumni.portal.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/** The signed-in user as the front end sees it. alumniId is set for ALUMNI, employeeId for ADMIN. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record SessionUser(String role, String email, String name, Integer alumniId, Integer employeeId) {}
