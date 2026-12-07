package com.alumni.portal.validation;

/** Validated, normalised data for one further-education record. */
public record EducationInput(String degree, String collegeName, String address, int joiningYear, int passingYear) {}
