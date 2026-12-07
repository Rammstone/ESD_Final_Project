package com.alumni.portal.dto;

import java.time.OffsetDateTime;
import java.util.List;

/** Full profile: alumnus + further education + organisations. Field names are the JSON contract used by the React app. */
public record AlumniProfile(
        int id,
        String email,
        String contactNumber,
        OffsetDateTime updatedAt,
        int studentId,
        String rollNumber,
        String firstName,
        String lastName,
        Integer graduationYear,
        List<EducationRecord> education,
        List<WorkRecord> organisations) {

    public static AlumniProfile of(AlumniSummary a, List<EducationRecord> education, List<WorkRecord> organisations) {
        return new AlumniProfile(a.id(), a.email(), a.contactNumber(), a.updatedAt(), a.studentId(), a.rollNumber(),
                a.firstName(), a.lastName(), a.graduationYear(), education, organisations);
    }
}
