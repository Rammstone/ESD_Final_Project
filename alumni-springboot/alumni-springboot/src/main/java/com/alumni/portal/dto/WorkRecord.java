package com.alumni.portal.dto;

import java.time.LocalDate;

/** One organisation an alumnus has worked / works for. leavingDate == null means "currently working". */
public record WorkRecord(
        int id,
        int alumniId,
        int organisationId,
        String organisationName,
        String organisationAddress,
        String position,
        LocalDate joiningDate,
        LocalDate leavingDate) {}
