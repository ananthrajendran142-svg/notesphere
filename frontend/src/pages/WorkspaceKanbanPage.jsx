import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { taskAPI, workspaceAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Kanban, Plus, Sparkles, Trash2, UserPlus, 
  Calendar, CheckCircle2, Clock, PlayCircle, Loader2
} from 'lucide-react';

const WorkspaceKanbanPage = () => {
  const { workspaceId } = useParams();
  const { user } = useAuth();
  
  // State
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [myRole, setMyRole] = useState('VIEWER');
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [activeColumn, setActiveColumn] = useState('TODO');
  
  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newAssigneeId, setNewAssigneeId] = useState('');
  const [creating, setCreating] = useState(false);
  
  // Fetch Tasks & Members
  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [tasksRes, membersRes, roleRes] = await Promise.all([
        taskAPI.list(workspaceId),
        workspaceAPI.getMembers(workspaceId),
        workspaceAPI.getMyRole(workspaceId)
      ]);
      setTasks(tasksRes.data);
      setMembers(membersRes.data);
      setMyRole(roleRes.data.role);
    } catch (err) {
      console.error(err);
      setError('Failed to load Kanban tasks or workspace members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [workspaceId]);

  const isOwnerOrAdmin = myRole === 'OWNER' || myRole === 'ADMIN' || (user && user.isSuperAdmin);
  const isMember = isOwnerOrAdmin || myRole === 'MEMBER';

  const canMoveTask = (task) => {
    if (!isMember) return false;
    // Completed tasks are locked
    if (task.status === 'DONE') return false;
    // Once assigned, only the assignee can update status
    if (task.assignedUserId && task.assignedUserId !== user?.id) return false;
    return true;
  };

  const canDeleteTask = (task) => {
    // Once assigned, only the assignee can delete
    if (task.assignedUserId) {
      return task.assignedUserId === user?.id;
    }
    return isOwnerOrAdmin;
  };

  // Native HTML5 Drag and Drop
  const handleDragStart = (e, task) => {
    if (!canMoveTask(task)) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData('text/plain', task.id.toString());
  };

  const handleDragOver = (e) => {
    if (!isMember) return;
    e.preventDefault(); // Required to allow dropping
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    if (!isMember) return;
    const taskIdStr = e.dataTransfer.getData('text/plain');
    if (!taskIdStr) return;
    
    const taskId = parseInt(taskIdStr);
    const task = tasks.find(t => t.id === taskId);
    if (!task || !canMoveTask(task)) return;
    
    // Optimistic Update
    const originalTasks = [...tasks];
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: targetStatus } : t));
    
    try {
      await taskAPI.update(taskId, targetStatus);
    } catch (err) {
      console.error('Failed to update task status', err);
      setTasks(originalTasks); // rollback
    }
  };

  const handleMoveStatus = async (taskId, targetStatus) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || !canMoveTask(task)) return;
    
    // Click-to-move fallback (very useful on mobile/trackpads)
    const originalTasks = [...tasks];
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: targetStatus } : t));
    
    try {
      await taskAPI.update(taskId, targetStatus);
    } catch (err) {
      console.error('Failed to update task status', err);
      setTasks(originalTasks); // rollback
    }
  };

  const handleAssignMember = async (taskId, assignedUserId) => {
    const originalTasks = [...tasks];
    const member = members.find(m => m.userId === assignedUserId);
    const memberName = member ? member.userName : null;
    
    setTasks(prev => prev.map(t => t.id === taskId ? { 
      ...t, 
      assignedUserId: assignedUserId === -1 ? null : assignedUserId,
      assignedUserName: memberName
    } : t));

    try {
      await taskAPI.update(taskId, null, assignedUserId);
    } catch (err) {
      console.error('Failed to update task assignee', err);
      setTasks(originalTasks); // rollback
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    
    setCreating(true);
    try {
      const response = await taskAPI.create(
        workspaceId,
        newTitle.trim(),
        newDesc.trim(),
        'TODO',
        newAssigneeId ? parseInt(newAssigneeId) : null
      );
      setTasks(prev => [response.data, ...prev]);
      setShowAddModal(false);
      setNewTitle('');
      setNewDesc('');
      setNewAssigneeId('');
    } catch (err) {
      console.error(err);
      alert('Failed to create task card');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    
    setTasks(prev => prev.filter(t => t.id !== taskId));
    try {
      await taskAPI.delete(taskId);
    } catch (err) {
      console.error('Failed to delete task', err);
      fetchData(); // reload
    }
  };

  // AI Task Scanner
  const handleAiScan = async () => {
    setScanning(true);
    try {
      const response = await taskAPI.scan(workspaceId);
      setTasks(response.data);
    } catch (err) {
      console.error(err);
      alert('Failed to scan note tasks. Make sure notes have checklists e.g., - [ ] format.');
    } finally {
      setScanning(false);
    }
  };

  // Filter Tasks by column
  const getTasksByStatus = (status) => {
    return tasks.filter(t => t.status === status);
  };

  const getInitials = (name) => {
    if (!name) return 'UN';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const formatDate = (dateStr) => {
    try {
      if (!dateStr) {
        return new Date().toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
      }
      // If it is a Jackson integer array [year, month, day, hour, minute]
      if (Array.isArray(dateStr)) {
        const [year, month, day, hour, minute] = dateStr;
        const parsedDate = new Date(year, month - 1, day, hour || 0, minute || 0);
        if (!isNaN(parsedDate.getTime())) {
          return parsedDate.toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
        }
      }
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) {
        // Try fallback split parsing
        const parts = dateStr.toString().split(/[-T:. ]/);
        if (parts.length >= 3) {
          const year = parseInt(parts[0]);
          const month = parseInt(parts[1]);
          const day = parseInt(parts[2]);
          const hour = parts[3] ? parseInt(parts[3]) : 0;
          const minute = parts[4] ? parseInt(parts[4]) : 0;
          const parsedDate = new Date(year, month - 1, day, hour, minute);
          if (!isNaN(parsedDate.getTime())) {
            return parsedDate.toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
          }
        }
        return new Date().toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
      }
      return d.toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
    } catch (e) {
      return new Date().toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
    }
  };

  const renderTaskCard = (task) => {
    return (
      <div
        key={task.id}
        draggable={canMoveTask(task)}
        onDragStart={(e) => handleDragStart(e, task)}
        className={`p-4 bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md transition-all group relative space-y-3 ${
          canMoveTask(task) ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
        }`}
      >
        {/* Header / Delete button */}
        <div className="flex justify-between items-start">
          <h4 className="text-xs font-bold text-slate-800 leading-tight pr-6">{task.title}</h4>
          {canDeleteTask(task) && (
            <button
              onClick={() => handleDeleteTask(task.id)}
              className="absolute top-3 right-3 p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
              title="Delete task card"
            >
              <Trash2 size={12} />
            </button>
          )}
        </div>

        {/* Description */}
        {task.description && (
          <p className="text-[11px] text-slate-500 leading-normal line-clamp-2">
            {task.description}
          </p>
        )}

        {/* Meta details footer */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[10px] text-slate-400 font-medium">
          <div className="flex items-center gap-1">
            <Calendar size={11} />
            <span>{formatDate(task.createdAt)}</span>
          </div>
          
          {/* Assignee / Assignment Selector */}
          <div className="flex items-center gap-1.5 relative group/assignee">
            {task.assignedUserName ? (
              <div 
                className="w-5 h-5 rounded-full bg-slate-900 text-[9px] font-bold text-white flex items-center justify-center cursor-pointer"
                title={`Assigned to: ${task.assignedUserName}`}
              >
                {getInitials(task.assignedUserName)}
              </div>
            ) : (
              <div 
                className="w-5 h-5 rounded-full border border-dashed border-slate-300 text-slate-400 flex items-center justify-center hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
                title="Unassigned"
              >
                <UserPlus size={10} />
              </div>
            )}
            
            {/* Selector Dropdown on Hover */}
            {isOwnerOrAdmin && !task.assignedUserId && (
              <select
                value={task.assignedUserId || ''}
                onChange={(e) => handleAssignMember(task.id, e.target.value ? parseInt(e.target.value) : -1)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              >
                <option value="-1">-- Unassigned --</option>
                {members.map(m => (
                  <option key={m.userId} value={m.userId}>
                    {m.userName}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Mobile / Simple Move Buttons */}
        {canMoveTask(task) && (
          <div className="flex gap-1.5 pt-1 border-t border-slate-100 text-[9px]">
            {task.status !== 'TODO' && (
              <button
                onClick={() => handleMoveStatus(task.id, 'TODO')}
                className="px-1.5 py-0.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded font-semibold transition-colors"
              >
                ← To Do
              </button>
            )}
            {task.status !== 'IN_PROGRESS' && (
              <button
                onClick={() => handleMoveStatus(task.id, 'IN_PROGRESS')}
                className="px-1.5 py-0.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded font-semibold transition-colors"
              >
                In Progress
              </button>
            )}
            {task.status !== 'DONE' && (
              <button
                onClick={() => handleMoveStatus(task.id, 'DONE')}
                className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded font-semibold transition-colors"
              >
                Complete →
              </button>
            )}
          </div>
        )}

      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500">
        <Loader2 className="animate-spin mb-2" size={28} />
        <span className="text-xs">Loading project Kanban board...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-50 text-slate-800 font-sans p-6 overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-slate-900">
            <Kanban className="text-blue-600" size={20} />
            <h1 className="text-xl font-bold tracking-tight">Kanban Task Board</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Organize work items and assign tasks.
          </p>
        </div>

        {/* Action Buttons */}
        {isOwnerOrAdmin && (
          <div className="flex items-center gap-2">
            {/* Add Task Button */}
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-black text-white rounded-lg text-xs font-semibold shadow-sm transition-all active:scale-[0.98] cursor-pointer"
            >
              <Plus size={14} />
              <span>Create Task</span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-lg p-3 mb-4">
          {error}
        </div>
      )}

      {/* Mobile Tab Bar */}
      <div className="flex md:hidden border border-slate-200 rounded-lg p-0.5 bg-slate-200/60 mb-4 select-none">
        <button
          type="button"
          onClick={() => setActiveColumn('TODO')}
          className={`flex-1 py-1.5 text-center text-xs font-semibold rounded-md transition-all ${activeColumn === 'TODO' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-705'}`}
        >
          To Do ({getTasksByStatus('TODO').length})
        </button>
        <button
          type="button"
          onClick={() => setActiveColumn('IN_PROGRESS')}
          className={`flex-1 py-1.5 text-center text-xs font-semibold rounded-md transition-all ${activeColumn === 'IN_PROGRESS' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-705'}`}
        >
          In Progress ({getTasksByStatus('IN_PROGRESS').length})
        </button>
        <button
          type="button"
          onClick={() => setActiveColumn('DONE')}
          className={`flex-1 py-1.5 text-center text-xs font-semibold rounded-md transition-all ${activeColumn === 'DONE' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-705'}`}
        >
          Completed ({getTasksByStatus('DONE').length})
        </button>
      </div>

      {/* Kanban Board Columns Container */}
      <div className="flex-1 flex gap-4 min-h-0 overflow-x-auto pb-4 select-none">
        
        {/* Column 1: TODO */}
        <div 
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, 'TODO')}
          className={`flex-grow md:flex-1 min-w-0 md:min-w-[280px] max-w-[420px] md:max-w-[360px] mx-auto md:mx-0 w-full bg-slate-100/80 border border-slate-200 rounded-xl flex flex-col h-full ${activeColumn === 'TODO' ? 'flex' : 'hidden md:flex'}`}
        >
          <div className="p-3 flex items-center justify-between border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Clock className="text-slate-500" size={16} />
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">To Do</span>
            </div>
            <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {getTasksByStatus('TODO').length}
            </span>
          </div>

          <div className="p-3 space-y-3 overflow-y-auto flex-1">
            {getTasksByStatus('TODO').length === 0 ? (
              <p className="text-[11px] text-slate-400 text-center py-8 border border-dashed border-slate-200 rounded-lg bg-white/40">
                No items to do.
              </p>
            ) : (
              getTasksByStatus('TODO').map(task => renderTaskCard(task))
            )}
          </div>
        </div>

        {/* Column 2: IN PROGRESS */}
        <div 
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, 'IN_PROGRESS')}
          className={`flex-grow md:flex-1 min-w-0 md:min-w-[280px] max-w-[420px] md:max-w-[360px] mx-auto md:mx-0 w-full bg-slate-100/80 border border-slate-200 rounded-xl flex flex-col h-full ${activeColumn === 'IN_PROGRESS' ? 'flex' : 'hidden md:flex'}`}
        >
          <div className="p-3 flex items-center justify-between border-b border-slate-200">
            <div className="flex items-center gap-2">
              <PlayCircle className="text-blue-500" size={16} />
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">In Progress</span>
            </div>
            <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {getTasksByStatus('IN_PROGRESS').length}
            </span>
          </div>

          <div className="p-3 space-y-3 overflow-y-auto flex-1">
            {getTasksByStatus('IN_PROGRESS').length === 0 ? (
              <p className="text-[11px] text-slate-400 text-center py-8 border border-dashed border-slate-200 rounded-lg bg-white/40">
                Drag cards here to start.
              </p>
            ) : (
              getTasksByStatus('IN_PROGRESS').map(task => renderTaskCard(task))
            )}
          </div>
        </div>

        {/* Column 3: DONE */}
        <div 
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, 'DONE')}
          className={`flex-grow md:flex-1 min-w-0 md:min-w-[280px] max-w-[420px] md:max-w-[360px] mx-auto md:mx-0 w-full bg-slate-100/80 border border-slate-200 rounded-xl flex flex-col h-full ${activeColumn === 'DONE' ? 'flex' : 'hidden md:flex'}`}
        >
          <div className="p-3 flex items-center justify-between border-b border-slate-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="text-emerald-500" size={16} />
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Completed</span>
            </div>
            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {getTasksByStatus('DONE').length}
            </span>
          </div>

          <div className="p-3 space-y-3 overflow-y-auto flex-1">
            {getTasksByStatus('DONE').length === 0 ? (
              <p className="text-[11px] text-slate-400 text-center py-8 border border-dashed border-slate-200 rounded-lg bg-white/40">
                Completed tasks will show here.
              </p>
            ) : (
              getTasksByStatus('DONE').map(task => renderTaskCard(task))
            )}
          </div>
        </div>

      </div>



      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="w-full max-w-[420px] bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-800">Create Task Card</h2>
              <p className="text-[10px] text-slate-400 mt-0.5">Add a new task card manually to the Todo column.</p>
            </div>

            <form onSubmit={handleCreateTask} className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Task Title
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-slate-400"
                  placeholder="e.g., Design database schema"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-slate-400 h-20 resize-none"
                  placeholder="Brief description of the work item..."
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Assignee
                </label>
                <select
                  value={newAssigneeId}
                  onChange={(e) => setNewAssigneeId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 bg-white focus:outline-none focus:border-slate-400"
                >
                  <option value="">Unassigned</option>
                  {members.map(m => (
                    <option key={m.userId} value={m.userId}>
                      {m.userName} ({m.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !newTitle.trim()}
                  className="px-4 py-1.5 bg-slate-900 hover:bg-black text-white text-xs font-semibold rounded-lg shadow-sm transition-all disabled:opacity-50"
                >
                  {creating ? 'Saving...' : 'Add Card'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkspaceKanbanPage;
