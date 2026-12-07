package com.alumni.portal.dto;

import java.time.OffsetDateTime;

/** Alumnus joined with the matching student (name, roll number, graduation year). */
public record AlumniSummary(
        int id,
        String email,
        String contactNumber,
        OffsetDateTime updatedAt,
        int studentId,
        String rollNumber,
        String firstName,
        String lastName,
        Integer graduationYear) {}
