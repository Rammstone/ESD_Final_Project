package com.alumni.portal.service;

import com.alumni.portal.config.AppProperties;
import com.alumni.portal.exception.ApiException;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Verifies a real Google ID token (signature, audience = our client id, expiry) and requires a verified e-mail. */
@Component
@ConditionalOnProperty(name = "app.auth-mode", havingValue = "google", matchIfMissing = true)
public class GoogleIdentityVerifier implements IdentityVerifier {
    private static final Logger log = LoggerFactory.getLogger(GoogleIdentityVerifier.class);
    private static final String FAILED = "Google sign-in failed. Please try again.";

    // One shared verifier: it caches Google's public keys between requests.
    private final GoogleIdTokenVerifier verifier;

    public GoogleIdentityVerifier(AppProperties props) {
        this.verifier = new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), GsonFactory.getDefaultInstance())
                .setAudience(List.of(props.googleClientId()))
                .build();
    }

    @Override
    public VerifiedIdentity verify(String credential) {
        try {
            GoogleIdToken token = verifier.verify(credential);
            if (token == null) throw ApiException.unauthorized(FAILED);
            GoogleIdToken.Payload payload = token.getPayload();
            if (payload.getEmail() == null || !Boolean.TRUE.equals(payload.getEmailVerified())) {
                throw ApiException.unauthorized(FAILED);
            }
            String email = payload.getEmail().toLowerCase();
            Object name = payload.get("name");
            return new VerifiedIdentity(email, name == null ? email : name.toString());
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            throw ApiException.unauthorized(FAILED);
        } catch (IOException e) {
            log.warn("Could not reach Google to verify a token: {}", e.getMessage());
            throw ApiException.unavailable("Could not reach Google to verify your sign-in. Please try again shortly.");
        }
    }
}
