package com.alumni.portal.validation;

public record SearchQuery(String q, Integer graduationYear, int page, int pageSize) {}
