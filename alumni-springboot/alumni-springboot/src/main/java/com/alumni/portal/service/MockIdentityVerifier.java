package com.alumni.portal.service;

import com.alumni.portal.exception.ApiException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** TEST ONLY (AUTH_MODE=mock): accepts "mock:<email>". Refused at start-up when a prod profile is active. */
@Component
@ConditionalOnProperty(name = "app.auth-mode", havingValue = "mock")
public class MockIdentityVerifier implements IdentityVerifier {
    private static final Pattern MOCK = Pattern.compile("mock:([^\\s:]+@[^\\s:]+)");

    @Override
    public VerifiedIdentity verify(String credential) {
        Matcher m = MOCK.matcher(credential);
        if (!m.matches()) throw ApiException.unauthorized("Google sign-in failed. Please try again.");
        String email = m.group(1).toLowerCase();
        return new VerifiedIdentity(email, email);
    }
}
