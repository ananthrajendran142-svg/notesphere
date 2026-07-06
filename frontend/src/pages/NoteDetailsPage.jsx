import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { noteAPI, commentAPI, fileAPI, aiAPI } from '../services/api';
import { 
  ArrowLeft, MessageCircle, Upload, History, Sparkles, 
  CheckSquare, Download, Trash2, Bold, Italic, Strikethrough, 
  Heading1, Heading2, List, ListOrdered, Quote, Code, Send,
  FileText, User, Calendar, Mic
} from 'lucide-react';
import VoiceRecorderModal from '../components/VoiceRecorderModal';

const NoteDetailsPage = () => {
  const { workspaceId, noteId } = useParams();
  const { user } = useAuth();
  const { connected, subscribeToNote, sendTypingStatus } = useSocket();
  const navigate = useNavigate();

  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Right Sidebar Tab: 'comments' | 'attachments' | 'history' | 'ai' | null
  const [activeTab, setActiveTab] = useState('comments');
  const [isMicModalOpen, setIsMicModalOpen] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});

  // Comments State
  const [comments, setComments] = useState([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [replyToId, setReplyToId] = useState(null);

  // Attachments State
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);

  // Version History State
  const [history, setHistory] = useState([]);
  const [selectedVersion, setSelectedVersion] = useState(null);

  // AI State
  const [aiSummary, setAiSummary] = useState('');
  const [aiTasks, setAiTasks] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState('Save');

  // Autosave & Typing references
  const autosaveTimerRef = useRef(null);
  const typingTimerRef = useRef(null);
  const isTypingRef = useRef(false);

  // Fetch Note Info
  const fetchNoteDetails = async () => {
    setLoading(true);
    try {
      const response = await noteAPI.get(noteId);
      setNote(response.data);
      if (editor && editor.getHTML() !== response.data.content) {
        editor.commands.setContent(response.data.content || '', false);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load note details');
    } finally {
      setLoading(false);
    }
  };

  // Initialize TipTap Editor
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: 'Write something, type @ to mention, drop files...',
      }),
    ],
    content: '',
    onUpdate: ({ editor }) => {
      // 1. Typing status indicator
      if (!isTypingRef.current) {
        isTypingRef.current = true;
        sendTypingStatus(noteId, true);
      }

      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        isTypingRef.current = false;
        sendTypingStatus(noteId, false);
      }, 1500);

      // 2. Queue autosave
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = setTimeout(() => {
        triggerAutosave(editor.getHTML());
      }, 2500);
    },
  });

  const triggerAutosave = async (htmlContent) => {
    if (!note) return;
    try {
      await noteAPI.update(noteId, note.title, htmlContent);
    } catch (err) {
      console.error('Autosave failed', err);
    }
  };

  const handleManualSave = async () => {
    if (!note || !editor) return;
    setSaveStatus('Saving...');
    try {
      await noteAPI.update(noteId, note.title, editor.getHTML());
      setSaveStatus('Saved!');
      setTimeout(() => setSaveStatus('Save'), 1500);
    } catch (err) {
      setSaveStatus('Error');
      setTimeout(() => setSaveStatus('Save'), 1500);
    }
  };
  const handleExportPdf = async () => {
  if (!note) return;

  try {
    const response = await noteAPI.exportPdf(noteId);

    const blob = new Blob([response.data], {
      type: "application/pdf",
    });

    const url = window.URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = `${note.title || "note"}.pdf`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    window.URL.revokeObjectURL(url);

  } catch (err) {
    alert("Failed to export PDF");
    console.error(err);
  }
};

  useEffect(() => {
    if (noteId) {
      fetchNoteDetails();
      fetchComments();
      fetchAttachments();
      fetchHistory();
      // Clear AI states
      setAiSummary('');
      setAiTasks([]);
    }
  }, [noteId]);

  // WebSocket Note Sync Subscription
  useEffect(() => {
    if (!noteId || !editor || !connected) return;

    const unsubscribe = subscribeToNote(
      noteId, 
      (updatedNote) => {
        // Sync note title and content if edited by others
        if (updatedNote.createdById !== user?.id) {
          setNote(prev => prev ? { ...prev, title: updatedNote.title, content: updatedNote.content } : updatedNote);
          if (editor.getHTML() !== updatedNote.content) {
            // Keep cursor position by passing emitUpdate=false
            editor.commands.setContent(updatedNote.content || '', false);
          }
        }
      },
      (typingPayload) => {
        const { userName, isTyping } = typingPayload;
        if (userName !== user?.name) {
          setTypingUsers(prev => {
            const next = { ...prev };
            if (isTyping) {
              next[userName] = true;
            } else {
              delete next[userName];
            }
            return next;
          });
        }
      }
    );

    return () => {
      unsubscribe && unsubscribe();
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, [noteId, editor, connected, user]);

  // Handle Title Change
  const handleTitleChange = async (newTitle) => {
    setNote(prev => ({ ...prev, title: newTitle }));
    try {
      await noteAPI.update(noteId, newTitle, editor.getHTML());
    } catch (err) {
      console.error(err);
    }
  };

  // Comments APIs
  const fetchComments = async () => {
    try {
      const response = await commentAPI.list(noteId);
      setComments(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    try {
      await commentAPI.create(noteId, newCommentText, replyToId);
      setNewCommentText('');
      setReplyToId(null);
      fetchComments();
    } catch (err) {
      alert('Failed to post comment');
    }
  };

  const handleDeleteComment = async (id) => {
    if (!window.confirm('Delete comment?')) return;
    try {
      await commentAPI.delete(id);
      fetchComments();
    } catch (err) {
      alert('Failed to delete comment');
    }
  };

  // File Upload APIs
  const fetchAttachments = async () => {
    try {
      const response = await fileAPI.list(noteId);
      setAttachments(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      await fileAPI.upload(noteId, file);
      fetchAttachments();
    } catch (err) {
      alert('Upload failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAttachment = async (id) => {
    if (!window.confirm('Delete attachment?')) return;
    try {
      await fileAPI.delete(id);
      setAttachments(prev => prev.filter(a => a.id !== id));
    } catch (err) {
      alert('Delete failed');
    }
  };

  // Version History APIs
  const fetchHistory = async () => {
    try {
      const response = await noteAPI.getHistory(noteId);
      setHistory(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRestoreVersion = async (versionId) => {
    if (!window.confirm('Are you sure you want to restore the note to this version? Current changes will be snapshotted.')) return;
    try {
      const response = await noteAPI.restore(noteId, versionId);
      setNote(response.data);
      editor.commands.setContent(response.data.content || '', false);
      setSelectedVersion(null);
      fetchHistory();
      alert('Note version restored!');
    } catch (err) {
      alert('Restore failed');
    }
  };

  // Groq AI APIs
  const handleAiSummarize = async () => {
    setAiLoading(true);
    setAiSummary('');
    try {
      const response = await aiAPI.summarize(noteId);
      setAiSummary(response.data.summary);
    } catch (err) {
      alert('AI Summarization failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setAiLoading(false);
    }
  };

  const handleAiTasks = async () => {
    setAiLoading(true);
    setAiTasks([]);
    try {
      const response = await aiAPI.extractTasks(noteId);
      setAiTasks(response.data.tasks);
    } catch (err) {
      alert('AI Task extraction failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setAiLoading(false);
    }
  };

  const handleDeleteNote = async () => {
    if (!window.confirm('Are you sure you want to delete this note?')) return;
    try {
      await noteAPI.delete(noteId);
      navigate(`/workspaces/${workspaceId}`);
      window.location.reload();
    } catch (err) {
      alert('Failed to delete note');
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-notion-secondary">Loading editor...</div>;
  }

  if (error) {
    return (
      <div className="p-8 text-center text-xs">
        <p className="text-red-500 mb-2">Error loading note: {error}</p>
        <button onClick={() => navigate(-1)} className="text-notion-focus hover:underline">Go Back</button>
      </div>
    );
  }

  // Generate typing indicator text
  const typingList = Object.keys(typingUsers);
  const typingText = typingList.length > 0 
    ? `${typingList.join(' and ')} ${typingList.length === 1 ? 'is' : 'are'} typing...`
    : '';

  const handleVoiceTranscribeSuccess = (formattedHtml) => {
    if (editor && formattedHtml) {
      editor.commands.insertContent(formattedHtml);
    }
  };

  return (
    <div className="h-full flex overflow-hidden text-xs">
      {/* Editor Space */}
      <div className="flex-1 flex flex-col min-w-0 bg-white h-full overflow-y-auto p-4 sm:p-8 relative">
        {/* Editor Utilities bar */}
        <div className="flex items-center justify-between border-b border-notion-border pb-3 mb-6 select-none gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center space-x-1.5">
            <button 
              onClick={() => navigate(`/workspaces/${workspaceId}`)}
              className="p-1 hover:bg-notion-hover rounded text-notion-secondary hover:text-notion-text transition-colors"
            >
              <ArrowLeft size={16} />
            </button>
            <span className="hidden sm:inline-block text-[10px] text-notion-secondary font-medium uppercase tracking-wider">Note Editor</span>
          </div>

          <div className="flex items-center space-x-1.5 flex-wrap sm:flex-nowrap gap-y-1">
            {/* Tab switchers */}
            <button 
              onClick={() => setActiveTab(activeTab === 'comments' ? null : 'comments')}
              className={`p-1.5 rounded transition-colors ${activeTab === 'comments' ? 'bg-notion-hover text-notion-text' : 'text-notion-secondary hover:text-notion-text'}`}
              title="Discussions"
            >
              <MessageCircle size={15} />
            </button>
            <button 
              onClick={() => setActiveTab(activeTab === 'attachments' ? null : 'attachments')}
              className={`p-1.5 rounded transition-colors ${activeTab === 'attachments' ? 'bg-notion-hover text-notion-text' : 'text-notion-secondary hover:text-notion-text'}`}
              title="Files & Attachments"
            >
              <Upload size={15} />
            </button>
            <button 
              onClick={() => setActiveTab(activeTab === 'history' ? null : 'history')}
              className={`p-1.5 rounded transition-colors ${activeTab === 'history' ? 'bg-notion-hover text-notion-text' : 'text-notion-secondary hover:text-notion-text'}`}
              title="History Snapshots"
            >
              <History size={15} />
            </button>
            {user && !user.isSuperAdmin && (
              <button 
                onClick={() => setActiveTab(activeTab === 'ai' ? null : 'ai')}
                className={`p-1.5 rounded transition-colors ${activeTab === 'ai' ? 'bg-notion-hover text-notion-text' : 'text-notion-secondary hover:text-notion-text'}`}
                title="Groq AI Features"
              >
                <Sparkles size={15} className="text-purple-600" />
              </button>
            )}
            {user && !user.isSuperAdmin && (
              <button 
                onClick={() => setIsMicModalOpen(true)}
                className="p-1.5 rounded transition-colors text-notion-secondary hover:text-rose-600 hover:bg-rose-50/50"
                title="Voice Dictation (AI Transcribe)"
              >
                <Mic size={15} />
              </button>
            )}
            <div className="h-4 w-px bg-notion-border mx-1"></div>
            
            <button
              onClick={handleManualSave}
              className={`flex items-center px-2 py-1 sm:px-2.5 bg-green-50 text-green-700 hover:bg-green-100 border border-green-200 rounded text-[10px] font-semibold transition-colors gap-1 ${
                saveStatus === "Saving..." ? "animate-pulse" : ""
              }`}
              title="Save Document"
            >
              <CheckSquare size={12} />
              <span className="hidden sm:inline">{saveStatus}</span>
            </button>

            <button
              onClick={handleExportPdf}
              className="flex items-center px-2 py-1 sm:px-2.5 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded text-[10px] font-semibold transition-colors gap-1"
              title="Export as PDF"
            >
              <Download size={12} />
              <span className="hidden sm:inline">Export PDF</span>
            </button>

            <button
              onClick={handleDeleteNote}
              className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
              title="Delete Note"
            >
              <Trash2 size={15} />
            </button>
            
          </div>
        </div>

        {/* Note title */}
        <div className="max-w-[720px] mx-auto w-full mb-2">
          <input
            type="text"
            value={note?.title || ''}
            onChange={(e) => handleTitleChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                editor?.commands.focus();
              }
            }}
            className="w-full text-3xl font-bold text-notion-text border-none outline-none focus:ring-0 placeholder:text-gray-200 bg-transparent"
            placeholder="Untitled Note"
          />
          {typingText && (
            <p className="text-[10px] text-notion-focus italic h-4 mt-1 transition-opacity animate-pulse">{typingText}</p>
          )}
        </div>

        {/* TipTap Rich Editor Toolbar */}
        {editor && (
          <div className="max-w-[720px] mx-auto w-full border border-notion-border rounded-md p-1.5 bg-notion-sidebar flex flex-wrap items-center gap-1 mb-6 select-none">
            <button
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`p-1.5 rounded hover:bg-notion-hover ${editor.isActive('bold') ? 'bg-notion-hover font-bold' : ''}`}
            >
              <Bold size={13} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`p-1.5 rounded hover:bg-notion-hover ${editor.isActive('italic') ? 'bg-notion-hover' : ''}`}
            >
              <Italic size={13} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleStrike().run()}
              className={`p-1.5 rounded hover:bg-notion-hover ${editor.isActive('strike') ? 'bg-notion-hover' : ''}`}
            >
              <Strikethrough size={13} />
            </button>
            <div className="w-px h-4 bg-notion-border mx-1"></div>
            <button
              onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              className={`p-1.5 rounded hover:bg-notion-hover ${editor.isActive('heading', { level: 1 }) ? 'bg-notion-hover font-bold' : ''}`}
            >
              <Heading1 size={13} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              className={`p-1.5 rounded hover:bg-notion-hover ${editor.isActive('heading', { level: 2 }) ? 'bg-notion-hover font-bold' : ''}`}
            >
              <Heading2 size={13} />
            </button>
            <div className="w-px h-4 bg-notion-border mx-1"></div>
            <button
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={`p-1.5 rounded hover:bg-notion-hover ${editor.isActive('bulletList') ? 'bg-notion-hover' : ''}`}
            >
              <List size={13} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={`p-1.5 rounded hover:bg-notion-hover ${editor.isActive('orderedList') ? 'bg-notion-hover' : ''}`}
            >
              <ListOrdered size={13} />
            </button>
            <div className="w-px h-4 bg-notion-border mx-1"></div>
            <button
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              className={`p-1.5 rounded hover:bg-notion-hover ${editor.isActive('blockquote') ? 'bg-notion-hover' : ''}`}
            >
              <Quote size={13} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              className={`p-1.5 rounded hover:bg-notion-hover ${editor.isActive('codeBlock') ? 'bg-notion-hover' : ''}`}
            >
              <Code size={13} />
            </button>
          </div>
        )}

        {/* TipTap Editor Content */}
        <div className="max-w-[720px] mx-auto w-full prose text-sm pb-20">
          <EditorContent editor={editor} />
        </div>
      </div>

      {/* Right Collapsible Panel */}
      {activeTab && (
        <div className="fixed inset-y-0 right-0 z-35 w-[300px] bg-notion-sidebar border-l border-notion-border flex flex-col h-full overflow-hidden select-none shadow-lg md:relative md:w-[320px] md:z-0 md:shadow-none">
          {/* Header */}
          <div className="p-3 border-b border-notion-border flex items-center justify-between font-semibold">
            <span className="capitalize">{activeTab} panel</span>
            <button onClick={() => setActiveTab(null)} className="text-notion-secondary hover:text-notion-text">✕</button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 min-h-0">
            {/* Tab: Comments */}
            {activeTab === 'comments' && (
              <div className="flex flex-col h-full justify-between min-h-0 gap-4">
                {/* List */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  {comments.map(c => (
                    <div key={c.id} className="border border-notion-border bg-white rounded-lg p-2.5 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-notion-text">{c.userName}</span>
                        <div className="flex items-center space-x-1.5">
                          <button 
                            onClick={() => { setReplyToId(c.id); setNewCommentText(`@${c.userName} `); }}
                            className="text-notion-secondary hover:text-notion-focus p-0.5"
                            title="Reply"
                          >
                            <Reply size={12} />
                          </button>
                          {(user?.isSuperAdmin || c.userId === user?.id) && (
                            <button 
                              onClick={() => handleDeleteComment(c.id)}
                              className="text-red-500 hover:text-red-700 p-0.5"
                              title="Delete"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-notion-text select-text whitespace-pre-wrap">{c.content}</p>
                      
                      {/* Replies */}
                      {c.replies && c.replies.map(reply => (
                        <div key={reply.id} className="ml-4 border-l border-notion-border pl-2.5 mt-2 pt-1 space-y-0.5 bg-gray-50/50 p-1.5 rounded">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[10px] text-notion-text">{reply.userName}</span>
                            {(user?.isSuperAdmin || reply.userId === user?.id) && (
                              <button 
                                onClick={() => handleDeleteComment(reply.id)}
                                className="text-red-500 hover:text-red-700 p-0.5"
                                title="Delete"
                              >
                                <Trash2 size={10} />
                              </button>
                            )}
                          </div>
                          <p className="text-[11px] text-notion-text select-text">{reply.content}</p>
                        </div>
                      ))}
                    </div>
                  ))}
                  {comments.length === 0 && (
                    <p className="text-center italic text-notion-secondary py-8">No discussions started yet.</p>
                  )}
                </div>

                {/* Form */}
                <form onSubmit={handlePostComment} className="border-t border-notion-border pt-3 space-y-2 bg-notion-sidebar">
                  {replyToId && (
                    <div className="flex items-center justify-between bg-blue-50 border border-blue-100 rounded px-2 py-1 text-[10px] text-blue-700">
                      <span>Replying to comment thread</span>
                      <button type="button" onClick={() => { setReplyToId(null); setNewCommentText(''); }} className="hover:underline">Cancel</button>
                    </div>
                  )}
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newCommentText}
                      onChange={(e) => setNewCommentText(e.target.value)}
                      placeholder="Comment... use @name to notify"
                      className="flex-1 px-2.5 py-1.5 border border-notion-border rounded focus:outline-none"
                    />
                    <button type="submit" className="p-1.5 bg-notion-text text-white rounded hover:bg-black">
                      <Send size={14} />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Tab: Attachments */}
            {activeTab === 'attachments' && (
              <div className="space-y-4">
                <div className="border border-dashed border-notion-border bg-white rounded-lg p-4 text-center cursor-pointer relative hover:bg-notion-hover transition-colors">
                  <input 
                    type="file" 
                    onChange={handleFileUpload} 
                    className="absolute inset-0 opacity-0 cursor-pointer" 
                    disabled={uploading}
                  />
                  <Upload size={18} className="mx-auto text-notion-secondary mb-1.5" />
                  <p className="font-semibold text-notion-text">{uploading ? 'Uploading...' : 'Choose or drag file'}</p>
                  <p className="text-[10px] text-notion-secondary mt-0.5">Images, PDFs, Docs up to 10MB</p>
                </div>

                <div className="space-y-2">
                  {attachments.map(a => {
                    const isImg = a.fileType?.startsWith('image/');
                    return (
                      <div key={a.id} className="border border-notion-border bg-white rounded-lg p-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0 flex items-center gap-2">
                          {isImg ? (
                            <img src={fileAPI.getDownloadUrl(a.id)} className="h-8 w-8 object-cover rounded border border-notion-border" alt="" />
                          ) : (
                            <div className="h-8 w-8 bg-notion-sidebar rounded flex items-center justify-center border border-notion-border text-notion-secondary">
                              <FileText size={16} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold truncate text-notion-text">{a.fileName}</p>
                            <p className="text-[9px] text-notion-secondary">{(a.fileSize / 1024).toFixed(1)} KB</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-1">
                          <a 
                            href={fileAPI.getDownloadUrl(a.id)} 
                            download 
                            className="p-1 text-notion-secondary hover:text-notion-text hover:bg-notion-hover rounded"
                            title="Download"
                          >
                            <Download size={13} />
                          </a>
                          <button 
                            onClick={() => handleDeleteAttachment(a.id)} 
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {attachments.length === 0 && (
                    <p className="text-center italic text-notion-secondary py-8">No attachments uploaded yet.</p>
                  )}
                </div>
              </div>
            )}

            {/* Tab: History */}
            {activeTab === 'history' && (
              <div className="space-y-4">
                <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
                  {history.map(h => (
                    <button
                      key={h.id}
                      onClick={() => setSelectedVersion(h)}
                      className={`w-full text-left p-2.5 border rounded-lg transition-colors flex flex-col space-y-0.5 ${selectedVersion?.id === h.id ? 'border-notion-text bg-white shadow-sm' : 'border-notion-border hover:bg-notion-hover bg-white/60'}`}
                    >
                      <span className="font-semibold text-notion-text">Modified by {h.createdByName}</span>
                      <span className="text-[10px] text-notion-secondary flex items-center">
                        <Calendar size={10} className="mr-1" />
                        {new Date(h.createdAt).toLocaleString()}
                      </span>
                    </button>
                  ))}
                </div>

                {selectedVersion && (
                  <div className="border border-notion-border rounded-lg bg-white p-3 space-y-3">
                    <div className="flex items-center justify-between border-b border-notion-border pb-2">
                      <span className="font-bold text-notion-text">Snapshot Preview</span>
                      <button 
                        onClick={() => handleRestoreVersion(selectedVersion.id)}
                        className="bg-notion-text hover:bg-black text-white px-2.5 py-1 rounded text-[10px] font-semibold"
                      >
                        Restore Snapshot
                      </button>
                    </div>
                    <div className="text-[11px] space-y-2 select-text overflow-y-auto max-h-[200px] border border-gray-50 p-2 rounded bg-gray-50/20 font-mono">
                      <h4 className="font-bold border-b border-gray-200 pb-1">{selectedVersion.titleSnapshot}</h4>
                      <div dangerouslySetInnerHTML={{ __html: selectedVersion.contentSnapshot }} className="prose prose-sm leading-relaxed" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab: Groq AI */}
            {activeTab === 'ai' && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={handleAiSummarize}
                    disabled={aiLoading}
                    className="py-2 px-3 border border-purple-200 text-purple-700 bg-purple-50/30 hover:bg-purple-50 rounded font-semibold transition-colors flex flex-col items-center justify-center gap-1.5"
                  >
                    <Sparkles size={16} />
                    Summarize Note
                  </button>
                  <button
                    onClick={handleAiTasks}
                    disabled={aiLoading}
                    className="py-2 px-3 border border-blue-200 text-blue-700 bg-blue-50/30 hover:bg-blue-50 rounded font-semibold transition-colors flex flex-col items-center justify-center gap-1.5"
                  >
                    <CheckSquare size={16} />
                    Extract Tasks
                  </button>
                </div>

                {aiLoading && (
                  <div className="text-center py-4 flex flex-col items-center justify-center gap-2">
                    <div className="h-5 w-5 border-2 border-purple-600 border-t-transparent animate-spin rounded-full"></div>
                    <span className="text-[10px] text-notion-secondary font-medium">Groq Llama-3 parsing note...</span>
                  </div>
                )}

                {/* Summarize Response */}
                {aiSummary && !aiLoading && (
                  <div className="border border-purple-200 bg-purple-50/10 rounded-lg p-3.5 space-y-2 select-text">
                    <h3 className="font-bold text-purple-700 flex items-center">
                      <Sparkles size={12} className="mr-1.5" />
                      AI Summary
                    </h3>
                    <p className="text-[11px] leading-relaxed text-notion-text whitespace-pre-wrap">{aiSummary}</p>
                  </div>
                )}

                {/* Task Extraction Response */}
                {aiTasks.length > 0 && !aiLoading && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-blue-700 flex items-center">
                      <CheckSquare size={12} className="mr-1.5" />
                      Extracted Action Items
                    </h3>
                    <div className="border border-notion-border rounded-lg overflow-hidden bg-white">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-notion-sidebar border-b border-notion-border text-[9px] font-bold text-notion-secondary uppercase tracking-wider">
                            <th className="px-2.5 py-1.5">Task</th>
                            <th className="px-2.5 py-1.5">Owner</th>
                            <th className="px-2.5 py-1.5">Deadline</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-notion-border text-[10px] text-notion-text">
                          {aiTasks.map((t, idx) => (
                            <tr key={idx}>
                              <td className="px-2.5 py-2 font-medium">{t.task}</td>
                              <td className="px-2.5 py-2">{t.assignedTo || 'Unassigned'}</td>
                              <td className="px-2.5 py-2">{t.deadline || 'None'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      <VoiceRecorderModal 
        isOpen={isMicModalOpen}
        onClose={() => setIsMicModalOpen(false)}
        onUploadSuccess={handleVoiceTranscribeSuccess}
        noteId={noteId}
      />
    </div>
  );
};

export default NoteDetailsPage;
