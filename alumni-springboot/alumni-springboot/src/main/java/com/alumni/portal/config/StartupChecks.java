package com.alumni.portal.config;

import java.util.List;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

/** Fails fast, with a clear message, when the configuration cannot work or would be unsafe. */
@Component
public class StartupChecks {

    public StartupChecks(AppProperties props, Environment env) {
        if (!List.of("google", "mock").contains(props.authMode())) {
            throw new IllegalStateException("AUTH_MODE must be 'google' or 'mock'");
        }
        if (props.jwtSecret().length() < 32) {
            throw new IllegalStateException("JWT_SECRET is required and must be at least 32 characters long");
        }
        if (props.isMockAuth() && (env.acceptsProfiles(Profiles.of("prod", "production"))
                || "true".equalsIgnoreCase(System.getenv("PRODUCTION")))) {
            throw new IllegalStateException("AUTH_MODE=mock is not allowed in production");
        }
        if (!props.isMockAuth()) {
            String id = props.googleClientId();
            if (id.isBlank() || id.startsWith("your-client")) {
                throw new IllegalStateException("GOOGLE_CLIENT_ID is required when AUTH_MODE=google");
            }
        }
        if (props.jwtExpiration().isZero() || props.jwtExpiration().isNegative()) {
            throw new IllegalStateException("JWT_EXPIRATION must be a positive duration such as 8h");
        }
    }
}
