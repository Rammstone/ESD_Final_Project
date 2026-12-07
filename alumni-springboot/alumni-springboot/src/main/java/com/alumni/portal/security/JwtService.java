package com.alumni.portal.security;

import com.alumni.portal.config.AppProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

/** Creates and verifies the HS256 session token handed out after a successful Google sign-in. */
@Service
public class JwtService {
    private final SecretKey key;
    private final long lifetimeMillis;

    public JwtService(AppProperties props) {
        this.key = Keys.hmacShaKeyFor(props.jwtSecret().getBytes(StandardCharsets.UTF_8));
        this.lifetimeMillis = props.jwtExpiration().toMillis();
    }

    public String create(AuthenticatedUser user) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("role", user.role().name());
        claims.put("email", user.email());
        claims.put("name", user.name());
        if (user.alumniId() != null) claims.put("alumniId", user.alumniId());
        if (user.employeeId() != null) claims.put("employeeId", user.employeeId());
        long now = System.currentTimeMillis();
        return Jwts.builder().claims(claims)
                .issuedAt(new Date(now))
                .expiration(new Date(now + lifetimeMillis))
                .signWith(key, Jwts.SIG.HS256)
                .compact();
    }

    /** @throws JwtException if the token is malformed, tampered with, expired or carries an unknown role */
    public AuthenticatedUser parse(String token) {
        Claims c = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
        Role role;
        try {
            role = Role.valueOf(c.get("role", String.class));
        } catch (RuntimeException e) {
            throw new JwtException("Unknown role");
        }
        String email = c.get("email", String.class);
        if (email == null) throw new JwtException("Missing e-mail");
        return new AuthenticatedUser(role, email, c.get("name", String.class),
                c.get("alumniId", Integer.class), c.get("employeeId", Integer.class));
    }
}
