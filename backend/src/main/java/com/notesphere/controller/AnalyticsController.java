package com.notesphere.controller;

import com.notesphere.config.UserDetailsImpl;
import com.notesphere.dto.AnalyticsDtos.AnalyticsDto;
import com.notesphere.service.AnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/api/workspaces/{workspaceId}/analytics")
    public ResponseEntity<AnalyticsDto> getAnalytics(@PathVariable Long workspaceId,
                                                     @AuthenticationPrincipal UserDetailsImpl userDetails) {
        AnalyticsDto dto = analyticsService.getWorkspaceAnalytics(workspaceId, userDetails.getUser());
        return ResponseEntity.ok(dto);
    }
}
