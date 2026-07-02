package com.notesphere.controller;

import com.notesphere.config.UserDetailsImpl;
import com.notesphere.model.AuditLog;
import com.notesphere.service.AuditLogService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class AuditLogController {

    private final AuditLogService auditLogService;

    public AuditLogController(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    @GetMapping("/api/admin/audit-logs")
    public ResponseEntity<List<AuditLog>> getPlatformLogs(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        List<AuditLog> list = auditLogService.getPlatformLogs(userDetails.getUser());
        return ResponseEntity.ok(list);
    }

    @GetMapping("/api/workspaces/{workspaceId}/audit-logs")
    public ResponseEntity<List<AuditLog>> getWorkspaceLogs(@PathVariable Long workspaceId,
                                                          @AuthenticationPrincipal UserDetailsImpl userDetails) {
        List<AuditLog> list = auditLogService.getWorkspaceLogs(workspaceId, userDetails.getUser());
        return ResponseEntity.ok(list);
    }
}
