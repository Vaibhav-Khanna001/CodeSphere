import React, { useState } from 'react';
import api, { getErrorMessage } from '../api';
import { useToast } from '../toastContext';
import { Button, Input, Card, ThemeToggle } from '../ui';

const SignInForm = ({ toggleMode }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const response = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', response.data.token);
      // Reload so App re-reads the token and the role in one pass.
      window.location.assign('/');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Login failed'));
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Sign in to continue solving.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Email" id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input label="Password" id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        Don&apos;t have an account?{' '}
        <button type="button" onClick={toggleMode} className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
          Sign up
        </button>
      </p>
    </>
  );
};

const SignUpForm = ({ toggleMode, onRegistered }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/auth/register', { name, email, password });
      // Switching mode rather than reloading keeps the confirmation on screen.
      onRegistered();
      toast.success('Account created. Please sign in.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Start solving in a few seconds.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Full name" id="name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input label="Email" id="signup-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input
          label="Password"
          id="signup-password"
          type="password"
          autoComplete="new-password"
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <p className="-mt-2 text-xs text-slate-500 dark:text-slate-400">At least 6 characters.</p>
        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {submitting ? 'Creating account…' : 'Sign up'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        Already have an account?{' '}
        <button type="button" onClick={toggleMode} className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
          Sign in
        </button>
      </p>
    </>
  );
};

const AuthPage = () => {
  const [authMode, setAuthMode] = useState('signIn');
  const toggleAuthMode = () => setAuthMode((mode) => (mode === 'signIn' ? 'signUp' : 'signIn'));

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2 font-bold tracking-tight">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-sm text-white">{'<>'}</span>
          CodeSphere
        </div>
        <ThemeToggle />
      </div>

      <div className="flex flex-1 items-center justify-center px-4 pb-16">
        <Card className="w-full max-w-md animate-fade-in p-8">
          {authMode === 'signIn'
            ? <SignInForm toggleMode={toggleAuthMode} />
            : <SignUpForm toggleMode={toggleAuthMode} onRegistered={() => setAuthMode('signIn')} />}
        </Card>
      </div>
    </div>
  );
};

export default AuthPage;
