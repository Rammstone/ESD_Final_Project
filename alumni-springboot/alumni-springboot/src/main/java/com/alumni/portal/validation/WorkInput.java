package com.alumni.portal.validation;

import java.time.LocalDate;

/** Validated, normalised data for one organisation worked / working for. leavingDate == null means "still working". */
public record WorkInput(int organisationId, String position, LocalDate joiningDate, LocalDate leavingDate) {}
