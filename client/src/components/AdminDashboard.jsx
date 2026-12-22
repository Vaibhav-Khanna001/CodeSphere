import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api';
import { useToast } from '../toastContext';
import Layout from './Layout';
import ManageTestCasesModal from './ManageTestCasesModal';
import { Button, Card, Input, Textarea, Select, DifficultyBadge, Skeleton, EmptyState } from '../ui';

const emptyProblem = () => ({
  name: '',
  statement: '',
  difficulty: 'Easy',
  solutionCode: { cpp: '', py: '', java: '' },
});

const SOLUTION_FIELDS = [
  ['cpp', 'C++ solution'],
  ['py', 'Python solution'],
  ['java', 'Java solution'],
];

const AdminDashboard = () => {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState(emptyProblem);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProblemId, setSelectedProblemId] = useState(null);
  const toast = useToast();

  useEffect(() => {
    const fetchProblems = async () => {
      try {
        const res = await api.get('/problems');
        setProblems(res.data);
      } catch (err) {
        // 401s are handled globally by the API client, which signs the user out.
        toast.error(getErrorMessage(err, 'Failed to load problems'));
      } finally {
        setLoading(false);
      }
    };
    fetchProblems();
  }, [toast]);

  const onChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSolutionCodeChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, solutionCode: { ...prev.solutionCode, [name]: value } }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/problems', formData);
      setProblems((prev) => [res.data, ...prev]);
      // Only clear the form once the problem is saved, so a failed request keeps the admin's input.
      setFormData(emptyProblem());
      setFormOpen(false);
      toast.success('Problem created.');
    } catch (err) {
      toast.error('Failed to create problem: ' + getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (problem) => {
    if (!window.confirm(`Delete "${problem.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/problems/${problem._id}`);
      setProblems((prev) => prev.filter((p) => p._id !== problem._id));
      toast.success('Problem deleted.');
    } catch (err) {
      toast.error('Failed to delete problem: ' + getErrorMessage(err));
    }
  };

  return (
    <Layout>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Admin</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {loading ? 'Loading…' : `${problems.length} problem${problems.length === 1 ? '' : 's'}`}
          </p>
        </div>
        <Button onClick={() => setFormOpen((open) => !open)} variant={formOpen ? 'secondary' : 'primary'}>
          {formOpen ? 'Cancel' : '+ New problem'}
        </Button>
      </div>

      {formOpen && (
        <Card className="mb-6 animate-fade-in p-6">
          <h2 className="mb-4 text-lg font-semibold">Create a problem</h2>
          <form onSubmit={onSubmit} className="space-y-4">
            <Input label="Name" id="name" name="name" value={formData.name} onChange={onChange} required />
            <Textarea label="Statement" id="statement" name="statement" value={formData.statement} onChange={onChange} rows="6" required />
            <Select label="Difficulty" id="difficulty" name="difficulty" value={formData.difficulty} onChange={onChange} className="sm:max-w-xs">
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </Select>

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <h3 className="mb-1 text-sm font-semibold">Reference solutions</h3>
              <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                Used to generate expected output for custom test cases. Never sent to users.
              </p>
              <div className="space-y-3">
                {SOLUTION_FIELDS.map(([key, label]) => (
                  <Textarea
                    key={key}
                    label={label}
                    id={`solution-${key}`}
                    name={key}
                    value={formData.solutionCode[key]}
                    onChange={handleSolutionCodeChange}
                    rows="6"
                    className="font-mono"
                    spellCheck={false}
                  />
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <Button type="submit" loading={saving}>{saving ? 'Creating…' : 'Create problem'}</Button>
              <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Card key={i} className="p-5">
              <Skeleton className="h-5 w-56" />
              <Skeleton className="mt-3 h-4 w-full max-w-xl" />
            </Card>
          ))}
        </div>
      ) : problems.length === 0 ? (
        <Card>
          <EmptyState
            title="No problems yet"
            description="Create your first problem to get started."
            action={<Button size="sm" onClick={() => setFormOpen(true)}>+ New problem</Button>}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {problems.map((problem) => (
            <Card key={problem._id} className="flex flex-col gap-4 p-5 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="truncate text-base font-semibold">{problem.name}</h3>
                  <DifficultyBadge difficulty={problem.difficulty} />
                </div>
                <p className="mt-1.5 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{problem.statement}</p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Link to={`/problems/${problem._id}/edit`}>
                  <Button variant="secondary" size="sm">Edit</Button>
                </Link>
                <Button variant="secondary" size="sm" onClick={() => { setSelectedProblemId(problem._id); setIsModalOpen(true); }}>
                  Test cases
                </Button>
                <Button variant="danger" size="sm" onClick={() => handleDelete(problem)}>Delete</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {isModalOpen && (
        <ManageTestCasesModal
          problemId={selectedProblemId}
          onClose={() => { setIsModalOpen(false); setSelectedProblemId(null); }}
        />
      )}
    </Layout>
  );
};

export default AdminDashboard;
