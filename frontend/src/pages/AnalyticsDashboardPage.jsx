import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { analyticsAPI, workspaceAPI } from '../services/api';
import { BarChart2, FileText, MessageSquare, Users, Eye, TrendingUp, History } from 'lucide-react';

const AnalyticsDashboardPage = () => {
  const { workspaceId } = useParams();
  const [analytics, setAnalytics] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await analyticsAPI.get(workspaceId);
        setAnalytics(response.data);
        const logsResp = await workspaceAPI.getAuditLogs(workspaceId);
        setLogs(logsResp.data);
      } catch (err) {
        setError('Failed to load workspace statistics.');
      } finally {
        setLoading(false);
      }
    };
    if (workspaceId) {
      fetchAnalytics();
    }
  }, [workspaceId]);

  if (loading) {
    return <div className="p-8 text-center text-xs text-notion-secondary">Computing analytics metrics...</div>;
  }

  if (error) {
    return <div className="p-8 text-center text-xs text-red-500">{error}</div>;
  }

  const maxActions = analytics?.contributions.length > 0 
    ? Math.max(...analytics.contributions.map(c => c.totalActions), 1) 
    : 1;

  const maxTrend = analytics?.activityTrends.length > 0
    ? Math.max(...analytics.activityTrends.map(t => t.actionCount), 1)
    : 1;

  return (
    <div className="h-full overflow-y-auto p-8 max-w-4xl mx-auto space-y-8 text-xs text-notion-text pb-20 select-none">
      
      {/* Page Title */}
      <div className="border-b border-notion-border pb-4 flex items-center space-x-2">
        <BarChart2 size={20} className="text-notion-secondary" />
        <h1 className="text-xl font-bold">Workspace Productivity & Analytics</h1>
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-notion-border rounded-lg p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-[10px] uppercase font-semibold tracking-wider text-notion-secondary">Total Notes</p>
            <p className="text-xl font-bold">{analytics?.totalNotes}</p>
          </div>
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
            <FileText size={16} />
          </div>
        </div>

        <div className="bg-white border border-notion-border rounded-lg p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-[10px] uppercase font-semibold tracking-wider text-notion-secondary">Comments</p>
            <p className="text-xl font-bold">{analytics?.totalComments}</p>
          </div>
          <div className="p-2.5 bg-green-50 text-green-600 rounded-lg">
            <MessageSquare size={16} />
          </div>
        </div>

        <div className="bg-white border border-notion-border rounded-lg p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-[10px] uppercase font-semibold tracking-wider text-notion-secondary">Total Members</p>
            <p className="text-xl font-bold">{analytics?.totalMembers}</p>
          </div>
          <div className="p-2.5 bg-purple-50 text-purple-600 rounded-lg">
            <Users size={16} />
          </div>
        </div>

        <div className="bg-white border border-notion-border rounded-lg p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-[10px] uppercase font-semibold tracking-wider text-notion-secondary">Active Contributors</p>
            <p className="text-xl font-bold">{analytics?.activeUsersCount}</p>
          </div>
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg">
            <Eye size={16} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Contributor Leaderboard */}
        <div className="bg-white border border-notion-border rounded-lg p-5 space-y-4 shadow-sm">
          <h2 className="text-sm font-semibold flex items-center">
            <TrendingUp size={16} className="mr-1.5 text-notion-focus" />
            Top Contributors
          </h2>
          <div className="space-y-4">
            {analytics?.contributions.map((c, idx) => {
              const pct = (c.totalActions / maxActions) * 100;
              return (
                <div key={c.userId} className="space-y-1.5">
                  <div className="flex items-center justify-between font-medium">
                    <span className="font-semibold">{idx + 1}. {c.userName}</span>
                    <span className="text-notion-secondary">{c.totalActions} actions ({c.notesCreated} notes, {c.commentsAdded} comments)</span>
                  </div>
                  {/* CSS bar */}
                  <div className="w-full bg-notion-hover h-2.5 rounded overflow-hidden">
                    <div 
                      className="bg-notion-text h-full rounded transition-all duration-500" 
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {analytics?.contributions.length === 0 && (
              <p className="text-center italic text-notion-secondary py-8">No contributor statistics available.</p>
            )}
          </div>
        </div>

        {/* 7-Day Activity Trends Graph */}
        <div className="bg-white border border-notion-border rounded-lg p-5 space-y-4 shadow-sm">
          <h2 className="text-sm font-semibold flex items-center">
            <TrendingUp size={16} className="mr-1.5 text-green-600" />
            Activity Trends (Last 7 Days)
          </h2>
          <div className="flex items-end justify-between h-[180px] pt-4 px-2 bg-notion-sidebar border border-notion-border rounded-lg">
            {analytics?.activityTrends.map(t => {
              const heightPct = (t.actionCount / maxTrend) * 100;
              const dateObj = new Date(t.date);
              const dayLabel = dateObj.toLocaleDateString([], { weekday: 'short' });
              return (
                <div key={t.date} className="flex flex-col items-center flex-1 space-y-2 h-full justify-end">
                  <span className="text-[9px] font-semibold text-notion-text">{t.actionCount}</span>
                  {/* CSS Vertical bar */}
                  <div className="w-6 bg-blue-100 border border-blue-200 hover:bg-blue-200 transition-colors rounded-t" style={{ height: `${Math.max(heightPct * 0.7, 5)}%` }}></div>
                  <span className="text-[9px] text-notion-secondary font-medium">{dayLabel}</span>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Workspace Audit Logs */}
      <div className="space-y-3 pt-4">
        <div className="flex items-center space-x-2 pb-2 border-b border-notion-border">
          <History size={16} className="text-notion-secondary" />
          <h2 className="text-sm font-bold text-notion-text">Workspace Audit Logs</h2>
        </div>

        <div className="border border-notion-border rounded-lg overflow-x-auto bg-white shadow-sm">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-notion-sidebar border-b border-notion-border text-notion-secondary text-[9px] font-bold uppercase tracking-wider">
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">User</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-notion-border">
              {logs.map(log => (
                <tr key={log.id} className="hover:bg-notion-sidebar/40 transition-colors">
                  <td className="px-4 py-2.5 text-notion-secondary whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-notion-text">
                    {log.userName}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[8px] font-bold border ${
                      log.action.startsWith("CREATE") 
                        ? 'bg-green-50 text-green-700 border-green-200' 
                        : log.action.startsWith("DELETE")
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200'
                    }`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-notion-secondary">
                    {log.details}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan="4" className="px-4 py-8 text-center text-notion-secondary italic">
                    No activity logs recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default AnalyticsDashboardPage;
