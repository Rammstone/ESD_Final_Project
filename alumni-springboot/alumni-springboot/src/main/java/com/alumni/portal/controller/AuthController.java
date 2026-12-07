package com.alumni.portal.controller;

import com.alumni.portal.dto.LoginResult;
import com.alumni.portal.dto.SessionUser;
import com.alumni.portal.security.AuthenticatedUser;
import com.alumni.portal.service.AuthService;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;

    public AuthController(AuthService auth) { this.auth = auth; }

    /** Body: {"credential": "<Google ID token>"}. Returns the session token and the user. */
    @PostMapping("/google")
    public LoginResult google(@RequestBody(required = false) Map<String, Object> body) {
        Object credential = body == null ? null : body.get("credential");
        return auth.login(credential instanceof String s ? s : null);
    }

    @GetMapping("/me")
    public Map<String, SessionUser> me(@AuthenticationPrincipal AuthenticatedUser user) {
        return Map.of("user", user.toSessionUser());
    }
}
