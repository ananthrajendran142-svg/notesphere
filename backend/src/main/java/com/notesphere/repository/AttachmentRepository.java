package com.notesphere.repository;

import com.notesphere.model.Attachment;
import com.notesphere.model.Note;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AttachmentRepository extends JpaRepository<Attachment, Long> {
    List<Attachment> findByNote(Note note);
}
