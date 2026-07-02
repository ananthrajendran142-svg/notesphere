package com.notesphere.config;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RateLimitingFilter implements Filter {

    // Simple Token Bucket state
    private static class TokenBucket {
        private final double capacity = 100.0; // max burst size (allows page loads & page switches)
        private final double refillRate = 5.0; // tokens refilled per second (300 requests per minute)
        private double tokens = 100.0; // initial tokens
        private long lastRefillTime = System.currentTimeMillis();

        public synchronized boolean tryConsume() {
            refill();
            if (tokens >= 1.0) {
                tokens -= 1.0;
                return true;
            }
            return false;
        }

        private void refill() {
            long now = System.currentTimeMillis();
            double secondsElapsed = (now - lastRefillTime) / 1000.0;
            if (secondsElapsed > 0) {
                tokens = Math.min(capacity, tokens + (secondsElapsed * refillRate));
                lastRefillTime = now;
            }
        }
    }

    private final ConcurrentHashMap<String, TokenBucket> buckets = new ConcurrentHashMap<>();

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        
        HttpServletRequest httpRequest = (HttpServletRequest) request;
        HttpServletResponse httpResponse = (HttpServletResponse) response;

        // Skip rate limiting for static resources if needed, but apply to all api paths
        String path = httpRequest.getRequestURI();
        if (path.startsWith("/api/")) {
            String ip = getClientIP(httpRequest);
            TokenBucket bucket = buckets.computeIfAbsent(ip, k -> new TokenBucket());

            if (!bucket.tryConsume()) {
                httpResponse.setStatus(429);
                httpResponse.setContentType("application/json");
                httpResponse.getWriter().write("{\"error\": \"Too many requests. Please slow down and try again later.\"}");
                return;
            }
        }

        chain.doFilter(request, response);
    }

    private String getClientIP(HttpServletRequest request) {
        String xfHeader = request.getHeader("X-Forwarded-For");
        if (xfHeader == null) {
            return request.getRemoteAddr();
        }
        return xfHeader.split(",")[0].trim();
    }

    @Override
    public void init(FilterConfig filterConfig) throws ServletException {}

    @Override
    public void destroy() {}
}
