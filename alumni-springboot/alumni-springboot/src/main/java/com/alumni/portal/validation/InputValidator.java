package com.alumni.portal.validation;

import com.alumni.portal.exception.ApiException;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.Year;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;
import org.springframework.util.MultiValueMap;

/**
 * All request validation for the alumni module. Every rule has the same wording and the same field names
 * as the front end (frontend/src/lib/validate.js), so messages line up with the form fields.
 * Errors are collected per field; the first one becomes the message and all of them go into "details".
 */
@Component
public class InputValidator {
    static final int MIN_YEAR = 1950;
    static final int MAX_FUTURE_PASSING_YEARS = 10; // allows courses that are still in progress

    private static final Pattern DIGITS = Pattern.compile("-?\\d+");
    private static final Pattern PHONE = Pattern.compile("\\+?[0-9]{7,15}");
    private static final Pattern ISO_DATE = Pattern.compile("\\d{4}-\\d{2}-\\d{2}");
    private static final Pattern ID = Pattern.compile("[1-9]\\d{0,9}");

    // ---------------------------------------------------------------- contact information
    /** @return the normalised number, or null when the alumnus wants to remove it */
    public String contactNumber(Map<String, Object> body) {
        requireBody(body);
        String msg;
        if (!body.containsKey("contactNumber")) {
            msg = "Contact number is required (send an empty value to remove it).";
        } else {
            Object raw = body.get("contactNumber");
            if (raw == null || (raw instanceof String s && s.isBlank())) return null;
            if (!(raw instanceof String) && !(raw instanceof Number)) {
                msg = "Contact number must be text.";
            } else {
                String compact = raw.toString().trim().replaceAll("[\\s-]", "");
                if (PHONE.matcher(compact).matches()) return compact;
                msg = "Enter 7 to 15 digits, optionally starting with + (spaces and hyphens are fine).";
            }
        }
        throw ApiException.fieldError("contactNumber", msg);
    }

    // ---------------------------------------------------------------- education
    public EducationInput education(Map<String, Object> body) {
        requireBody(body);
        Map<String, String> errors = new LinkedHashMap<>();
        String degree = text(errors, body, "degree", "Degree", 2, 100);
        String college = text(errors, body, "collegeName", "College name", 2, 200);
        String address = text(errors, body, "address", "Address", 3, 500);
        Integer joining = integer(errors, body, "joiningYear", "Joining year");
        Integer passing = integer(errors, body, "passingYear", "Passing year");

        int thisYear = Year.now().getValue();
        if (joining != null && (joining < MIN_YEAR || joining > thisYear)) {
            errors.put("joiningYear", "Joining year must be between " + MIN_YEAR + " and " + thisYear + ".");
        }
        int maxPassing = thisYear + MAX_FUTURE_PASSING_YEARS;
        if (passing != null && (passing < MIN_YEAR || passing > maxPassing)) {
            errors.put("passingYear", "Passing year must be between " + MIN_YEAR + " and " + maxPassing + ".");
        }
        if (joining != null && passing != null && !errors.containsKey("joiningYear")
                && !errors.containsKey("passingYear") && passing < joining) {
            errors.put("passingYear", "Passing year cannot be earlier than the joining year.");
        }
        throwIfAny(errors);
        return new EducationInput(degree, college, address, joining, passing);
    }

    // ---------------------------------------------------------------- organisation worked / working for
    public WorkInput work(Map<String, Object> body) {
        requireBody(body);
        Map<String, String> errors = new LinkedHashMap<>();
        Integer organisationId = integer(errors, body, "organisationId", "Organisation");
        if (organisationId != null && organisationId < 1) {
            errors.put("organisationId", "Select a valid organisation.");
        }
        String position = text(errors, body, "position", "Position", 2, 100);
        LocalDate today = LocalDate.now();

        LocalDate joining = null;
        Object rawJoining = body.get("joiningDate");
        if (rawJoining == null || "".equals(rawJoining)) {
            errors.put("joiningDate", "Joining date is required.");
        } else {
            joining = parseDate(rawJoining);
            if (joining == null) {
                errors.put("joiningDate", "Joining date must be a valid date (YYYY-MM-DD).");
            } else if (joining.isBefore(LocalDate.of(MIN_YEAR, 1, 1))) {
                errors.put("joiningDate", "Joining date cannot be before " + MIN_YEAR + ".");
            } else if (joining.isAfter(today)) {
                errors.put("joiningDate", "Joining date cannot be in the future.");
            }
        }

        LocalDate leaving = null; // empty = still working there
        Object rawLeaving = body.get("leavingDate");
        if (rawLeaving != null && !"".equals(rawLeaving)) {
            leaving = parseDate(rawLeaving);
            if (leaving == null) {
                errors.put("leavingDate", "Leaving date must be a valid date (YYYY-MM-DD).");
            } else if (leaving.isAfter(today)) {
                errors.put("leavingDate", "Leaving date cannot be in the future. Leave it empty if you still work here.");
            } else if (joining != null && !errors.containsKey("joiningDate") && leaving.isBefore(joining)) {
                errors.put("leavingDate", "Leaving date cannot be before the joining date.");
            }
        }
        throwIfAny(errors);
        return new WorkInput(organisationId, position, joining, leaving);
    }

    // ---------------------------------------------------------------- path and query parameters
    public int parseId(String value, String label) {
        if (value == null || !ID.matcher(value).matches() || Long.parseLong(value) > Integer.MAX_VALUE) {
            throw ApiException.badRequest(label + " must be a positive whole number.");
        }
        return Integer.parseInt(value);
    }

    public SearchQuery searchQuery(MultiValueMap<String, String> params) {
        Map<String, String> errors = new LinkedHashMap<>();
        String q = "";
        String rawQ = single(params, "q", errors, "Search text must be a single value.");
        if (rawQ != null) q = rawQ.trim().length() > 100 ? rawQ.trim().substring(0, 100) : rawQ.trim();

        Integer graduationYear = null;
        String rawYear = single(params, "graduationYear", errors, "Graduation year must be a single value.");
        if (rawYear != null && !rawYear.isEmpty()) {
            if (!rawYear.matches("\\d{4}")) errors.put("graduationYear", "Graduation year must be a 4-digit year.");
            else graduationYear = Integer.parseInt(rawYear);
        }

        int page = 1;
        String rawPage = single(params, "page", errors, "Page must be a positive whole number.");
        if (rawPage != null) {
            if (!rawPage.matches("[1-9]\\d{0,5}")) errors.put("page", "Page must be a positive whole number.");
            else page = Integer.parseInt(rawPage);
        }

        int pageSize = 20;
        String rawSize = single(params, "pageSize", errors, "Page size must be between 1 and 100.");
        if (rawSize != null) {
            if (!rawSize.matches("[1-9]\\d{0,2}") || Integer.parseInt(rawSize) > 100) {
                errors.put("pageSize", "Page size must be between 1 and 100.");
            } else pageSize = Integer.parseInt(rawSize);
        }
        throwIfAny(errors);
        return new SearchQuery(q, graduationYear, page, pageSize);
    }

    // ---------------------------------------------------------------- helpers
    private static String single(MultiValueMap<String, String> params, String key, Map<String, String> errors, String repeatedMessage) {
        List<String> values = params.get(key);
        if (values == null || values.isEmpty()) return null;
        if (values.size() > 1) {
            errors.put(key, repeatedMessage);
            return null;
        }
        return values.get(0) == null ? "" : values.get(0);
    }

    private static void requireBody(Map<String, Object> body) {
        if (body == null) throw ApiException.badRequest("Request body must be a JSON object.");
    }

    /** Required text: trimmed, inner whitespace collapsed, length-checked. Records the error instead of throwing. */
    private static String text(Map<String, String> errors, Map<String, Object> body, String key, String label, int min, int max) {
        Object raw = body.get(key);
        if (raw == null || (raw instanceof String s && s.isBlank())) {
            errors.put(key, label + " is required.");
            return null;
        }
        if (!(raw instanceof String s)) {
            errors.put(key, label + " must be text.");
            return null;
        }
        String v = s.trim().replaceAll("\\s+", " ");
        if (v.length() < min) {
            errors.put(key, label + " must be at least " + min + " characters.");
            return null;
        }
        if (v.length() > max) {
            errors.put(key, label + " must be at most " + max + " characters.");
            return null;
        }
        return v;
    }

    /** Whole number given as a JSON number or a numeric string. */
    private static Integer integer(Map<String, String> errors, Map<String, Object> body, String key, String label) {
        Object raw = body.get(key);
        if (raw == null || (raw instanceof String s && s.isBlank())) {
            errors.put(key, label + " is required.");
            return null;
        }
        try {
            if (raw instanceof Number n) {
                double d = n.doubleValue();
                if (d == Math.rint(d) && Math.abs(d) <= Integer.MAX_VALUE) return (int) d;
            } else if (raw instanceof String s && DIGITS.matcher(s.trim()).matches()) {
                long v = Long.parseLong(s.trim());
                if (Math.abs(v) <= Integer.MAX_VALUE) return (int) v;
            }
        } catch (NumberFormatException ignored) {
            // falls through to the error below
        }
        errors.put(key, label + " must be a whole number.");
        return null;
    }

    /** Strict YYYY-MM-DD that is also a real calendar date; anything else (including non-strings) gives null. */
    private static LocalDate parseDate(Object raw) {
        if (!(raw instanceof String s) || !ISO_DATE.matcher(s).matches()) return null;
        try {
            return LocalDate.parse(s);
        } catch (DateTimeException e) {
            return null;
        }
    }

    private static void throwIfAny(Map<String, String> errors) {
        if (!errors.isEmpty()) {
            throw ApiException.badRequest(errors.values().iterator().next(), errors);
        }
    }
}
