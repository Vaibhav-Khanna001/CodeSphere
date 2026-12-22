import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api';
import { useToast } from '../toastContext';
import Layout from './Layout';
import { Card, DifficultyBadge, Skeleton, EmptyState, Button } from '../ui';

const FILTERS = ['All', 'Easy', 'Medium', 'Hard'];

const ProblemListPage = () => {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState('All');
  const toast = useToast();

  useEffect(() => {
    const fetchProblems = async () => {
      try {
        const res = await api.get('/problems');
        setProblems(res.data);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load problems'));
      } finally {
        setLoading(false);
      }
    };
    fetchProblems();
  }, [toast]);

  const counts = useMemo(() => {
    const base = { All: problems.length, Easy: 0, Medium: 0, Hard: 0 };
    problems.forEach((p) => { base[p.difficulty] = (base[p.difficulty] || 0) + 1; });
    return base;
  }, [problems]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return problems.filter((p) => {
      if (difficulty !== 'All' && p.difficulty !== difficulty) return false;
      if (!needle) return true;
      return p.name.toLowerCase().includes(needle) || p.statement.toLowerCase().includes(needle);
    });
  }, [problems, query, difficulty]);

  return (
    <Layout>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Problems</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {loading ? 'Loading…' : `${problems.length} problem${problems.length === 1 ? '' : 's'} available`}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search problems…"
            aria-label="Search problems"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
          />
        </div>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((level) => (
          <button
            key={level}
            type="button"
            onClick={() => setDifficulty(level)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              difficulty === level
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {level}
            <span className={`ml-1.5 text-xs ${difficulty === level ? 'text-indigo-200' : 'text-slate-500 dark:text-slate-500'}`}>
              {counts[level] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-5">
              <div className="flex items-center gap-3">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="mt-3 h-4 w-full max-w-2xl" />
            </Card>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <Card>
          {problems.length === 0 ? (
            <EmptyState
              title="No problems yet"
              description="Once an administrator adds problems they will appear here."
            />
          ) : (
            <EmptyState
              title="No matching problems"
              description="Try a different search term or difficulty filter."
              action={
                <Button variant="secondary" size="sm" onClick={() => { setQuery(''); setDifficulty('All'); }}>
                  Clear filters
                </Button>
              }
            />
          )}
        </Card>
      ) : (
        <div className="space-y-3">
          {visible.map((problem) => (
            <Link key={problem._id} to={`/problem/${problem._id}`} className="block animate-fade-in">
              <Card className="p-5 transition-colors hover:border-indigo-400 hover:bg-slate-50 dark:hover:border-indigo-500/60 dark:hover:bg-slate-800/60">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="truncate text-lg font-semibold">{problem.name}</h2>
                      <DifficultyBadge difficulty={problem.difficulty} />
                    </div>
                    {/* Only the opening line: the full statement collapses its
                        newlines here and reads as one run-on paragraph. */}
                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">
                      {problem.statement.split('\n')[0]}
                    </p>
                  </div>
                  <svg className="mt-1 h-5 w-5 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </Layout>
  );
};

export default ProblemListPage;
