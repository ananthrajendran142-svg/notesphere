package com.notesphere.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class MailTestController {

    @Autowired
    private JavaMailSender mailSender;

    @GetMapping("/api/test-email")
    public String sendTestMail() {
        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setTo("java99130@gmail.com"); // replace with your address if needed
        msg.setSubject("NoteSphere Test Email");
        msg.setText("If you see this, the mail configuration works!");
        mailSender.send(msg);
        return "Test email sent – check your inbox.";
    }
}
