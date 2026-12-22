import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ThemeToggle, Button } from '../ui';
import { useUser } from '../user';

const NavLink = ({ to, children }) => {
  const { pathname } = useLocation();
  const active = pathname === to || pathname.startsWith(`${to}/`);
  return (
    <Link
      to={to}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
        active
          ? 'bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200'
      }`}
    >
      {children}
    </Link>
  );
};

/** Header and page container shared by every signed-in screen. */
const Layout = ({ children, wide = false }) => {
  const { isAdmin, signOut } = useUser();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-slate-50/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4">
          <Link to="/" className="mr-2 flex items-center gap-2 font-bold tracking-tight">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-sm text-white">{'<>'}</span>
            <span className="hidden sm:inline">CodeSphere</span>
          </Link>

          <nav className="flex items-center gap-1">
            <NavLink to="/problems">Problems</NavLink>
            {isAdmin && <NavLink to="/admin">Admin</NavLink>}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={signOut}>Sign out</Button>
          </div>
        </div>
      </header>

      <main className={`mx-auto w-full px-4 py-8 ${wide ? 'max-w-[1600px]' : 'max-w-7xl'}`}>
        {children}
      </main>
    </div>
  );
};

export default Layout;
