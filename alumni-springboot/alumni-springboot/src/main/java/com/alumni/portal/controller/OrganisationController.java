package com.alumni.portal.controller;

import com.alumni.portal.dto.Organisation;
import com.alumni.portal.service.AlumniService;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Reference data for the organisation drop-down (organisations are registered by use case 8.1). */
@RestController
@RequestMapping("/api/organisations")
public class OrganisationController {
    private final AlumniService service;

    public OrganisationController(AlumniService service) { this.service = service; }

    @GetMapping
    public Map<String, List<Organisation>> list() {
        return Map.of("items", service.listOrganisations());
    }
}
