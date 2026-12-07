package com.alumni.portal.config;

import com.alumni.portal.exception.ApiErrorWriter;
import com.alumni.portal.security.JwtFilter;
import com.alumni.portal.security.JwtService;
import com.alumni.portal.security.Role;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * Role-based access control:
 *   /api/health, /api/auth/google          public
 *   /api/auth/me, /api/organisations       any signed-in user
 *   /api/alumni/me/**                      ALUMNI (normal user)
 *   /api/admin/**                          ADMIN  (Outreach employee)
 * Any other path is left open so that Spring answers it with a JSON 404.
 */
@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http, JwtService jwtService, ApiErrorWriter errors) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())              // stateless API; the token is sent in a header, not a cookie
                .cors(Customizer.withDefaults())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(a -> a
                        .requestMatchers("/api/health", "/api/auth/google").permitAll()
                        .requestMatchers("/api/admin/**").hasRole(Role.ADMIN.name())
                        .requestMatchers("/api/alumni/me", "/api/alumni/me/**").hasRole(Role.ALUMNI.name())
                        .requestMatchers("/api/auth/me", "/api/organisations").authenticated()
                        .anyRequest().permitAll())
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> {
                            boolean badToken = req.getAttribute(JwtFilter.INVALID_TOKEN_ATTRIBUTE) != null;
                            errors.write(res, 401, "UNAUTHORIZED", badToken
                                    ? "Your session has expired. Please sign in again."
                                    : "Please sign in to continue.");
                        })
                        .accessDeniedHandler((req, res, ex) ->
                                errors.write(res, 403, "FORBIDDEN", "You do not have permission to do this.")))
                .addFilterBefore(new RequestSizeLimitFilter(errors), org.springframework.security.web.context.SecurityContextHolderFilter.class)
                .addFilterBefore(new JwtFilter(jwtService), UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(AppProperties props) {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(props.corsOrigins() == null ? List.of() : props.corsOrigins().stream().map(String::trim).toList());
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        cors.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cors);
        return source;
    }
}
