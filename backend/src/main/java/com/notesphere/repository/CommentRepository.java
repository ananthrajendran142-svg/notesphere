package com.notesphere.repository;

import com.notesphere.model.Comment;
import com.notesphere.model.Note;
import com.notesphere.model.Workspace;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CommentRepository extends JpaRepository<Comment, Long> {
    List<Comment> findByNoteOrderByCreatedAtAsc(Note note);
    List<Comment> findByNoteAndParentIsNullOrderByCreatedAtAsc(Note note);

    @Query("SELECT COUNT(c) FROM Comment c WHERE c.note.workspace = :workspace")
    long countByWorkspace(@Param("workspace") Workspace workspace);
}
