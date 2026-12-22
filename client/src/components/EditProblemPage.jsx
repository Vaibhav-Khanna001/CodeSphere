import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api';
import { useToast } from '../toastContext';
import Layout from './Layout';
import { Button, Card, Input, Textarea, Select, Skeleton } from '../ui';

const SOLUTION_FIELDS = [
    ['cpp', 'C++ solution'],
    ['py', 'Python solution'],
    ['java', 'Java solution'],
];

const EditProblemPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [problem, setProblem] = useState({
        name: '',
        statement: '',
        difficulty: 'Easy',
        solutionCode: { cpp: '', py: '', java: '' },
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const toast = useToast();

    useEffect(() => {
        const fetchProblem = async () => {
            try {
                // Admin-only endpoint: the public one does not include reference solutions.
                const res = await api.get(`/problems/${id}/admin`);
                setProblem({
                    ...res.data,
                    // Ensure every solutionCode field is a string, even if missing from the DB.
                    solutionCode: { cpp: '', py: '', java: '', ...(res.data.solutionCode || {}) },
                });
            } catch (err) {
                toast.error(getErrorMessage(err, 'Failed to load problem for editing'));
            } finally {
                setLoading(false);
            }
        };
        fetchProblem();
    }, [id, toast]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setProblem((prev) => ({ ...prev, [name]: value }));
    };

    const handleSolutionCodeChange = (e) => {
        const { name, value } = e.target; // name is "cpp", "py" or "java"
        setProblem((prev) => ({ ...prev, solutionCode: { ...prev.solutionCode, [name]: value } }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const { name, statement, difficulty, solutionCode } = problem;
            await api.put(`/problems/${id}`, { name, statement, difficulty, solutionCode });
            toast.success('Problem updated.');
            navigate('/admin');
        } catch (err) {
            toast.error('Error updating problem: ' + getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Layout>
            <Link
                to="/admin"
                className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
                Back to admin
            </Link>

            {loading ? (
                <Card className="space-y-4 p-8">
                    <Skeleton className="h-8 w-1/2" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-32 w-full" />
                    <Skeleton className="h-10 w-48" />
                </Card>
            ) : (
                <>
                    <h1 className="mb-6 text-2xl font-bold tracking-tight">Edit problem</h1>
                    <Card className="p-6 sm:p-8">
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <Input label="Name" id="name" name="name" value={problem.name} onChange={handleChange} required />
                            <Textarea label="Statement" id="statement" name="statement" value={problem.statement} onChange={handleChange} rows="10" required />
                            <Select label="Difficulty" id="difficulty" name="difficulty" value={problem.difficulty} onChange={handleChange} className="sm:max-w-xs">
                                <option value="Easy">Easy</option>
                                <option value="Medium">Medium</option>
                                <option value="Hard">Hard</option>
                            </Select>

                            <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
                                <h2 className="mb-1 text-sm font-semibold">Reference solutions</h2>
                                <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                                    Used to generate expected output for custom test cases. Never sent to users.
                                </p>
                                <div className="space-y-4">
                                    {SOLUTION_FIELDS.map(([key, label]) => (
                                        <Textarea
                                            key={key}
                                            label={label}
                                            id={key}
                                            name={key}
                                            value={problem.solutionCode[key]}
                                            onChange={handleSolutionCodeChange}
                                            rows="12"
                                            className="font-mono"
                                            spellCheck={false}
                                            placeholder={`Enter the ${label.replace(' solution', '')} solution here…`}
                                        />
                                    ))}
                                </div>
                            </div>

                            <div className="flex gap-2">
                                <Button type="submit" loading={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
                                <Button type="button" variant="secondary" onClick={() => navigate('/admin')}>Cancel</Button>
                            </div>
                        </form>
                    </Card>
                </>
            )}
        </Layout>
    );
};

export default EditProblemPage;
