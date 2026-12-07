package com.alumni.portal.config;

import com.alumni.portal.exception.ApiErrorWriter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.web.filter.OncePerRequestFilter;

/** Rejects request bodies larger than 50 KB (413) before any parsing happens. */
public class RequestSizeLimitFilter extends OncePerRequestFilter {
    static final long MAX_BYTES = 50 * 1024;
    private final ApiErrorWriter errors;

    public RequestSizeLimitFilter(ApiErrorWriter errors) { this.errors = errors; }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        if (req.getContentLengthLong() > MAX_BYTES) {
            errors.write(res, 413, "PAYLOAD_TOO_LARGE", "The request is too large.");
            return;
        }
        chain.doFilter(req, res);
    }
}
