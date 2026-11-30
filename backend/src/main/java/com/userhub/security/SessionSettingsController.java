package com.userhub.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SessionSettingsController {
    private final int inactivityTimeoutMinutes;

    public SessionSettingsController(@Value("${userhub.session.inactivity-timeout-minutes:10}") int inactivityTimeoutMinutes) {
        if (inactivityTimeoutMinutes <= 0) {
            throw new IllegalArgumentException("The inactivity timeout must be greater than zero");
        }
        this.inactivityTimeoutMinutes = inactivityTimeoutMinutes;
    }

    @GetMapping("/api/v1/admin/auth/session-settings")
    public SessionSettings settings() {
        return new SessionSettings(inactivityTimeoutMinutes);
    }

    public record SessionSettings(int inactivityTimeoutMinutes) {
    }
}
