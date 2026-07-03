package com.notesphere.service;

import com.notesphere.dto.AuthDtos.AuthResponse;
import com.notesphere.dto.AuthDtos.LoginRequest;
import com.notesphere.dto.AuthDtos.RegisterRequest;
import com.notesphere.model.User;
import com.notesphere.repository.UserRepository;
import com.notesphere.config.JwtTokenUtil;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    /** Holds both the JWT (for cookie) and the response DTO (for JSON body) */
    public static class LoginResult {
        private final String token;
        private final AuthResponse response;
        public LoginResult(String token, AuthResponse response) {
            this.token = token;
            this.response = response;
        }
        public String getToken() { return token; }
        public AuthResponse getResponse() { return response; }
    }

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenUtil jwtTokenUtil;
    private final AuthenticationManager authenticationManager;
    private final EmailService emailService;
    private final AuditLogService auditLogService;
    private final NotificationService notificationService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       JwtTokenUtil jwtTokenUtil, AuthenticationManager authenticationManager,
                       EmailService emailService, AuditLogService auditLogService,
                       NotificationService notificationService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenUtil = jwtTokenUtil;
        this.authenticationManager = authenticationManager;
        this.emailService = emailService;
        this.auditLogService = auditLogService;
        this.notificationService = notificationService;
    }

    @Transactional
    public User register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email ID already exists");
        }

        User user = new User(
                request.getName(),
                request.getEmail(),
                passwordEncoder.encode(request.getPassword()),
                request.isSuperAdmin()
        );

        User savedUser = userRepository.save(user);
        emailService.sendWelcomeEmail(savedUser.getEmail(), savedUser.getName());
        notificationService.createNotification(
                savedUser,
                "Welcome to NoteSphere, " + savedUser.getName() + "! 🪐 Create workspaces, invite your team, and build beautiful notes together.",
                com.notesphere.model.NotificationType.ROLE_CHANGE,
                null
        );
        auditLogService.log("USER_REGISTER", "User '" + savedUser.getName() + "' registered", null, savedUser);
        return savedUser;
    }

    @Transactional(readOnly = true)
    public LoginResult login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password"));

        String token = jwtTokenUtil.generateToken(user.getEmail());
        AuthResponse response = new AuthResponse(user.getId(), user.getName(), user.getEmail(), user.isSuperAdmin());
        return new LoginResult(token, response);
    }

    @Transactional
    public LoginResult googleLogin(String email, String name, boolean isSignUp) {
        if (email == null || email.trim().isEmpty()) {
            throw new IllegalArgumentException("Email is required for Google login");
        }

        User user = userRepository.findByEmail(email).orElseGet(() -> {
            User newUser = new User(
                    name != null && !name.trim().isEmpty() ? name : "Google User",
                    email,
                    passwordEncoder.encode(java.util.UUID.randomUUID().toString()),
                    false
            );
            User saved = userRepository.save(newUser);
            emailService.sendWelcomeEmail(saved.getEmail(), saved.getName());
            notificationService.createNotification(
                    saved,
                    "Welcome to NoteSphere, " + saved.getName() + "! 🪐 Create workspaces, invite your team, and build beautiful notes together.",
                    com.notesphere.model.NotificationType.ROLE_CHANGE,
                    null
            );
            auditLogService.log("USER_REGISTER", "User '" + saved.getName() + "' registered via Google Sign-In", null, saved);
            return saved;
        });

        String token = jwtTokenUtil.generateToken(user.getEmail());
        AuthResponse response = new AuthResponse(user.getId(), user.getName(), user.getEmail(), user.isSuperAdmin());
        return new LoginResult(token, response);
    }

    @Transactional
    public void forgotPassword(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User with email " + email + " not found"));

        String token = java.util.UUID.randomUUID().toString();
        user.setResetToken(token);
        user.setResetTokenExpiry(java.time.LocalDateTime.now().plusMinutes(15));
        userRepository.save(user);

        String resetUrl = "http://localhost:5173/reset-password?token=" + token;
        emailService.sendPasswordResetEmail(user.getEmail(), resetUrl);
        auditLogService.log("FORGOT_PASSWORD", "Requested password reset", null, user);
    }

    @Transactional
    public void resetPassword(String token, String newPassword) {
        User user = userRepository.findByResetToken(token)
                .orElseThrow(() -> new IllegalArgumentException("Invalid password reset token"));

        if (user.getResetTokenExpiry().isBefore(java.time.LocalDateTime.now())) {
            throw new IllegalArgumentException("Password reset token has expired");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        userRepository.save(user);

        auditLogService.log("RESET_PASSWORD", "Password reset successful", null, user);
    }
}
