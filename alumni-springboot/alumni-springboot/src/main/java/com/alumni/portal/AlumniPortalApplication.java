package com.alumni.portal;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class AlumniPortalApplication {
    public static void main(String[] args) {
        SpringApplication.run(AlumniPortalApplication.class, args);
    }
}
