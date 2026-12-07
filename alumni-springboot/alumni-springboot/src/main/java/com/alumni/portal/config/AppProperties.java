package com.alumni.portal.config;

import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** Settings under the "app." prefix in application.properties. */
@ConfigurationProperties(prefix = "app")
public record AppProperties(
        List<String> corsOrigins,
        @DefaultValue("google") String authMode,
        @DefaultValue("") String googleClientId,
        @DefaultValue("") String jwtSecret,
        @DefaultValue("8h") Duration jwtExpiration) {

    public boolean isMockAuth() {
        return "mock".equals(authMode);
    }
}
