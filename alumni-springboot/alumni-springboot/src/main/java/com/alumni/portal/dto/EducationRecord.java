package com.alumni.portal.dto;

public record EducationRecord(
        int id,
        int alumniId,
        String degree,
        int joiningYear,
        int passingYear,
        String collegeName,
        String address) {}
