import React, { useState, useEffect } from 'react';
import api, { getErrorMessage } from '../api';
import { useToast } from '../toastContext';
import { Button, Textarea, Skeleton, EmptyState } from '../ui';

const ManageTestCasesModal = ({ problemId, onClose }) => {
  const [testCases, setTestCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({ input: '', expectedOutput: '', isSample: false });
  const toast = useToast();

  useEffect(() => {
    const fetchTestCases = async () => {
      try {
        const res = await api.get(`/testcases/${problemId}`);
        setTestCases(res.data);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load test cases'));
      } finally {
        setLoading(false);
      }
    };
    fetchTestCases();
  }, [problemId, toast]);

  useEffect(() => {
    const onKeyDown = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const onChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData({ ...formData, [e.target.name]: value });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/testcases', { ...formData, problemId });
      setTestCases((prev) => [...prev, res.data]);
      setFormData({ input: '', expectedOutput: '', isSample: false });
      toast.success('Test case added.');
    } catch (err) {
      toast.error('Failed to add test case: ' + getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (testCaseId) => {
    if (!window.confirm('Delete this test case? This cannot be undone.')) return;
    try {
      await api.delete(`/testcases/${testCaseId}`);
      setTestCases((prev) => prev.filter((tc) => tc._id !== testCaseId));
      toast.success('Test case deleted.');
    } catch (err) {
      toast.error('Failed to delete test case: ' + getErrorMessage(err));
    }
  };

  const sampleCount = testCases.filter((tc) => tc.isSample).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Manage test cases"
        className="flex max-h-[90vh] w-full max-w-3xl animate-fade-in flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold">Test cases</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {loading ? 'Loading…' : `${testCases.length} total · ${sampleCount} sample · ${testCases.length - sampleCount} hidden`}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-xl leading-none text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            ×
          </button>
        </div>

        <form onSubmit={onSubmit} className="shrink-0 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Textarea
              label="Input"
              id="tc-input"
              name="input"
              value={formData.input}
              onChange={onChange}
              placeholder="Leave empty if the program reads no input"
              rows="3"
              className="font-mono"
              spellCheck={false}
            />
            <Textarea
              label="Expected output"
              id="tc-output"
              name="expectedOutput"
              value={formData.expectedOutput}
              onChange={onChange}
              rows="3"
              required
              className="font-mono"
              spellCheck={false}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="isSample" className="flex cursor-pointer items-center gap-2.5 text-sm">
              <input
                id="isSample"
                name="isSample"
                type="checkbox"
                checked={formData.isSample}
                onChange={onChange}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 dark:border-slate-600 dark:bg-slate-800"
              />
              <span>
                <span className="font-medium">Sample case</span>
                <span className="ml-1.5 text-slate-500 dark:text-slate-400">visible to users on the problem page</span>
              </span>
            </label>
            <Button type="submit" size="sm" loading={saving}>{saving ? 'Adding…' : 'Add test case'}</Button>
          </div>
        </form>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : testCases.length === 0 ? (
            <EmptyState title="No test cases yet" description="Add one above. Submissions are judged against every test case." />
          ) : (
            <ul className="space-y-2">
              {testCases.map((tc) => (
                <li key={tc._id} className="flex items-start gap-4 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        tc.isSample
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}>
                        {tc.isSample ? 'Sample' : 'Hidden'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Input</p>
                        <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-xs dark:bg-slate-800">{tc.input || '(empty)'}</pre>
                      </div>
                      <div>
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Expected output</p>
                        <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-xs dark:bg-slate-800">{tc.expectedOutput}</pre>
                      </div>
                    </div>
                  </div>
                  <Button variant="danger" size="sm" onClick={() => handleDelete(tc._id)}>Delete</Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageTestCasesModal;
