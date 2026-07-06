import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { workspaceAPI, authAPI } from '../services/api';

const Login = () => {
  const { login, register, googleLogin } = useAuth();
  const navigate = useNavigate();
  
  // Tab control: 'signin' or 'signup'
  const [activeTab, setActiveTab] = useState('signin');
  
  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  // Helper to decode Google credential JWT token
  const decodeJwt = (token) => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(jsonPayload);
    } catch (e) {
      console.error("Failed to decode JWT", e);
      return null;
    }
  };

  // Cloudflare Turnstile Ref
  const turnstileContainerRef = useRef(null);

  // Initialize Google Sign-in when component mounts or activeTab changes
  useEffect(() => {
    const handleCredentialResponse = async (response) => {
      try {
        setLoading(true);
        setError('');
        const payload = decodeJwt(response.credential);
        if (payload && payload.email) {
          const isSignUp = activeTab === 'signup';
          await googleLogin(payload.email, payload.name || payload.email.split('@')[0], isSignUp);
          await handlePostAuth();
        } else {
          throw new Error("Could not retrieve email from Google response.");
        }
      } catch (err) {
        setError(err.response?.data?.error || err.message || 'Google authentication failed');
      } finally {
        setLoading(false);
      }
    };

    const initGoogle = () => {
      if (window.google) {
        window.google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID || '192459701768-s5pks3l5o93ait2ockrrmekam6ki55kv.apps.googleusercontent.com',
          callback: handleCredentialResponse
        });
        
        const btnContainer = document.getElementById("google-signin-button");
        if (btnContainer) {
          window.google.accounts.id.renderButton(
            btnContainer,
            { theme: "outline", size: "large", width: 280 }
          );
        }
      }
    };

    initGoogle();
    
    const interval = setInterval(() => {
      if (window.google) {
        initGoogle();
        clearInterval(interval);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [activeTab]);

  // Read invite query params on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const signupInvite = params.get('signupInvite');
    const workspaceInvite = params.get('workspaceInvite');
    const inviteEmail = params.get('email');

    if (signupInvite) {
      setActiveTab('signup');
      if (inviteEmail) {
        setEmail(inviteEmail);
      }
    } else if (workspaceInvite) {
      setActiveTab('signin');
      if (inviteEmail) {
        setEmail(inviteEmail);
      }
    }
  }, []);

  // Programmatic Turnstile Rendering
  useEffect(() => {
    const renderTurnstile = () => {
      if (window.turnstile && turnstileContainerRef.current) {
        turnstileContainerRef.current.innerHTML = '';
        window.turnstile.render(turnstileContainerRef.current, {
          sitekey: '1x00000000000000000000AA',
          theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
          callback: function(token) {
            console.log('Turnstile Challenge Passed');
          },
        });
      }
    };

    if (window.turnstile) {
      renderTurnstile();
    } else {
      const checkInterval = setInterval(() => {
        if (window.turnstile) {
          renderTurnstile();
          clearInterval(checkInterval);
        }
      }, 500);
      return () => clearInterval(checkInterval);
    }
  }, [activeTab]);

  const handlePostAuth = async () => {
    const params = new URLSearchParams(window.location.search);
    const inviteWorkspaceId = params.get('workspaceInvite') || params.get('signupInvite');
    const inviteRole = params.get('role') || 'MEMBER';

    if (inviteWorkspaceId) {
      try {
        await workspaceAPI.join(inviteWorkspaceId, inviteRole);
        navigate(`/workspaces/${inviteWorkspaceId}`);
      } catch (err) {
        console.error('Failed to auto-join workspace after authentication', err);
        navigate('/');
      }
    } else {
      navigate('/');
    }
  };

  const handleNormalSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    try {
      if (activeTab === 'signin') {
        await login(email, password);
        await handlePostAuth();
      } else {
        await register(name, email, password, false);
        setInfo('Registration successful! Please sign in.');
        setActiveTab('signin');
        setName('');
        setPassword('');
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    try {
      await authAPI.forgotPassword(email);
      setInfo('Password reset link sent! Please check your email.');
      setEmail('');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to send recovery email');
    } finally {
      setLoading(false);
    }
  };

  // Triggered when an account is chosen in the Google popup list
  const handleSelectGoogleAccount = async (selectedEmail, selectedName) => {
    setError('');
    setInfo('');
    setLoading(true);

    const isSignUp = activeTab === 'signup';

    try {
      await googleLogin(selectedEmail, selectedName, isSignUp);
      await handlePostAuth();
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 font-sans text-slate-800 antialiased select-none dark:bg-slate-950 dark:text-slate-200">
      {/* Left Pane - Branding (Desktop Only) */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-900 text-white p-12 flex-col justify-between relative overflow-hidden dark:bg-slate-900 border-r dark:border-slate-800">
        <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px]"></div>
        
        <div className="z-10 flex items-center space-x-2">
          <span className="text-2xl">🪐</span>
          <span className="text-lg font-bold tracking-tight">NoteSphere</span>
        </div>

        <div className="z-10 space-y-6 max-w-md">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            The workspace for aligned, high-performance teams.
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Collaborate on rich notes, run AI assistant actions, and manage tasks in a single unified workspace.
          </p>

          <div className="space-y-3 pt-4 text-xs font-semibold text-slate-300">
            <div className="flex items-center space-x-3">
              <span className="text-emerald-400 text-base">✓</span>
              <span>Real-time collaborative note editing</span>
            </div>
            <div className="flex items-center space-x-3">
              <span className="text-emerald-400 text-base">✓</span>
              <span>Interactive project tracking boards</span>
            </div>
            <div className="flex items-center space-x-3">
              <span className="text-emerald-400 text-base">✓</span>
              <span>AI task extraction & checkbox scanning</span>
            </div>
          </div>
        </div>

        <div className="z-10 text-xs text-slate-500">
          &copy; {new Date().getFullYear()} NoteSphere Inc. All rights reserved.
        </div>
      </div>

      {/* Right Pane - Form Card */}
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center p-8">
        <div className="w-full max-w-[420px] bg-white border border-slate-200 rounded-xl shadow-lg p-8 space-y-6 dark:bg-slate-900 dark:border-slate-800">
          
          <div className="text-center space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {activeTab === 'signin' ? 'Sign in to NoteSphere' : activeTab === 'signup' ? 'Sign up to NoteSphere' : 'Reset your Password'}
            </h2>
          </div>

          {activeTab !== 'forgot' && (
            <>
              {/* Social Logins */}
              <div className="flex flex-col items-center gap-3 w-full">
                {/* Google Login Container */}
                <div className="w-full flex justify-center">
                  <div id="google-signin-button" style={{ width: '280px', height: '40px' }}></div>
                </div>

                {/* Microsoft Login */}
                <button
                  onClick={() => handleSelectGoogleAccount('microsoft@notesphere.com', 'Microsoft User')}
                  type="button"
                  className="flex items-center justify-center gap-2.5 w-full max-w-[280px] h-[40px] bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-slate-700 text-xs font-semibold shadow-sm hover:bg-slate-50 transition-all cursor-pointer dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-750"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 23 23">
                    <path fill="#f35325" d="M0 0h10v10H0z" />
                    <path fill="#81bc06" d="M11 0h10v10H11z" />
                    <path fill="#05a6f0" d="M0 11h10v10H0z" />
                    <path fill="#ffba08" d="M11 11h10v10H11z" />
                  </svg>
                  <span>Sign in with Microsoft</span>
                </button>
              </div>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-100 dark:border-slate-800"></div>
                <span className="flex-shrink mx-3 text-slate-400 text-[10px] font-medium leading-none">
                  Or continue with NoteSphere Account
                </span>
                <div className="flex-grow border-t border-slate-100 dark:border-slate-800"></div>
              </div>
            </>
          )}

          {/* Feedback blocks */}
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-lg p-3 dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-400">
              {error}
            </div>
          )}
          {info && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-lg p-3 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-400">
              {info}
            </div>
          )}

          {activeTab === 'forgot' ? (
            <div className="space-y-5">
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal">
                Enter your email address and we'll send you a link to reset your password.
              </p>
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div className="relative border border-slate-200 rounded-lg px-3 py-1.5 focus-within:border-blue-500 transition-colors dark:border-slate-700 dark:focus-within:border-blue-600">
                  <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent text-xs text-slate-800 dark:text-white focus:outline-none placeholder-slate-300 dark:placeholder-slate-600 mt-0.5"
                    placeholder="Enter your email address"
                  />
                </div>

                {/* Original Cloudflare Turnstile programmatically loaded */}
                <div className="flex justify-center py-2">
                  <div ref={turnstileContainerRef} className="cf-turnstile"></div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => { setActiveTab('signin'); setError(''); setInfo(''); }}
                    className="flex-1 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 text-xs font-semibold transition-all cursor-pointer dark:border-slate-700 dark:text-slate-350 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer dark:bg-blue-750 dark:hover:bg-blue-700"
                  >
                    {loading ? 'Sending...' : 'Send Link'}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <form onSubmit={handleNormalSubmit} className="space-y-4">
              {activeTab === 'signup' && (
                <div className="relative border border-slate-200 rounded-lg px-3 py-1.5 focus-within:border-blue-500 transition-colors dark:border-slate-700 dark:focus-within:border-blue-600">
                  <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-transparent text-xs text-slate-800 dark:text-white focus:outline-none placeholder-slate-300 dark:placeholder-slate-600 mt-0.5"
                    placeholder="Enter your name"
                  />
                </div>
              )}

              <div className="relative border border-slate-200 rounded-lg px-3 py-1.5 focus-within:border-blue-500 transition-colors dark:border-slate-700 dark:focus-within:border-blue-600">
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent text-xs text-slate-800 dark:text-white focus:outline-none placeholder-slate-300 dark:placeholder-slate-600 mt-0.5"
                  placeholder="Enter your email"
                />
              </div>

              <div className="relative border border-slate-200 rounded-lg px-3 py-1.5 focus-within:border-blue-500 transition-colors dark:border-slate-700 dark:focus-within:border-blue-600">
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent text-xs text-slate-800 dark:text-white focus:outline-none placeholder-slate-300 dark:placeholder-slate-600 mt-0.5"
                  placeholder="Enter your password"
                />
              </div>

              {activeTab === 'signin' && (
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => { setActiveTab('forgot'); setError(''); setInfo(''); }}
                    className="text-xs text-blue-500 hover:text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Forgot your password?
                  </button>
                </div>
              )}

              {/* Original Cloudflare Turnstile programmatically loaded */}
              <div className="flex justify-center py-2">
                <div ref={turnstileContainerRef} className="cf-turnstile"></div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setName('');
                    setEmail('');
                    setPassword('');
                    setError('');
                    setInfo('');
                  }}
                  className="flex-1 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 text-xs font-semibold transition-all cursor-pointer dark:border-slate-700 dark:text-slate-355 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer dark:bg-blue-750 dark:hover:bg-blue-700"
                >
                  {loading ? (activeTab === 'signin' ? 'Signing In...' : 'Signing Up...') : (activeTab === 'signin' ? 'Sign In' : 'Sign Up')}
                </button>
              </div>
            </form>
          )}

          {/* Tab Footer Toggle */}
          <div className="text-center pt-2 text-xs text-slate-500 dark:text-slate-400">
            {activeTab === 'forgot' ? (
              <button
                onClick={() => { setActiveTab('signin'); setError(''); setInfo(''); }}
                className="text-blue-500 font-semibold hover:underline cursor-pointer dark:text-blue-400"
              >
                Back to Sign In
              </button>
            ) : activeTab === 'signin' ? (
              <span>
                Need a NoteSphere account?{' '}
                <button
                  onClick={() => { setActiveTab('signup'); setError(''); setInfo(''); }}
                  className="text-blue-500 font-semibold hover:underline cursor-pointer dark:text-blue-400"
                >
                  Sign Up
                </button>
              </span>
            ) : (
              <span>
                Already have a NoteSphere account?{' '}
                <button
                  onClick={() => { setActiveTab('signin'); setError(''); setInfo(''); }}
                  className="text-blue-500 font-semibold hover:underline cursor-pointer dark:text-blue-400"
                >
                  Sign In
                </button>
              </span>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default Login;
