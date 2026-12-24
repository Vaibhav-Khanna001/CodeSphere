import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import Editor from 'react-simple-code-editor';
import { highlight, languages } from 'prismjs/components/prism-core';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-java';
import api, { getErrorMessage } from '../api';
import { useToast } from '../toastContext';
import { Button, DifficultyBadge, Skeleton, ThemeToggle, Spinner } from '../ui';

const boilerplates = {
    cpp: `#include <iostream>\n#include <string>\n#include <vector>\n\nint main() {\n    // Your C++ code here\n    std::cout << "Hello World";\n    return 0;\n}`,
    py: `# Your Python code here\ndef solve():\n    # Read input if necessary\n    # For example: line = input()\n    print("Hello World")\n\nsolve()`,
    java: `class Main {\n    public static void main(String[] args) {\n        // Your Java code here\n        System.out.println("Hello World");\n    }\n}`
};

const prismLanguages = { cpp: languages.cpp, py: languages.python, java: languages.java };

const LANGUAGE_LABELS = { cpp: 'C++', py: 'Python', java: 'Java' };

// Same comparison rules as the server's judge: ignore CRLF and trailing whitespace.
const normalizeOutput = (text = '') =>
    String(text).replace(/\r\n/g, '\n').split('\n').map((line) => line.trimEnd()).join('\n').trim();

const Pane = ({ label, children, tone = 'neutral' }) => {
    const tones = {
        neutral: 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200',
        correct: 'bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200',
        wrong: 'bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200',
    };
    return (
        <div className="mt-2">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{label}</p>
            <pre className={`overflow-x-auto whitespace-pre-wrap rounded-lg px-3 py-2 font-mono text-xs ${tones[tone]}`}>{children}</pre>
        </div>
    );
};

const ProblemPage = () => {
    const { id } = useParams();
    const [problem, setProblem] = useState(null);
    const [loadFailed, setLoadFailed] = useState(false);
    const [displayedTestCases, setDisplayedTestCases] = useState([]);
    const [code, setCode] = useState(boilerplates.cpp);
    const [customInput, setCustomInput] = useState('');
    const [language, setLanguage] = useState('cpp');
    const [runResults, setRunResults] = useState({});
    const [isRunning, setIsRunning] = useState(false);
    const [isIncludingCustomCase, setIsIncludingCustomCase] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submissionResult, setSubmissionResult] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isGettingHint, setIsGettingHint] = useState(false);
    const [topPaneHeight, setTopPaneHeight] = useState(65);
    const [isResizing, setIsResizing] = useState(false);
    const resizableContainerRef = useRef(null);
    const toast = useToast();

    // Reset the editor to the language's template whenever the language changes.
    useEffect(() => {
        setCode(boilerplates[language]);
    }, [language]);

    // Wake the backend and the compiler while the user is still reading the
    // problem, so a host that spins idle services down has them running before
    // the first Run or Submit. Best effort: a failure here changes nothing.
    useEffect(() => {
        api.get('/warmup').catch(() => {});
    }, []);

    useEffect(() => {
        const fetchProblem = async () => {
            try {
                const res = await api.get(`/problems/${id}`);
                setProblem(res.data.problem);
                setDisplayedTestCases(res.data.testCases);
            } catch (err) {
                setLoadFailed(true);
                toast.error(getErrorMessage(err, 'Failed to load problem'));
            }
        };
        fetchProblem();
    }, [id, toast]);

    const handleIncludeCustomTestCase = async () => {
        if (!customInput.trim()) {
            toast.error('Custom input cannot be empty.');
            return;
        }
        setIsIncludingCustomCase(true);

        try {
            const response = await api.post('/run/solution', {
                problemId: id,
                input: customInput,
                language,
            });

            const newCustomCase = {
                _id: `custom-${Date.now()}`,
                input: customInput,
                expectedOutput: response.data.output,
                isCustom: true
            };
            setDisplayedTestCases((prev) => [...prev, newCustomCase]);
            setCustomInput('');
            toast.success('Custom case added.');
        } catch (err) {
            toast.error('Could not generate the expected output: ' + getErrorMessage(err));
        } finally {
            setIsIncludingCustomCase(false);
        }
    };

    const handleRunCode = async () => {
        setIsRunning(true);
        setRunResults({});
        const newResults = {};

        for (const tc of displayedTestCases) {
            try {
                const response = await api.post('/run', {
                    language,
                    code,
                    input: tc.input,
                });
                newResults[tc._id] = { success: true, output: response.data.output };
            } catch (error) {
                newResults[tc._id] = { success: false, output: getErrorMessage(error, 'Execution failed') };
            }
        }
        setRunResults(newResults);
        setIsRunning(false);
    };

    const handleSubmit = async () => {
        setIsSubmitting(true);
        setSubmissionResult(null);
        try {
            const response = await api.post('/submit', {
                language,
                code,
                problemId: id,
            });
            // Only judged code can be explained, not a request that never got there.
            setSubmissionResult({ ...response.data, canHint: response.data.verdict !== 'Successful' });
            setIsModalOpen(true);
        } catch (error) {
            setSubmissionResult({ verdict: 'Error', message: getErrorMessage(error) });
            setIsModalOpen(true);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleGetHint = async () => {
        const failed = submissionResult;
        setIsGettingHint(true);
        try {
            const { data } = await api.post('/hint', { language, code, problemId: id, result: failed.message });
            // Dropped if the user has already submitted again: it explains the old code.
            setSubmissionResult((current) => (current === failed ? { ...failed, hint: data } : current));
        } catch (error) {
            toast.error(getErrorMessage(error, 'Could not get a hint'));
        } finally {
            setIsGettingHint(false);
        }
    };

    // Both listeners are defined here so the same function identities are
    // removed on mouse-up; hoisting them to the component body leaked a new
    // listener on every drag, because each render created fresh identities.
    const handleMouseDown = () => {
        setIsResizing(true);
        const onMove = (e) => {
            const container = resizableContainerRef.current;
            if (!container) return;
            const { top } = container.getBoundingClientRect();
            const percent = ((e.clientY - top) / container.offsetHeight) * 100;
            setTopPaneHeight(Math.min(80, Math.max(20, percent)));
        };
        const onUp = () => {
            setIsResizing(false);
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
    };

    const sampleCount = displayedTestCases.filter((c) => !c.isCustom).length;
    const busy = isRunning || isSubmitting;

    return (
        <div className={`flex h-screen flex-col ${isResizing ? 'select-none' : ''}`}>
            <header className="flex h-14 shrink-0 items-center gap-3 border-b border-zinc-200 px-4 dark:border-zinc-800">
                <Link
                    to="/problems"
                    className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
                    <span className="hidden sm:inline">Problems</span>
                </Link>

                <div className="flex min-w-0 items-center gap-2.5">
                    <h1 className="truncate font-semibold">{problem ? problem.name : 'Loading…'}</h1>
                    {problem && <DifficultyBadge difficulty={problem.difficulty} />}
                </div>

                <div className="ml-auto flex items-center gap-2">
                    <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        aria-label="Language"
                        className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm font-medium dark:border-zinc-700 dark:bg-zinc-800"
                    >
                        {Object.entries(LANGUAGE_LABELS).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                        ))}
                    </select>
                    <Button variant="secondary" size="sm" onClick={handleRunCode} disabled={busy || !problem} loading={isRunning}>
                        {isRunning ? 'Running…' : 'Run'}
                    </Button>
                    <Button size="sm" onClick={handleSubmit} disabled={busy || !problem} loading={isSubmitting}>
                        {isSubmitting ? 'Judging…' : 'Submit'}
                    </Button>
                    <ThemeToggle />
                </div>
            </header>

            <div className="flex min-h-0 flex-1 flex-col md:flex-row">
                <section className="w-full overflow-y-auto border-b border-zinc-200 p-6 dark:border-zinc-800 md:w-2/5 md:border-b-0 md:border-r">
                    {!problem ? (
                        loadFailed ? (
                            <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                This problem could not be loaded.{' '}
                                <Link to="/problems" className="font-medium text-blue-600 hover:underline dark:text-blue-400">Back to problems</Link>
                            </p>
                        ) : (
                            <div className="space-y-3">
                                <Skeleton className="h-7 w-2/3" />
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-4/5" />
                                <Skeleton className="h-4 w-3/5" />
                            </div>
                        )
                    ) : (
                        <article className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                            {problem.statement}
                        </article>
                    )}
                </section>

                <section ref={resizableContainerRef} className="flex min-h-0 w-full flex-col md:w-3/5">
                    <div className="min-h-0 overflow-auto bg-zinc-900 dark:bg-zinc-900" style={{ height: `${topPaneHeight}%` }}>
                        <Editor
                            value={code}
                            onValueChange={setCode}
                            highlight={(source) => highlight(source, prismLanguages[language] || prismLanguages.cpp, language)}
                            padding={16}
                            textareaClassName="focus:outline-none"
                            className="min-h-full font-mono text-zinc-100 caret-white"
                            style={{ fontFamily: '"Fira Code", "Fira Mono", ui-monospace, monospace', fontSize: 13.5 }}
                        />
                    </div>

                    <div
                        onMouseDown={handleMouseDown}
                        role="separator"
                        aria-orientation="horizontal"
                        className="group h-1.5 shrink-0 cursor-row-resize bg-zinc-200 transition-colors hover:bg-blue-500 dark:bg-zinc-800"
                    />

                    <div className="min-h-0 flex-1 overflow-y-auto p-4" style={{ height: `${100 - topPaneHeight}%` }}>
                        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                            Test cases
                        </h2>

                        <div className="mb-5 space-y-3">
                            {displayedTestCases.length === 0 && (
                                <p className="text-sm text-zinc-500 dark:text-zinc-400">No sample test cases for this problem.</p>
                            )}
                            {displayedTestCases.map((tc, index) => {
                                const result = runResults[tc._id];
                                const isCorrect = result && result.success && normalizeOutput(result.output) === normalizeOutput(tc.expectedOutput);

                                return (
                                    <div
                                        key={tc._id}
                                        className={`rounded-xl border p-3.5 ${
                                            tc.isCustom
                                                ? 'border-blue-300 bg-blue-50/50 dark:border-blue-500/40 dark:bg-blue-500/5'
                                                : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <h3 className="text-sm font-semibold">
                                                {tc.isCustom ? `Custom case #${index + 1 - sampleCount}` : `Sample case #${index + 1}`}
                                            </h3>
                                            {result && (
                                                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                                    !result.success
                                                        ? 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-400/25'
                                                        : isCorrect
                                                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-400/25'
                                                            : 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-400/25'
                                                }`}>
                                                    {!result.success ? 'Error' : isCorrect ? 'Correct' : 'Wrong answer'}
                                                </span>
                                            )}
                                        </div>

                                        <Pane label="Input">{tc.input}</Pane>
                                        <Pane label="Expected output">{tc.expectedOutput}</Pane>
                                        {result && (
                                            <Pane
                                                label={result.success ? 'Your output' : 'Error'}
                                                tone={result.success && isCorrect ? 'correct' : 'wrong'}
                                            >
                                                {result.output}
                                            </Pane>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        <div className="rounded-xl border border-zinc-200 p-3.5 dark:border-zinc-800">
                            <h3 className="text-sm font-semibold">Custom input</h3>
                            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                                The reference solution generates the expected output for you.
                            </p>
                            <textarea
                                value={customInput}
                                onChange={(e) => setCustomInput(e.target.value)}
                                placeholder="Enter your own input…"
                                rows="3"
                                className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900 placeholder-zinc-400 focus:border-blue-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder-zinc-500"
                            />
                            <Button
                                variant="secondary"
                                size="sm"
                                className="mt-2"
                                onClick={handleIncludeCustomTestCase}
                                disabled={isIncludingCustomCase}
                                loading={isIncludingCustomCase}
                            >
                                {isIncludingCustomCase ? 'Generating…' : 'Add case'}
                            </Button>
                        </div>
                    </div>
                </section>
            </div>

            {isModalOpen && submissionResult && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-sm"
                    onClick={() => setIsModalOpen(false)}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md animate-fade-in overflow-hidden rounded-2xl bg-white text-center shadow-2xl dark:bg-zinc-900"
                    >
                        <div className={`h-1.5 ${submissionResult.verdict === 'Successful' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        <div className="p-8">
                            <div className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full text-2xl ${
                                submissionResult.verdict === 'Successful'
                                    ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                                    : 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
                            }`}>
                                {submissionResult.verdict === 'Successful' ? '✓' : '✕'}
                            </div>
                            <h2 className={`text-2xl font-bold ${
                                submissionResult.verdict === 'Successful'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-rose-600 dark:text-rose-400'
                            }`}>
                                {submissionResult.verdict}
                            </h2>
                            <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-400">{submissionResult.message}</p>
                            {submissionResult.hint && (
                                <dl aria-live="polite" className="mt-6 space-y-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-left text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                                    <div>
                                        <dt className="font-semibold text-zinc-900 dark:text-zinc-100">Cause</dt>
                                        <dd className="mt-0.5">{submissionResult.hint.cause}</dd>
                                    </div>
                                    <div>
                                        <dt className="font-semibold text-zinc-900 dark:text-zinc-100">Hint</dt>
                                        <dd className="mt-0.5">{submissionResult.hint.hint}</dd>
                                    </div>
                                    <p className="text-xs text-zinc-500">AI-generated, so it can be wrong.</p>
                                </dl>
                            )}
                            <div className="mt-6 space-y-3">
                                {submissionResult.canHint && !submissionResult.hint && (
                                    <div>
                                        <Button className="w-full" loading={isGettingHint} onClick={handleGetHint}>
                                            {isGettingHint ? 'Thinking…' : 'Get a hint'}
                                        </Button>
                                        <p className="mt-2 text-xs text-zinc-500">Sends your code to Google Gemini.</p>
                                    </div>
                                )}
                                <Button variant="secondary" className="w-full" onClick={() => setIsModalOpen(false)}>Close</Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {busy && (
                <div className="pointer-events-none fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900">
                    <Spinner />
                    {isRunning ? 'Running your code…' : 'Judging your submission…'}
                </div>
            )}
        </div>
    );
};

export default ProblemPage;
