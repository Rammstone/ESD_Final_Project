package com.alumni.portal.service;

import com.alumni.portal.dto.AlumniSummary;
import com.alumni.portal.dto.LoginResult;
import com.alumni.portal.dto.OutreachEmployee;
import com.alumni.portal.exception.ApiException;
import com.alumni.portal.repository.AlumniRepository;
import com.alumni.portal.repository.EmployeeRepository;
import com.alumni.portal.security.AuthenticatedUser;
import com.alumni.portal.security.JwtService;
import com.alumni.portal.security.Role;
import java.util.Optional;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private final IdentityVerifier verifier;
    private final EmployeeRepository employees;
    private final AlumniRepository alumni;
    private final JwtService jwt;

    public AuthService(IdentityVerifier verifier, EmployeeRepository employees, AlumniRepository alumni, JwtService jwt) {
        this.verifier = verifier;
        this.employees = employees;
        this.alumni = alumni;
        this.jwt = jwt;
    }

    /**
     * Role-based access control. The role comes from the verified Google e-mail, never from the client:
     *   e-mail of an Outreach-department employee  -> ADMIN
     *   e-mail registered on an alumni record       -> ALUMNI (normal user)
     *   anything else                               -> 403
     */
    public LoginResult login(String credential) {
        if (credential == null || credential.length() < 10 || credential.length() > 4096) {
            throw ApiException.fieldError("credential", "A Google credential is required.");
        }
        VerifiedIdentity identity = verifier.verify(credential);
        String email = identity.email();

        Optional<OutreachEmployee> employee = employees.findOutreachEmployeeByEmail(email);
        if (employee.isPresent()) {
            OutreachEmployee e = employee.get();
            AuthenticatedUser user = new AuthenticatedUser(Role.ADMIN, email,
                    e.firstName() + " " + e.lastName(), null, e.employeeId());
            return new LoginResult(jwt.create(user), user.toSessionUser());
        }

        Optional<AlumniSummary> alumnus = alumni.findByEmail(email);
        if (alumnus.isPresent()) {
            AlumniSummary a = alumnus.get();
            AuthenticatedUser user = new AuthenticatedUser(Role.ALUMNI, email,
                    a.firstName() + " " + a.lastName(), a.id(), null);
            return new LoginResult(jwt.create(user), user.toSessionUser());
        }

        throw ApiException.forbidden(email
                + " is not registered as an alumnus or an Outreach employee. Contact the Outreach office.");
    }
}
