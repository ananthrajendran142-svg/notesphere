package com.notesphere.service;

import com.notesphere.dto.NotificationDto;
import com.notesphere.model.Notification;
import com.notesphere.model.NotificationType;
import com.notesphere.model.User;
import com.notesphere.model.Workspace;
import com.notesphere.repository.NotificationRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public NotificationService(NotificationRepository notificationRepository, SimpMessagingTemplate messagingTemplate) {
        this.notificationRepository = notificationRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public NotificationDto createNotification(User user, String message, NotificationType type, Workspace workspace) {
        Notification notification = new Notification(user, message, type, workspace);
        notification = notificationRepository.save(notification);
        
        NotificationDto dto = convertToDto(notification);
        // Send real-time WebSocket alert to user
        try {
            messagingTemplate.convertAndSendToUser(
                user.getEmail(),
                "/queue/notifications",
                dto
            );
        } catch (Exception e) {
            // Log warning, don't interrupt transaction if WebSockets fails
            System.err.println("WebSocket dispatch failed: " + e.getMessage());
        }
        return dto;
    }

    @Transactional(readOnly = true)
    public List<NotificationDto> getUserNotifications(User user) {
        return notificationRepository.findByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<NotificationDto> getUnreadNotifications(User user) {
        return notificationRepository.findByUserAndIsReadOrderByCreatedAtDesc(user, false)
                .stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public void markAsRead(Long notificationId, User user) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found"));
        if (!notification.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Unauthorized access to notification");
        }
        notification.setRead(true);
        notificationRepository.save(notification);
    }

    @Transactional
    public void markAllAsRead(User user) {
        List<Notification> unread = notificationRepository.findByUserAndIsReadOrderByCreatedAtDesc(user, false);
        for (Notification n : unread) {
            n.setRead(true);
        }
        notificationRepository.saveAll(unread);
    }

    public NotificationDto convertToDto(Notification n) {
        return new NotificationDto(
            n.getId(),
            n.getUser().getId(),
            n.getMessage(),
            n.getType(),
            n.isRead(),
            n.getWorkspace() != null ? n.getWorkspace().getId() : null,
            n.getWorkspace() != null ? n.getWorkspace().getName() : null,
            n.getCreatedAt()
        );
    }
}
