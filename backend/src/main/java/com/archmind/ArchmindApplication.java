package com.archmind;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ArchmindApplication {

    public static void main(String[] args) {
        SpringApplication.run(ArchmindApplication.class, args);
    }
}
