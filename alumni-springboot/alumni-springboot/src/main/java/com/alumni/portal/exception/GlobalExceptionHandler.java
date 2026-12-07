package com.alumni.portal.exception;

import java.sql.SQLException;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.dao.TransientDataAccessException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.transaction.TransactionException;
import org.springframework.web.HttpMediaTypeNotAcceptableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/** Turns every failure into the JSON error shape. Only truly unexpected problems become a 500. */
@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    ResponseEntity<Map<String, Object>> api(ApiException e) {
        return respond(e.getStatus(), e.getCode(), e.getMessage(), e.getDetails());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<Map<String, Object>> unreadable(HttpMessageNotReadableException e) {
        return respond(400, "VALIDATION_ERROR", "The request body is not valid JSON.", null);
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    ResponseEntity<Map<String, Object>> mediaType() {
        return respond(415, "UNSUPPORTED_MEDIA_TYPE", "Send the request body as application/json.", null);
    }

    @ExceptionHandler(HttpMediaTypeNotAcceptableException.class)
    ResponseEntity<Map<String, Object>> notAcceptable() {
        return respond(406, "NOT_ACCEPTABLE", "Only JSON responses are available.", null);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    ResponseEntity<Map<String, Object>> method(HttpRequestMethodNotSupportedException e) {
        return respond(405, "METHOD_NOT_ALLOWED", "This endpoint does not support " + e.getMethod() + ".", null);
    }

    @ExceptionHandler({NoResourceFoundException.class, NoHandlerFoundException.class})
    ResponseEntity<Map<String, Object>> noEndpoint(Exception e) {
        return respond(404, "NOT_FOUND", "No such endpoint.", null);
    }

    @ExceptionHandler({MethodArgumentTypeMismatchException.class, MissingServletRequestParameterException.class})
    ResponseEntity<Map<String, Object>> badParameter() {
        return respond(400, "VALIDATION_ERROR", "A request parameter is missing or has the wrong type.", null);
    }

    // ---- database errors ---------------------------------------------------------------------
    @ExceptionHandler(DuplicateKeyException.class)
    ResponseEntity<Map<String, Object>> duplicate() {
        return respond(409, "CONFLICT", "This record already exists.", null);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<Map<String, Object>> integrity(DataIntegrityViolationException e) {
        String state = sqlState(e);
        if ("23505".equals(state)) return respond(409, "CONFLICT", "This record already exists.", null);
        if ("23503".equals(state) && String.valueOf(e.getMostSpecificCause().getMessage()).contains("is still referenced")) {
            return respond(409, "CONFLICT", "This item is still in use and cannot be removed.", null);
        }
        if ("23503".equals(state)) return respond(400, "VALIDATION_ERROR", "A referenced item does not exist.", null);
        return respond(400, "VALIDATION_ERROR", "Some of the values are not allowed.", null);
    }

    @ExceptionHandler({DataAccessResourceFailureException.class, QueryTimeoutException.class,
            TransientDataAccessException.class, TransactionException.class})
    ResponseEntity<Map<String, Object>> databaseUnavailable(Exception e) {
        log.warn("Database unavailable: {}", e.getMessage());
        return respond(503, "SERVICE_UNAVAILABLE", "The database is temporarily unavailable. Please try again shortly.", null);
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<Map<String, Object>> unexpected(Exception e) {
        log.error("Unexpected error", e);
        return respond(500, "INTERNAL_ERROR", "Something went wrong on our side. Please try again.", null);
    }

    private static String sqlState(Throwable t) {
        for (Throwable c = t; c != null; c = c.getCause()) {
            if (c instanceof SQLException s && s.getSQLState() != null) return s.getSQLState();
        }
        return null;
    }

    private static ResponseEntity<Map<String, Object>> respond(int status, String code, String message, Map<String, String> details) {
        return ResponseEntity.status(status).body(ApiErrorWriter.body(code, message, details));
    }
}
