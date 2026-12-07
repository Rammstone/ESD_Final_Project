package com.alumni.portal.controller;

import com.alumni.portal.dto.AlumniProfile;
import com.alumni.portal.dto.AlumniSummary;
import com.alumni.portal.dto.EducationRecord;
import com.alumni.portal.dto.PageResult;
import com.alumni.portal.dto.WorkRecord;
import com.alumni.portal.service.AlumniService;
import com.alumni.portal.validation.InputValidator;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Admin (employee of the Outreach department): directory of alumni and edit access to any alumnus. */
@RestController
@RequestMapping("/api/admin/alumni")
public class AdminAlumniController {
    private final AlumniService service;
    private final InputValidator validator;

    public AdminAlumniController(AlumniService service, InputValidator validator) {
        this.service = service;
        this.validator = validator;
    }

    /** GET /api/admin/alumni?q=&graduationYear=&page=&pageSize= */
    @GetMapping
    public PageResult<AlumniSummary> list(@RequestParam MultiValueMap<String, String> params) {
        return service.search(validator.searchQuery(params));
    }

    @GetMapping("/{alumniId}")
    public AlumniProfile profile(@PathVariable String alumniId) {
        return service.getProfile(validator.parseId(alumniId, "Alumni id"));
    }

    @PutMapping("/{alumniId}/contact")
    public AlumniSummary updateContact(@PathVariable String alumniId,
                                       @RequestBody(required = false) Map<String, Object> body) {
        return service.updateContact(validator.parseId(alumniId, "Alumni id"), body);
    }

    // ---- further education
    @PostMapping("/{alumniId}/education")
    public ResponseEntity<EducationRecord> addEducation(@PathVariable String alumniId,
                                                        @RequestBody(required = false) Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.addEducation(validator.parseId(alumniId, "Alumni id"), body));
    }

    @PutMapping("/{alumniId}/education/{educationId}")
    public EducationRecord updateEducation(@PathVariable String alumniId, @PathVariable String educationId,
                                           @RequestBody(required = false) Map<String, Object> body) {
        return service.updateEducation(validator.parseId(alumniId, "Alumni id"),
                validator.parseId(educationId, "Education id"), body);
    }

    @DeleteMapping("/{alumniId}/education/{educationId}")
    public ResponseEntity<Void> deleteEducation(@PathVariable String alumniId, @PathVariable String educationId) {
        service.deleteEducation(validator.parseId(alumniId, "Alumni id"), validator.parseId(educationId, "Education id"));
        return ResponseEntity.noContent().build();
    }

    // ---- organisations worked / working for
    @PostMapping("/{alumniId}/organisations")
    public ResponseEntity<WorkRecord> addOrganisation(@PathVariable String alumniId,
                                                      @RequestBody(required = false) Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.addOrganisation(validator.parseId(alumniId, "Alumni id"), body));
    }

    @PutMapping("/{alumniId}/organisations/{recordId}")
    public WorkRecord updateOrganisation(@PathVariable String alumniId, @PathVariable String recordId,
                                         @RequestBody(required = false) Map<String, Object> body) {
        return service.updateOrganisation(validator.parseId(alumniId, "Alumni id"),
                validator.parseId(recordId, "Record id"), body);
    }

    @DeleteMapping("/{alumniId}/organisations/{recordId}")
    public ResponseEntity<Void> deleteOrganisation(@PathVariable String alumniId, @PathVariable String recordId) {
        service.deleteOrganisation(validator.parseId(alumniId, "Alumni id"), validator.parseId(recordId, "Record id"));
        return ResponseEntity.noContent().build();
    }
}
