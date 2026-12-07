package com.alumni.portal.service;

import com.alumni.portal.dto.AlumniProfile;
import com.alumni.portal.dto.AlumniSummary;
import com.alumni.portal.dto.EducationRecord;
import com.alumni.portal.dto.Organisation;
import com.alumni.portal.dto.PageResult;
import com.alumni.portal.dto.WorkRecord;
import com.alumni.portal.exception.ApiException;
import com.alumni.portal.repository.AlumniOrganisationRepository;
import com.alumni.portal.repository.AlumniRepository;
import com.alumni.portal.repository.EducationRepository;
import com.alumni.portal.repository.OrganisationRepository;
import com.alumni.portal.validation.EducationInput;
import com.alumni.portal.validation.InputValidator;
import com.alumni.portal.validation.SearchQuery;
import com.alumni.portal.validation.WorkInput;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business logic of use case 8.3 "Alumni Details Update":
 * contact information, further education and organisations worked / working for.
 * Every method that takes an alumniId is used both by the alumnus (own id from the token)
 * and by the admin (id from the URL); a record can only be changed through the alumnus that owns it.
 */
@Service
public class AlumniService {
    private static final String EDUCATION_DUPLICATE =
            "You already have this degree from this college for the same passing year.";
    private static final String WORK_DUPLICATE =
            "This position at this organisation with the same joining date is already listed.";

    private final AlumniRepository alumni;
    private final EducationRepository education;
    private final AlumniOrganisationRepository work;
    private final OrganisationRepository organisations;
    private final InputValidator validator;

    public AlumniService(AlumniRepository alumni, EducationRepository education, AlumniOrganisationRepository work,
                         OrganisationRepository organisations, InputValidator validator) {
        this.alumni = alumni;
        this.education = education;
        this.work = work;
        this.organisations = organisations;
        this.validator = validator;
    }

    // ------------------------------------------------------------------ reading
    @Transactional(readOnly = true)
    public AlumniProfile getProfile(int alumniId) {
        AlumniSummary a = requireAlumnus(alumniId);
        return AlumniProfile.of(a, education.findByAlumni(alumniId), work.findByAlumni(alumniId));
    }

    @Transactional(readOnly = true)
    public PageResult<AlumniSummary> search(SearchQuery query) {
        long total = alumni.count(query.q(), query.graduationYear());
        List<AlumniSummary> items = alumni.search(query.q(), query.graduationYear(), query.page(), query.pageSize());
        return new PageResult<>(items, total, query.page(), query.pageSize());
    }

    public List<Organisation> listOrganisations() {
        return organisations.findAll();
    }

    // ------------------------------------------------------------------ contact information
    @Transactional
    public AlumniSummary updateContact(int alumniId, Map<String, Object> body) {
        String contactNumber = validator.contactNumber(body);
        requireAlumnus(alumniId);
        alumni.updateContactNumber(alumniId, contactNumber);
        return requireAlumnus(alumniId);
    }

    // ------------------------------------------------------------------ further education
    @Transactional
    public EducationRecord addEducation(int alumniId, Map<String, Object> body) {
        EducationInput data = validator.education(body);
        requireAlumnus(alumniId);
        if (education.existsDuplicate(alumniId, data, 0)) throw ApiException.conflict(EDUCATION_DUPLICATE);
        return requireEducation(alumniId, education.insert(alumniId, data));
    }

    @Transactional
    public EducationRecord updateEducation(int alumniId, int educationId, Map<String, Object> body) {
        EducationInput data = validator.education(body);
        requireEducation(alumniId, educationId);
        if (education.existsDuplicate(alumniId, data, educationId)) throw ApiException.conflict(EDUCATION_DUPLICATE);
        education.update(educationId, data);
        return requireEducation(alumniId, educationId);
    }

    @Transactional
    public void deleteEducation(int alumniId, int educationId) {
        requireEducation(alumniId, educationId);
        education.delete(educationId);
    }

    // ------------------------------------------------------------------ organisations worked / working for
    @Transactional
    public WorkRecord addOrganisation(int alumniId, Map<String, Object> body) {
        WorkInput data = validator.work(body);
        requireAlumnus(alumniId);
        requireExistingOrganisation(data.organisationId());
        if (work.existsDuplicate(alumniId, data, 0)) throw ApiException.conflict(WORK_DUPLICATE);
        return requireWork(alumniId, work.insert(alumniId, data));
    }

    @Transactional
    public WorkRecord updateOrganisation(int alumniId, int recordId, Map<String, Object> body) {
        WorkInput data = validator.work(body);
        requireWork(alumniId, recordId);
        requireExistingOrganisation(data.organisationId());
        if (work.existsDuplicate(alumniId, data, recordId)) throw ApiException.conflict(WORK_DUPLICATE);
        work.update(recordId, data);
        return requireWork(alumniId, recordId);
    }

    @Transactional
    public void deleteOrganisation(int alumniId, int recordId) {
        requireWork(alumniId, recordId);
        work.delete(recordId);
    }

    // ------------------------------------------------------------------ guards
    private AlumniSummary requireAlumnus(int alumniId) {
        return alumni.findById(alumniId).orElseThrow(() -> ApiException.notFound("Alumnus not found."));
    }

    /** A record that belongs to somebody else is reported as "not found", so ids cannot be probed. */
    private EducationRecord requireEducation(int alumniId, int educationId) {
        return education.findById(educationId).filter(r -> r.alumniId() == alumniId)
                .orElseThrow(() -> ApiException.notFound("Education record not found."));
    }

    private WorkRecord requireWork(int alumniId, int recordId) {
        return work.findById(recordId).filter(r -> r.alumniId() == alumniId)
                .orElseThrow(() -> ApiException.notFound("Organisation record not found."));
    }

    private void requireExistingOrganisation(int organisationId) {
        if (!organisations.exists(organisationId)) {
            throw ApiException.fieldError("organisationId", "The selected organisation does not exist.");
        }
    }
}
