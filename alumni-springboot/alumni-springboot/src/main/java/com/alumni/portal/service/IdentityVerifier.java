package com.alumni.portal.service;

/** Turns the credential sent by the front end into a verified Google identity. */
public interface IdentityVerifier {
    /** @throws com.alumni.portal.exception.ApiException 401 when the credential is not valid */
    VerifiedIdentity verify(String credential);
}
