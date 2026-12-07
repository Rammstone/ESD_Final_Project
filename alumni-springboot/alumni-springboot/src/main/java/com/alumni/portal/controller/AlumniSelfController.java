package com.alumni.portal.controller;

import com.alumni.portal.dto.AlumniProfile;
import com.alumni.portal.dto.AlumniSummary;
import com.alumni.portal.dto.EducationRecord;
import com.alumni.portal.dto.WorkRecord;
import com.alumni.portal.exception.ApiException;
import com.alumni.portal.security.AuthenticatedUser;
import com.alumni.portal.service.AlumniService;
import com.alumni.portal.validation.InputValidator;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Normal user (ALUMNI): view and update the signed-in alumnus's OWN profile. Access is enforced in SecurityConfig. */
@RestController
@RequestMapping("/api/alumni/me")
public class AlumniSelfController {
    private final AlumniService service;
    private final InputValidator validator;

    public AlumniSelfController(AlumniService service, InputValidator validator) {
        this.service = service;
        this.validator = validator;
    }

    /** The alumnus id always comes from the verified session token, never from the request. */
    private static int me(AuthenticatedUser user) {
        if (user.alumniId() == null) throw ApiException.forbidden("This account has no alumni record.");
        return user.alumniId();
    }

    @GetMapping
    public AlumniProfile profile(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.getProfile(me(user));
    }

    @PutMapping("/contact")
    public AlumniSummary updateContact(@AuthenticationPrincipal AuthenticatedUser user,
                                       @RequestBody(required = false) Map<String, Object> body) {
        return service.updateContact(me(user), body);
    }

    // ---- further education
    @PostMapping("/education")
    public ResponseEntity<EducationRecord> addEducation(@AuthenticationPrincipal AuthenticatedUser user,
                                                        @RequestBody(required = false) Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.addEducation(me(user), body));
    }

    @PutMapping("/education/{educationId}")
    public EducationRecord updateEducation(@AuthenticationPrincipal AuthenticatedUser user,
                                           @PathVariable String educationId,
                                           @RequestBody(required = false) Map<String, Object> body) {
        return service.updateEducation(me(user), validator.parseId(educationId, "Education id"), body);
    }

    @DeleteMapping("/education/{educationId}")
    public ResponseEntity<Void> deleteEducation(@AuthenticationPrincipal AuthenticatedUser user,
                                                @PathVariable String educationId) {
        service.deleteEducation(me(user), validator.parseId(educationId, "Education id"));
        return ResponseEntity.noContent().build();
    }

    // ---- organisations worked / working for
    @PostMapping("/organisations")
    public ResponseEntity<WorkRecord> addOrganisation(@AuthenticationPrincipal AuthenticatedUser user,
                                                      @RequestBody(required = false) Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.addOrganisation(me(user), body));
    }

    @PutMapping("/organisations/{recordId}")
    public WorkRecord updateOrganisation(@AuthenticationPrincipal AuthenticatedUser user,
                                         @PathVariable String recordId,
                                         @RequestBody(required = false) Map<String, Object> body) {
        return service.updateOrganisation(me(user), validator.parseId(recordId, "Record id"), body);
    }

    @DeleteMapping("/organisations/{recordId}")
    public ResponseEntity<Void> deleteOrganisation(@AuthenticationPrincipal AuthenticatedUser user,
                                                   @PathVariable String recordId) {
        service.deleteOrganisation(me(user), validator.parseId(recordId, "Record id"));
        return ResponseEntity.noContent().build();
    }
}
