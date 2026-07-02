import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { aiAPI } from '../services/api';
import { Sparkles, Search, Send, Compass, MessageSquareCode, FileText } from 'lucide-react';

const AiWorkspaceAssistantPage = () => {
  const { workspaceId } = useParams();
  
  // Tab: 'assistant' | 'search'
  const [activeSubTab, setActiveSubTab] = useState('assistant');

  // AI Assistant chat state
  const [assistantQuery, setAssistantQuery] = useState('');
  const [chatLog, setChatLog] = useState([
    {
      role: 'assistant',
      content: "Hello! I am NoteSphere's Workspace Intelligence Agent. I analyze notes, comments, tasks, and deadlines inside this workspace. Ask me anything, e.g.:\n- What tasks are currently pending?\n- What decision details were discussed recently?\n- Who is working on database configurations?"
    }
  ]);
  const [assistantLoading, setAssistantLoading] = useState(false);

  // Semantic Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleAskAssistant = async (e) => {
    e.preventDefault();
    if (!assistantQuery.trim() || assistantLoading) return;

    const userMsg = assistantQuery;
    setAssistantQuery('');
    setChatLog(prev => [...prev, { role: 'user', content: userMsg }]);
    setAssistantLoading(true);

    try {
      const response = await aiAPI.askAssistant(workspaceId, userMsg);
      setChatLog(prev => [...prev, { role: 'assistant', content: response.data.response }]);
    } catch (err) {
      setChatLog(prev => [
        ...prev, 
        { role: 'assistant', content: 'Sorry, I encountered an error searching workspace context: ' + (err.response?.data?.error || err.message) }
      ]);
    } finally {
      setAssistantLoading(false);
    }
  };

  const handleSemanticSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim() || searchLoading) return;

    setSearchLoading(true);
    setSearched(true);
    try {
      const response = await aiAPI.semanticSearch(workspaceId, searchQuery);
      setSearchResults(response.data);
    } catch (err) {
      alert('Semantic search failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setSearchLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#FAF9F6] p-8 text-xs text-notion-text select-none">
      <div className="max-w-3xl mx-auto w-full flex-1 flex flex-col min-h-0 bg-white border border-notion-border rounded-lg shadow-sm">
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-notion-border p-1 bg-notion-sidebar rounded-t-lg">
          <button
            onClick={() => setActiveSubTab('assistant')}
            className={`flex-1 py-2 rounded text-center font-semibold transition-colors flex items-center justify-center ${activeSubTab === 'assistant' ? 'bg-white shadow-sm text-notion-text' : 'text-notion-secondary hover:text-notion-text'}`}
          >
            <MessageSquareCode size={14} className="mr-1.5 text-purple-600" />
            AI Workspace Assistant
          </button>
          <button
            onClick={() => setActiveSubTab('search')}
            className={`flex-1 py-2 rounded text-center font-semibold transition-colors flex items-center justify-center ${activeSubTab === 'search' ? 'bg-white shadow-sm text-notion-text' : 'text-notion-secondary hover:text-notion-text'}`}
          >
            <Search size={14} className="mr-1.5 text-blue-600" />
            Smart Semantic Search
          </button>
        </div>

        {/* Tab content area */}
        <div className="flex-1 overflow-hidden p-6 flex flex-col min-h-0">
          {/* Sub-tab: Assistant chat */}
          {activeSubTab === 'assistant' && (
            <div className="flex-1 flex flex-col justify-between min-h-0">
              {/* Chat log */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-1 select-text">
                {chatLog.map((msg, idx) => {
                  const isAi = msg.role === 'assistant';
                  return (
                    <div 
                      key={idx} 
                      className={`flex ${isAi ? 'justify-start' : 'justify-end'}`}
                    >
                      <div className={`max-w-[85%] rounded-lg p-3 leading-relaxed whitespace-pre-wrap ${
                        isAi 
                          ? 'bg-[#F2F1EC] text-notion-text border border-notion-border' 
                          : 'bg-notion-text text-white font-medium'
                      }`}>
                        {isAi && (
                          <div className="flex items-center space-x-1.5 text-purple-700 text-[9px] font-bold uppercase tracking-wider mb-1 select-none">
                            <Sparkles size={10} />
                            <span>NoteSphere AI</span>
                          </div>
                        )}
                        {msg.content}
                      </div>
                    </div>
                  );
                })}
                {assistantLoading && (
                  <div className="flex justify-start">
                    <div className="bg-[#F2F1EC] border border-notion-border rounded-lg p-3 flex items-center space-x-2">
                      <div className="h-4 w-4 border-2 border-purple-600 border-t-transparent animate-spin rounded-full"></div>
                      <span className="text-[10px] text-notion-secondary font-medium">Llama-3 consulting workspace records...</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Chat Input form */}
              <form onSubmit={handleAskAssistant} className="border-t border-notion-border pt-4 flex gap-2">
                <input
                  type="text"
                  required
                  value={assistantQuery}
                  onChange={(e) => setAssistantQuery(e.target.value)}
                  placeholder="Ask about pending tasks, notes content, decisions..."
                  className="flex-1 px-3 py-2 border border-notion-border rounded text-xs text-notion-text focus:outline-none focus:border-notion-focus"
                />
                <button 
                  type="submit" 
                  disabled={assistantLoading}
                  className="px-4 py-2 bg-notion-text hover:bg-black text-white rounded font-medium transition-colors flex items-center space-x-1.5"
                >
                  <Send size={12} />
                  <span>Ask</span>
                </button>
              </form>
            </div>
          )}

          {/* Sub-tab: Semantic search */}
          {activeSubTab === 'search' && (
            <div className="flex-1 flex flex-col min-h-0 gap-6">
              {/* Search form */}
              <form onSubmit={handleSemanticSearch} className="flex gap-2">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    required
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search note concepts, e.g. 'how does authentication work' or 'sprint plan'"
                    className="w-full pl-9 pr-3 py-2 border border-notion-border rounded text-xs text-notion-text focus:outline-none focus:border-notion-focus"
                  />
                  <Search size={14} className="absolute left-3 top-2.5 text-notion-secondary" />
                </div>
                <button 
                  type="submit" 
                  disabled={searchLoading}
                  className="px-4 py-2 bg-notion-text hover:bg-black text-white rounded font-medium transition-colors flex items-center space-x-1.5"
                >
                  {searchLoading ? 'Searching...' : 'Search'}
                </button>
              </form>

              {/* Results */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {searchLoading ? (
                  <div className="text-center py-10 flex flex-col items-center justify-center gap-2">
                    <div className="h-5 w-5 border-2 border-blue-600 border-t-transparent animate-spin rounded-full"></div>
                    <span className="text-[10px] text-notion-secondary font-medium">Analyzing document meanings...</span>
                  </div>
                ) : (
                  <>
                    {searchResults.map(note => (
                      <Link 
                        key={note.id}
                        to={`/workspaces/${workspaceId}/notes/${note.id}`}
                        className="block border border-notion-border bg-white rounded-lg p-3 hover:bg-notion-hover/40 transition-colors"
                      >
                        <h4 className="font-bold text-notion-text text-xs flex items-center">
                          <FileText size={13} className="mr-1.5 text-notion-secondary" />
                          {note.title}
                        </h4>
                        <div 
                          className="text-[10px] text-notion-secondary truncate mt-1"
                          dangerouslySetInnerHTML={{ __html: note.content || 'Empty note content.' }}
                        />
                        <p className="text-[8px] text-notion-focus font-medium mt-1.5">Last updated {new Date(note.updatedAt).toLocaleString()}</p>
                      </Link>
                    ))}
                    {searched && searchResults.length === 0 && (
                      <p className="text-center italic text-notion-secondary py-10">No notes found matching that conceptual meaning.</p>
                    )}
                    {!searched && (
                      <div className="text-center text-notion-secondary py-12 flex flex-col items-center justify-center space-y-2">
                        <Compass size={32} className="text-gray-300" />
                        <p className="font-medium">Enter a concept query to search semantically across your notes.</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AiWorkspaceAssistantPage;
