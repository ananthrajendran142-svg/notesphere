import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useParams, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { workspaceAPI, noteAPI, notificationAPI } from '../services/api';
import { 
  Plus, Settings, LogOut, ChevronDown, BookOpen, MessageSquare, 
  UserCheck, Shield, Sparkles, BarChart2, Bell, Check, Wifi, WifiOff, Menu, Kanban
} from 'lucide-react';

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const { connected, notifications, setNotifications } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const { workspaceId, noteId } = useParams();

  const [workspaces, setWorkspaces] = useState([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);
  const [notes, setNotes] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  
  // Modals / Dropdowns
  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [newWorkspaceDesc, setNewWorkspaceDesc] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showWorkspaceDropdown, setShowWorkspaceDropdown] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // Mobile sidebar toggle state

  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || 
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  // Fetch Workspaces
  const fetchWorkspaces = async () => {
    try {
      const response = await workspaceAPI.list();
      setWorkspaces(response.data);
      if (response.data.length > 0 && !workspaceId) {
        // Redirect to first workspace if none is active
        navigate(`/workspaces/${response.data[0].id}`);
      }
    } catch (err) {
      console.error('Failed to load workspaces', err);
    }
  };

  // Fetch Notes for current workspace
  const fetchNotes = async (wId) => {
    try {
      const response = await noteAPI.list(wId);
      setNotes(response.data);
    } catch (err) {
      console.error('Failed to load notes', err);
    }
  };

  // Fetch Notification Center unreads
  const fetchNotifications = async () => {
    try {
      const response = await notificationAPI.list();
      setNotifications(response.data);
    } catch (err) {
      console.error('Failed to load notifications', err);
    }
  };

  useEffect(() => {
    if (user && user.isSuperAdmin) {
      if (location.pathname === '/' || location.pathname.startsWith('/workspaces')) {
        navigate('/admin');
      }
      return; // Return immediately to prevent loading workspaces or auto-redirects
    }
    fetchWorkspaces();
    fetchNotifications();
  }, [user, location.pathname]);

  useEffect(() => {
    if (workspaceId) {
      const wId = parseInt(workspaceId);
      const matched = workspaces.find(w => w.id === wId);
      if (matched) {
        setSelectedWorkspace(matched);
      } else if (workspaces.length > 0) {
        // If workspaceId in URL doesn't match loaded workspaces, try finding it or fallback
        const loadedMatched = workspaces.find(w => w.id === wId);
        if (loadedMatched) setSelectedWorkspace(loadedMatched);
      }
      fetchNotes(wId);
    } else {
      setSelectedWorkspace(null);
      setNotes([]);
    }
  }, [workspaceId, workspaces]);

  // Sync state notifications unread count
  useEffect(() => {
    const unread = notifications.filter(n => !n.isRead).length;
    setUnreadCount(unread);
  }, [notifications]);

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;

    try {
      const response = await workspaceAPI.create(newWorkspaceName, newWorkspaceDesc);
      const newWorkspace = response.data;
      setWorkspaces(prev => [...prev, newWorkspace]);
      setShowWorkspaceModal(false);
      setNewWorkspaceName('');
      setNewWorkspaceDesc('');
      navigate(`/workspaces/${newWorkspace.id}`);
    } catch (err) {
      alert('Failed to create workspace: ' + err);
    }
  };

  const handleCreateNote = async () => {
    if (!workspaceId) return;
    try {
      const response = await noteAPI.create(workspaceId, 'Untitled Note', '<p></p>');
      const newNote = response.data;
      setNotes(prev => [newNote, ...prev]);
      navigate(`/workspaces/${workspaceId}/notes/${newNote.id}`);
    } catch (err) {
      alert('Failed to create note: ' + err);
    }
  };

  const handleMarkNotificationRead = async (id) => {
    try {
      await notificationAPI.markRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      await notificationAPI.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error(err);
    }
  };

  const currentNote = notes.find(n => n.id === parseInt(noteId));

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white text-notion-text relative">
      {/* Mobile Sidebar backdrop */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)} 
          className="fixed inset-0 bg-black/20 z-30 md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-[240px] transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-200 ease-in-out bg-notion-sidebar border-r border-notion-border flex flex-col justify-between select-none md:relative md:translate-x-0 md:flex`}>
        <div className="flex flex-col overflow-y-auto flex-1">
          {/* Workspace switcher (for regular users) or Admin Console Header (for Super Admin) */}
          {user && user.isSuperAdmin ? (
            <div className="p-4 border-b border-notion-border">
              <div className="flex items-center space-x-2 text-red-700">
                <Shield size={18} />
                <span className="font-bold text-xs tracking-wider uppercase">Admin Console</span>
              </div>
              <p className="text-[10px] text-notion-secondary mt-1">NoteSphere Platform Control</p>
            </div>
          ) : (
            <div className="relative p-3 border-b border-notion-border">
              <button 
                onClick={() => setShowWorkspaceDropdown(!showWorkspaceDropdown)}
                className="w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-notion-hover text-left transition-colors"
              >
                <div className="flex items-center min-w-0">
                  <span className="text-lg mr-2">🪐</span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate leading-tight">
                      {selectedWorkspace ? selectedWorkspace.name : 'Select Workspace'}
                    </p>
                    <p className="text-[10px] text-notion-secondary min-w-0 leading-none">
                      {selectedWorkspace ? `${selectedWorkspace.memberCount} members` : 'Click to select'}
                    </p>
                  </div>
                </div>
                <ChevronDown size={14} className="text-notion-secondary ml-1" />
              </button>

              {showWorkspaceDropdown && (
                <div className="absolute left-3 right-3 top-14 bg-white border border-notion-border rounded shadow-md z-50 py-1 text-xs">
                  {workspaces.map(w => (
                    <button
                      key={w.id}
                      onClick={() => {
                        setShowWorkspaceDropdown(false);
                        setIsSidebarOpen(false);
                        navigate(`/workspaces/${w.id}`);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-notion-hover flex items-center justify-between"
                    >
                      <span className="font-medium truncate">{w.name}</span>
                      {selectedWorkspace && selectedWorkspace.id === w.id && <span className="text-[10px] bg-blue-100 text-blue-700 px-1 rounded">Active</span>}
                    </button>
                  ))}
                  {user && !user.isSuperAdmin && (
                    <div className="border-t border-notion-border mt-1">
                      <button
                        onClick={() => {
                          setShowWorkspaceDropdown(false);
                          setShowWorkspaceModal(true);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-notion-hover flex items-center text-notion-focus font-medium"
                      >
                        <Plus size={14} className="mr-1.5" />
                        New Workspace
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Navigation Links */}
          {user && user.isSuperAdmin ? (
            <div className="px-2 py-3 space-y-0.5 text-xs">
              <Link 
                to="/admin"
                onClick={() => setIsSidebarOpen(false)}
                className={`flex items-center px-3 py-1.5 rounded transition-colors ${location.pathname === '/admin' ? 'bg-red-50 text-red-700 font-semibold border-l-2 border-red-700' : 'hover:bg-notion-hover text-notion-secondary'}`}
              >
                <Shield size={14} className="mr-2" />
                Analytics Dashboard
              </Link>
            </div>
          ) : (
            <>
              {/* Sidebar Links (Workspace Options) */}
              {selectedWorkspace && (
                <div className="px-2 py-3 space-y-0.5 border-b border-notion-border text-xs">
                  <Link 
                    to={`/workspaces/${selectedWorkspace.id}`}
                    onClick={() => setIsSidebarOpen(false)}
                    className={`flex items-center px-3 py-1.5 rounded transition-colors ${location.pathname === `/workspaces/${selectedWorkspace.id}` ? 'bg-notion-hover font-medium' : 'hover:bg-notion-hover'}`}
                  >
                    <BookOpen size={14} className="mr-2 text-notion-secondary" />
                    Workspace Home
                  </Link>
                  {user && !user.isSuperAdmin && (
                    <Link 
                      to={`/workspaces/${selectedWorkspace.id}/assistant`}
                      onClick={() => setIsSidebarOpen(false)}
                      className={`flex items-center px-3 py-1.5 rounded transition-colors ${location.pathname === `/workspaces/${selectedWorkspace.id}/assistant` ? 'bg-notion-hover font-medium' : 'hover:bg-notion-hover'}`}
                    >
                      <Sparkles size={14} className="mr-2 text-notion-secondary text-purple-600" />
                      AI Assistant
                    </Link>
                  )}
                  {selectedWorkspace && (
                    <Link 
                      to={`/workspaces/${selectedWorkspace.id}/tasks`}
                      onClick={() => setIsSidebarOpen(false)}
                      className={`flex items-center px-3 py-1.5 rounded transition-colors ${location.pathname === `/workspaces/${selectedWorkspace.id}/tasks` ? 'bg-notion-hover font-medium' : 'hover:bg-notion-hover'}`}
                    >
                      <Kanban size={14} className="mr-2 text-notion-secondary text-blue-600" />
                      Kanban Tasks
                    </Link>
                  )}
                  {selectedWorkspace.userRole === 'ADMIN' && (
                    <Link 
                      to={`/workspaces/${selectedWorkspace.id}/analytics`}
                      onClick={() => setIsSidebarOpen(false)}
                      className={`flex items-center px-3 py-1.5 rounded transition-colors ${location.pathname === `/workspaces/${selectedWorkspace.id}/analytics` ? 'bg-notion-hover font-medium' : 'hover:bg-notion-hover'}`}
                    >
                      <BarChart2 size={14} className="mr-2 text-notion-secondary" />
                      Analytics Dashboard
                    </Link>
                  )}
                </div>
              )}

              {/* Notes Navigator */}
              {selectedWorkspace && (
                <div className="p-3 flex-1 flex flex-col min-h-0">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-notion-secondary uppercase tracking-wider px-2 mb-2">
                    <span>Notes</span>
                    {user && !user.isSuperAdmin && (
                      <button 
                        onClick={handleCreateNote}
                        className="p-0.5 hover:bg-notion-hover rounded transition-colors"
                        title="Create Note"
                      >
                        <Plus size={14} />
                      </button>
                    )}
                  </div>

                  <div className="space-y-0.5 overflow-y-auto flex-1 text-xs pr-1">
                    {notes.map(note => {
                      const isActive = noteId && parseInt(noteId) === note.id;
                      return (
                        <Link
                          key={note.id}
                          to={`/workspaces/${selectedWorkspace.id}/notes/${note.id}`}
                          onClick={() => setIsSidebarOpen(false)}
                          className={`block px-3 py-1.5 rounded truncate transition-colors ${isActive ? 'bg-notion-hover font-medium text-notion-text border-l-2 border-notion-text' : 'hover:bg-notion-hover text-notion-secondary'}`}
                        >
                          📝 {note.title || 'Untitled Note'}
                        </Link>
                      );
                    })}
                    {notes.length === 0 && (
                      <p className="text-[10px] text-notion-secondary italic px-2 py-4">No notes created yet. Click the + button above to start.</p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Sidebar panel (Super Admin & Profile) */}
        <div className="border-t border-notion-border p-3 space-y-2 text-xs bg-notion-sidebar z-10">
          {user && user.isSuperAdmin && (
            <Link 
              to="/admin"
              className={`w-full flex items-center px-2 py-1.5 rounded text-red-700 bg-red-50 hover:bg-red-100 font-medium transition-colors`}
            >
              <Shield size={14} className="mr-2" />
              Super Admin Panel
            </Link>
          )}

          <div className="flex items-center justify-between p-1.5 rounded hover:bg-notion-hover">
            <div className="min-w-0">
              <p className="font-semibold truncate text-[11px] leading-tight">{user ? user.name : 'Loading...'}</p>
              <p className="text-[9px] text-notion-secondary truncate leading-none">{user ? user.email : ''}</p>
            </div>
            <button 
              onClick={logout}
              className="p-1 text-notion-secondary hover:text-red-600 rounded transition-colors"
              title="Sign Out"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col min-w-0 bg-white">
        {/* Top Header */}
        <header className="h-[48px] border-b border-notion-border px-4 sm:px-6 flex items-center justify-between bg-white select-none gap-2">
          {/* Breadcrumb paths */}
          <div className="flex items-center space-x-2 text-xs text-notion-secondary min-w-0">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="p-1 text-notion-secondary hover:text-notion-text md:hidden mr-1 rounded hover:bg-notion-hover"
              title="Open menu"
            >
              <Menu size={16} />
            </button>
            {selectedWorkspace && (
              <>
                <Link to={`/workspaces/${selectedWorkspace.id}`} className="hover:text-notion-text transition-colors font-medium">
                  {selectedWorkspace.name}
                </Link>
                <span>/</span>
              </>
            )}
            {currentNote ? (
              <span className="text-notion-text font-medium truncate">📝 {currentNote.title || 'Untitled Note'}</span>
            ) : (
              <span className="text-notion-text truncate font-medium">Overview</span>
            )}
          </div>

          {/* Sync status & Notification Bell */}
          <div className="flex items-center space-x-4">
            {/* WebSocket status */}
            <div 
              className={`flex items-center space-x-1.5 px-2 py-1 rounded text-[10px] font-medium border ${connected ? 'text-green-700 bg-green-50 border-green-200' : 'text-amber-700 bg-amber-50 border-amber-200'}`}
              title={connected ? "WebSocket Connected - Editing in real time" : "Disconnected - Operating in standalone fallback"}
            >
              {connected ? (
                <>
                  <Wifi size={12} />
                  <span>Real-time</span>
                </>
              ) : (
                <>
                  <WifiOff size={12} />
                  <span>Standalone</span>
                </>
              )}
            </div>

            {/* Theme Toggle Button */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-1.5 text-notion-secondary hover:text-notion-text hover:bg-notion-hover rounded transition-colors cursor-pointer"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDarkMode ? (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>

            {/* Notification drop */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-1.5 text-notion-secondary hover:text-notion-text hover:bg-notion-hover rounded relative transition-colors"
              >
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 h-4 min-w-[16px] px-1 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border border-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-10 w-[300px] bg-white border border-notion-border rounded-lg shadow-lg z-50 text-xs flex flex-col max-h-[400px]">
                  <div className="p-3 border-b border-notion-border flex items-center justify-between font-semibold">
                    <span>Notifications</span>
                    {unreadCount > 0 && (
                      <button 
                        onClick={handleMarkAllNotificationsRead}
                        className="text-[10px] text-notion-focus hover:underline flex items-center"
                      >
                        <Check size={10} className="mr-0.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="overflow-y-auto flex-1 divide-y divide-notion-border">
                    {notifications.map(n => (
                      <div 
                        key={n.id} 
                        className={`p-3 transition-colors hover:bg-notion-hover flex justify-between gap-2 ${!n.isRead ? 'bg-blue-50/40 font-medium' : ''}`}
                      >
                        <div 
                          className="cursor-pointer"
                          onClick={() => {
                            setShowNotifications(false);
                            handleMarkNotificationRead(n.id);
                            if (n.workspaceId) navigate(`/workspaces/${n.workspaceId}`);
                          }}
                        >
                          <p className="text-notion-text leading-snug">{n.message}</p>
                          <p className="text-[9px] text-notion-secondary mt-1">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        {!n.isRead && (
                          <button 
                            onClick={() => handleMarkNotificationRead(n.id)}
                            className="text-notion-secondary hover:text-notion-focus p-0.5 self-start"
                            title="Mark as read"
                          >
                            <Check size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                    {notifications.length === 0 && (
                      <p className="p-4 text-center text-notion-secondary italic">Your inbox is clear.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Viewport */}
        <main className="flex-1 overflow-hidden">
          <Outlet />
        </main>
      </div>

      {/* Modal - Create Workspace */}
      {showWorkspaceModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-notion-border rounded-lg shadow-xl w-full max-w-[450px] p-6 text-xs text-notion-text">
            <h2 className="text-base font-bold text-notion-text mb-4">Create New Workspace</h2>
            <form onSubmit={handleCreateWorkspace} className="space-y-4">
              <div>
                <label className="block font-semibold text-notion-secondary uppercase tracking-wider mb-1 text-[10px]">Workspace Name</label>
                <input
                  type="text"
                  required
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  className="w-full px-3 py-2 border border-notion-border rounded text-sm text-notion-text focus:outline-none focus:border-notion-focus"
                  placeholder="e.g. Engineering Team"
                />
              </div>
              <div>
                <label className="block font-semibold text-notion-secondary uppercase tracking-wider mb-1 text-[10px]">Description</label>
                <textarea
                  value={newWorkspaceDesc}
                  onChange={(e) => setNewWorkspaceDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-notion-border rounded text-sm text-notion-text focus:outline-none focus:border-notion-focus h-20 resize-none"
                  placeholder="What is this workspace for?"
                />
              </div>
              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWorkspaceModal(false)}
                  className="px-4 py-2 border border-notion-border rounded hover:bg-notion-hover font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-notion-text text-white rounded hover:bg-black font-medium"
                >
                  Create Workspace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardLayout;
