package com.notesphere.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    @Value("${spring.mail.password}")
    private String mailPassword;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    @Async
    public void sendWelcomeEmail(String toEmail, String userName) {
        if (mailPassword == null || mailPassword.contains("PLACEHOLDER") || mailPassword.isEmpty()) {
            System.out.println("📧 [INFO] Real email credentials not configured in application.properties. Using console log fallback.");
            printMockWelcomeEmail(toEmail, userName);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(toEmail);
            message.setSubject("Welcome to NoteSphere, " + userName + "! 🪐");
            message.setText("Hi " + userName + ",\n\n" +
                    "Welcome to NoteSphere — your real-time collaborative workspace.\n" +
                    "We are thrilled to have you join us! Create workspaces, invite your team, and build beautiful notes together.\n\n" +
                    "Best regards,\n" +
                    "The NoteSphere Team");
            
            mailSender.send(message);
            System.out.println("📧 [SUCCESS] Real Welcome email sent to " + toEmail);
        } catch (org.springframework.mail.MailAuthenticationException e) {
            System.err.println("📧 [WARNING] Gmail SMTP Authentication failed. Please verify your 16-character Google App Password in application.properties.");
            printMockWelcomeEmail(toEmail, userName);
        } catch (Exception e) {
            System.err.println("📧 [WARNING] Failed to send real welcome email. Error: " + e.getMessage());
            printMockWelcomeEmail(toEmail, userName);
        }
    }

    @Async
    public void sendWorkspaceInvitationEmail(String toEmail, String workspaceName, String role, String senderName) {
        if (mailPassword == null || mailPassword.contains("PLACEHOLDER") || mailPassword.isEmpty()) {
            System.out.println("📧 [INFO] Real email credentials not configured in application.properties. Using console log fallback.");
            printMockInvitationEmail(toEmail, workspaceName, role, senderName);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(toEmail);
            message.setSubject("Invitation to join workspace: " + workspaceName);
            message.setText("Hi there,\n\n" +
                    senderName + " has invited you to join the workspace '" + workspaceName + "' with the role: " + role + ".\n" +
                    "Log in to NoteSphere to accept the invitation and start collaborating!\n\n" +
                    "Best regards,\n" +
                    "The NoteSphere Team");

            mailSender.send(message);
            System.out.println("📧 [SUCCESS] Real Invitation email sent to " + toEmail);
        } catch (org.springframework.mail.MailAuthenticationException e) {
            System.err.println("📧 [WARNING] Gmail SMTP Authentication failed. Please verify your 16-character Google App Password in application.properties.");
            printMockInvitationEmail(toEmail, workspaceName, role, senderName);
        } catch (Exception e) {
            System.err.println("📧 [WARNING] Failed to send real invitation email. Error: " + e.getMessage());
            printMockInvitationEmail(toEmail, workspaceName, role, senderName);
        }
    }

    @Async
    public void sendWorkspaceInvitationEmailExisting(String toEmail, String workspaceName, String role, String senderName, String inviteUrl) {
        if (mailPassword == null || mailPassword.contains("PLACEHOLDER") || mailPassword.isEmpty()) {
            System.out.println("📧 [INFO] Real email credentials not configured in application.properties. Using console log fallback.");
            printMockInvitationEmailExisting(toEmail, workspaceName, role, senderName, inviteUrl);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(toEmail);
            message.setSubject("Invitation to join workspace: " + workspaceName);
            message.setText("Hi there,\n\n" +
                    senderName + " has invited you to join the workspace '" + workspaceName + "' with the role: " + role + ".\n" +
                    "Since you already have an account, click the link below to log in and join the workspace:\n" +
                    inviteUrl + "\n\n" +
                    "Best regards,\n" +
                    "The NoteSphere Team");

            mailSender.send(message);
            System.out.println("📧 [SUCCESS] Real Invitation email sent to " + toEmail);
        } catch (Exception e) {
            System.err.println("📧 [WARNING] Failed to send real invitation email. Error: " + e.getMessage());
            printMockInvitationEmailExisting(toEmail, workspaceName, role, senderName, inviteUrl);
        }
    }

    @Async
    public void sendWorkspaceInvitationEmailNew(String toEmail, String workspaceName, String role, String senderName, String inviteUrl) {
        if (mailPassword == null || mailPassword.contains("PLACEHOLDER") || mailPassword.isEmpty()) {
            System.out.println("📧 [INFO] Real email credentials not configured in application.properties. Using console log fallback.");
            printMockInvitationEmailNew(toEmail, workspaceName, role, senderName, inviteUrl);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(toEmail);
            message.setSubject("Invitation to register and join workspace: " + workspaceName);
            message.setText("Hi there,\n\n" +
                    senderName + " has invited you to join the workspace '" + workspaceName + "' with the role: " + role + ".\n" +
                    "Since you don't have an account yet, click the link below to sign up and join the workspace:\n" +
                    inviteUrl + "\n\n" +
                    "Best regards,\n" +
                    "The NoteSphere Team");

            mailSender.send(message);
            System.out.println("📧 [SUCCESS] Real Registration Invitation email sent to " + toEmail);
        } catch (Exception e) {
            System.err.println("📧 [WARNING] Failed to send real invitation email. Error: " + e.getMessage());
            printMockInvitationEmailNew(toEmail, workspaceName, role, senderName, inviteUrl);
        }
    }

    @Async
    public void sendWorkspaceRemovalEmail(String toEmail, String workspaceName, String userName) {
        if (mailPassword == null || mailPassword.contains("PLACEHOLDER") || mailPassword.isEmpty()) {
            System.out.println("📧 [INFO] Real email credentials not configured in application.properties. Using console log fallback.");
            printMockRemovalEmail(toEmail, workspaceName, userName);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(toEmail);
            message.setSubject("NoteSphere: You have been removed from workspace " + workspaceName);
            message.setText("Hi " + userName + ",\n\n" +
                    "This email is to notify you that you have been removed from the workspace '" + workspaceName + "'.\n" +
                    "You will no longer have access to its notes, boards, or discussions.\n\n" +
                    "Best regards,\n" +
                    "The NoteSphere Team");

            mailSender.send(message);
            System.out.println("📧 [SUCCESS] Real Removal email sent to " + toEmail);
        } catch (Exception e) {
            System.err.println("📧 [WARNING] Failed to send real removal email. Error: " + e.getMessage());
            printMockRemovalEmail(toEmail, workspaceName, userName);
        }
    }

    @Async
    public void sendTaskAssignmentEmail(String toEmail, String userName, String taskTitle, String workspaceName) {
        if (mailPassword == null || mailPassword.contains("PLACEHOLDER") || mailPassword.isEmpty()) {
            System.out.println("📧 [INFO] Real email credentials not configured. Using console log fallback for task assignment.");
            printMockTaskAssignmentEmail(toEmail, userName, taskTitle, workspaceName);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(toEmail);
            message.setSubject("New Task Assigned: " + taskTitle + " 📋");
            message.setText("Hi " + userName + ",\n\n" +
                    "You have been assigned a new task on NoteSphere!\n\n" +
                    "Task Details:\n" +
                    "• Title: " + taskTitle + "\n" +
                    "• Workspace: " + workspaceName + "\n\n" +
                    "Best regards,\n" +
                    "The NoteSphere Team");
            
            mailSender.send(message);
            System.out.println("📧 [SUCCESS] Real Task Assignment email sent to " + toEmail);
        } catch (Exception e) {
            System.err.println("📧 [WARNING] Failed to send real task assignment email. Error: " + e.getMessage());
            printMockTaskAssignmentEmail(toEmail, userName, taskTitle, workspaceName);
        }
    }

    @Async
    public void sendPasswordResetEmail(String toEmail, String resetUrl) {
        if (mailPassword == null || mailPassword.contains("PLACEHOLDER") || mailPassword.isEmpty()) {
            System.out.println("📧 [INFO] Real email credentials not configured in application.properties. Using console log fallback.");
            printMockResetEmail(toEmail, resetUrl);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(toEmail);
            message.setSubject("Reset your NoteSphere Password");
            message.setText("Hi there,\n\n" +
                    "A request has been made to reset your password on NoteSphere.\n" +
                    "Please click the link below to set a new password. This link will expire in 15 minutes:\n" +
                    resetUrl + "\n\n" +
                    "If you did not request this, you can safely ignore this email.\n\n" +
                    "Best regards,\n" +
                    "The NoteSphere Team");

            mailSender.send(message);
            System.out.println("📧 [SUCCESS] Real Password Reset email sent to " + toEmail);
        } catch (Exception e) {
            System.err.println("📧 [WARNING] Failed to send real password reset email. Error: " + e.getMessage());
            printMockResetEmail(toEmail, resetUrl);
        }
    }

    private void printMockWelcomeEmail(String toEmail, String userName) {
        System.out.println("\n" +
                "========================================================================\n" +
                " 📧 [EMAIL DELIVERY SERVICE - FALLBACK MOCK] - WELCOME EMAIL\n" +
                "========================================================================\n" +
                " From:    " + fromEmail + "\n" +
                " To:      " + toEmail + "\n" +
                " Subject: Welcome to NoteSphere, " + userName + "! 🪐\n" +
                " Content:\n" +
                "   Hi " + userName + ",\n" +
                "   Welcome to NoteSphere — your real-time collaborative workspace.\n" +
                "   We are thrilled to have you join us! Create workspaces, invite\n" +
                "   your team, and build beautiful notes together.\n" +
                "========================================================================\n");
    }

    private void printMockInvitationEmail(String toEmail, String workspaceName, String role, String senderName) {
        System.out.println("\n" +
                "========================================================================\n" +
                " 📧 [EMAIL DELIVERY SERVICE - FALLBACK MOCK] - WORKSPACE INVITATION\n" +
                "========================================================================\n" +
                " From:    " + fromEmail + "\n" +
                " To:      " + toEmail + "\n" +
                " Subject: Invitation to join workspace: " + workspaceName + "\n" +
                " Content:\n" +
                "   Hi there,\n" +
                "   " + senderName + " has invited you to join the workspace '" + workspaceName + "'\n" +
                "   with the role: " + role + ".\n" +
                "   Log in to NoteSphere to accept the invitation and start collaborating!\n" +
                "========================================================================\n");
    }

    private void printMockInvitationEmailExisting(String toEmail, String workspaceName, String role, String senderName, String inviteUrl) {
        System.out.println("\n" +
                "========================================================================\n" +
                " 📧 [EMAIL DELIVERY SERVICE - FALLBACK MOCK] - WORKSPACE INVITATION (EXISTING USER)\n" +
                "========================================================================\n" +
                " From:    " + fromEmail + "\n" +
                " To:      " + toEmail + "\n" +
                " Subject: Invitation to join workspace: " + workspaceName + "\n" +
                " Content:\n" +
                "   Hi there,\n" +
                "   " + senderName + " has invited you to join the workspace '" + workspaceName + "'\n" +
                "   with the role: " + role + ".\n" +
                "   Link: " + inviteUrl + "\n" +
                "========================================================================\n");
    }

    private void printMockInvitationEmailNew(String toEmail, String workspaceName, String role, String senderName, String inviteUrl) {
        System.out.println("\n" +
                "========================================================================\n" +
                " 📧 [EMAIL DELIVERY SERVICE - FALLBACK MOCK] - WORKSPACE INVITATION (NEW USER)\n" +
                "========================================================================\n" +
                " From:    " + fromEmail + "\n" +
                " To:      " + toEmail + "\n" +
                " Subject: Invitation to register and join workspace: " + workspaceName + "\n" +
                " Content:\n" +
                "   Hi there,\n" +
                "   " + senderName + " has invited you to join the workspace '" + workspaceName + "'\n" +
                "   with the role: " + role + ".\n" +
                "   Link: " + inviteUrl + "\n" +
                "========================================================================\n");
    }

    private void printMockTaskAssignmentEmail(String toEmail, String userName, String taskTitle, String workspaceName) {
        System.out.println("\n" +
                "========================================================================\n" +
                " 📧 [EMAIL DELIVERY SERVICE - FALLBACK MOCK] - TASK ASSIGNMENT\n" +
                "========================================================================\n" +
                " From:    " + fromEmail + "\n" +
                " To:      " + toEmail + "\n" +
                " Subject: New Task Assigned: " + taskTitle + "\n" +
                " Content:\n" +
                "   Hi " + userName + ",\n" +
                "   This email is to notify you that you have been assigned the task '" + taskTitle + "'\n" +
                "   in the workspace '" + workspaceName + "'.\n" +
                "========================================================================\n");
    }

    private void printMockRemovalEmail(String toEmail, String workspaceName, String userName) {
        System.out.println("\n" +
                "========================================================================\n" +
                " 📧 [EMAIL DELIVERY SERVICE - FALLBACK MOCK] - WORKSPACE REMOVAL\n" +
                "========================================================================\n" +
                " From:    " + fromEmail + "\n" +
                " To:      " + toEmail + "\n" +
                " Subject: NoteSphere: You have been removed from workspace " + workspaceName + "\n" +
                " Content:\n" +
                "   Hi " + userName + ",\n" +
                "   This email is to notify you that you have been removed from the workspace '" + workspaceName + "'.\n" +
                "   You will no longer have access to its notes, boards, or discussions.\n" +
                "========================================================================\n");
    }

    private void printMockResetEmail(String toEmail, String resetUrl) {
        System.out.println("\n" +
                "========================================================================\n" +
                " 📧 [EMAIL DELIVERY SERVICE - FALLBACK MOCK] - PASSWORD RESET\n" +
                "========================================================================\n" +
                " From:    " + fromEmail + "\n" +
                " To:      " + toEmail + "\n" +
                " Subject: Reset your NoteSphere Password\n" +
                " Content:\n" +
                "   Hi there,\n" +
                "   Please click the link below to set a new password:\n" +
                "   Link: " + resetUrl + "\n" +
                "========================================================================\n");
    }
}
