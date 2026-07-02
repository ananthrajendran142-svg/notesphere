import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await register(name, email, password, false);
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] p-6">
      <div className="w-full max-w-[400px] bg-white border border-notion-border rounded-lg shadow-sm p-8">
        <div className="text-center mb-8">
          <span className="text-4xl">🪐</span>
          <h1 className="text-2xl font-bold text-notion-text mt-3">Create an Account</h1>
          <p className="text-notion-secondary text-xs mt-1">Get started with NoteSphere workspace</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 text-xs rounded p-3 mb-4">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 text-green-600 text-xs rounded p-3 mb-4">
            Account created successfully! Redirecting to login...
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-medium text-notion-secondary uppercase tracking-wider mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-notion-border rounded text-sm text-notion-text focus:outline-none focus:border-notion-focus transition-colors"
              placeholder="John Doe"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-notion-secondary uppercase tracking-wider mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-notion-border rounded text-sm text-notion-text focus:outline-none focus:border-notion-focus transition-colors"
              placeholder="john@example.com"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-notion-secondary uppercase tracking-wider mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-notion-border rounded text-sm text-notion-text focus:outline-none focus:border-notion-focus transition-colors"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading || success}
            className="w-full py-2 bg-notion-text hover:bg-black text-white text-sm font-medium rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-notion-secondary border-t border-notion-border pt-4">
          Already have an account?{' '}
          <Link to="/login" className="text-notion-focus hover:underline font-medium">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
