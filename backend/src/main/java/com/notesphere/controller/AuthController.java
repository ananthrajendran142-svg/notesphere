package com.notesphere.controller;

import com.notesphere.dto.AuthDtos.AuthResponse;
import com.notesphere.dto.AuthDtos.LoginRequest;
import com.notesphere.dto.AuthDtos.RegisterRequest;
import com.notesphere.model.User;
import com.notesphere.service.AuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<User> register(@RequestBody RegisterRequest request) {
        User user = authService.register(request);
        return ResponseEntity.ok(user);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest request, jakarta.servlet.http.HttpServletResponse httpResponse) {
        AuthResponse response = authService.login(request);
        setCookie(httpResponse, response.getToken());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/google")
    public ResponseEntity<AuthResponse> googleLogin(@RequestBody java.util.Map<String, Object> request, jakarta.servlet.http.HttpServletResponse httpResponse) {
        String email = (String) request.get("email");
        String name = (String) request.get("name");
        boolean isSignUp = Boolean.TRUE.equals(request.get("isSignUp"));
        AuthResponse response = authService.googleLogin(email, name, isSignUp);
        setCookie(httpResponse, response.getToken());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(jakarta.servlet.http.HttpServletResponse httpResponse) {
        org.springframework.http.ResponseCookie cookie = org.springframework.http.ResponseCookie.from("token", "")
                .httpOnly(true)
                .secure(false)
                .path("/")
                .maxAge(0)
                .sameSite("Lax")
                .build();
        httpResponse.addHeader(org.springframework.http.HttpHeaders.SET_COOKIE, cookie.toString());
        return ResponseEntity.ok().build();
    }

    @GetMapping("/me")
    public ResponseEntity<AuthResponse> getMe(@org.springframework.security.core.annotation.AuthenticationPrincipal com.notesphere.config.UserDetailsImpl userDetails) {
        if (userDetails == null) {
            return ResponseEntity.status(401).build();
        }
        User user = userDetails.getUser();
        AuthResponse response = new AuthResponse(null, user.getId(), user.getName(), user.getEmail(), user.isSuperAdmin());
        return ResponseEntity.ok(response);
    }

    private void setCookie(jakarta.servlet.http.HttpServletResponse httpResponse, String token) {
        org.springframework.http.ResponseCookie cookie = org.springframework.http.ResponseCookie.from("token", token)
                .httpOnly(true)
                .secure(false) // local dev on http
                .path("/")
                .maxAge(24 * 60 * 60) // 1 day
                .sameSite("Lax")
                .build();
        httpResponse.addHeader(org.springframework.http.HttpHeaders.SET_COOKIE, cookie.toString());
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Void> forgotPassword(@RequestParam String email) {
        authService.forgotPassword(email);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Void> resetPassword(@RequestBody java.util.Map<String, String> request) {
        String token = request.get("token");
        String newPassword = request.get("newPassword");
        authService.resetPassword(token, newPassword);
        return ResponseEntity.ok().build();
    }
}
