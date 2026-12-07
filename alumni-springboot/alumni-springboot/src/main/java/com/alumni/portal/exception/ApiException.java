package com.alumni.portal.exception;

import java.util.Map;

/** An expected, client-caused error. Becomes {"error":{"code","message","details"}} with the given HTTP status. */
public class ApiException extends RuntimeException {
    private static final long serialVersionUID = 1L;

    private final int status;
    private final String code;
    private final transient Map<String, String> details;

    public ApiException(int status, String code, String message, Map<String, String> details) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
    }

    public int getStatus() { return status; }
    public String getCode() { return code; }
    public Map<String, String> getDetails() { return details; }

    public static ApiException badRequest(String message) { return new ApiException(400, "VALIDATION_ERROR", message, null); }
    public static ApiException badRequest(String message, Map<String, String> details) { return new ApiException(400, "VALIDATION_ERROR", message, details); }
    public static ApiException fieldError(String field, String message) { return badRequest(message, Map.of(field, message)); }
    public static ApiException unauthorized(String message) { return new ApiException(401, "UNAUTHORIZED", message, null); }
    public static ApiException forbidden(String message) { return new ApiException(403, "FORBIDDEN", message, null); }
    public static ApiException notFound(String message) { return new ApiException(404, "NOT_FOUND", message, null); }
    public static ApiException conflict(String message) { return new ApiException(409, "CONFLICT", message, null); }
    public static ApiException unavailable(String message) { return new ApiException(503, "SERVICE_UNAVAILABLE", message, null); }
}
