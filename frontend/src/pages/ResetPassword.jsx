import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';

const ResetPassword = () => {
  const navigate = useNavigate();
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [token, setToken] = useState('');
  
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  // Cloudflare Turnstile Ref
  const turnstileContainerRef = useRef(null);

  // Parse token from query parameter on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get('token');
    if (tokenParam) {
      setToken(tokenParam);
    } else {
      setError('Invalid reset link: Missing recovery token');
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
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!token) {
      setError('Cannot submit: Missing recovery token');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      await authAPI.resetPassword(token, password);
      setInfo('Password reset successful! Redirecting to login page...');
      setTimeout(() => {
        navigate('/login');
      }, 2500);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to reset password');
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
            Create your new secure account password.
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Ensure your password contains letters, numbers, and symbols to maximize workspace resource protection.
          </p>
        </div>

        <div className="z-10 text-xs text-slate-500">
          &copy; {new Date().getFullYear()} NoteSphere Inc. All rights reserved.
        </div>
      </div>

      {/* Right Pane - Reset Password Card */}
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center p-8">
        <div className="w-full max-w-[420px] bg-white border border-slate-200 rounded-xl shadow-lg p-8 space-y-6 dark:bg-slate-900 dark:border-slate-800">
          
          <div className="text-center space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Reset your Password
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Please enter and confirm your new account password below.
            </p>
          </div>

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

          {/* Main Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative border border-slate-200 rounded-lg px-3 py-1.5 focus-within:border-blue-500 transition-colors dark:border-slate-700 dark:focus-within:border-blue-600">
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                New Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent text-xs text-slate-800 dark:text-white focus:outline-none placeholder-slate-300 dark:placeholder-slate-600 mt-0.5"
                placeholder="Enter new password"
              />
            </div>

            <div className="relative border border-slate-200 rounded-lg px-3 py-1.5 focus-within:border-blue-500 transition-colors dark:border-slate-700 dark:focus-within:border-blue-600">
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Confirm Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-transparent text-xs text-slate-800 dark:text-white focus:outline-none placeholder-slate-300 dark:placeholder-slate-600 mt-0.5"
                placeholder="Confirm new password"
              />
            </div>

            {/* Programmatic Turnstile */}
            <div className="flex justify-center py-2">
              <div ref={turnstileContainerRef} className="cf-turnstile"></div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="flex-1 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 text-xs font-semibold transition-all cursor-pointer dark:border-slate-700 dark:text-slate-350 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !token}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer dark:bg-blue-750 dark:hover:bg-blue-700"
              >
                {loading ? 'Saving...' : 'Save Password'}
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
