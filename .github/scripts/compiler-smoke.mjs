/*
 * Smoke test for the compiler service, run against a container in CI.
 *
 * It checks the things that cannot be checked on a developer's machine: the
 * sandbox depends on prlimit, process groups, a non-root user and tini reaping
 * orphans, none of which exist or behave the same outside Linux. Both
 * production breakages so far were invisible locally for exactly that reason.
 */
const BASE = process.env.COMPILER_URL || 'http://localhost:5001';
const TOKEN = process.env.RUN_TOKEN;

const failures = [];
const check = (name, condition, detail = '') => {
    if (condition) return console.log(`  pass  ${name}`);
    failures.push(name);
    console.log(`  FAIL  ${name}${detail ? ` -- ${detail}` : ''}`);
};

const run = (body) =>
    fetch(`${BASE}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-run-token': TOKEN },
        body: JSON.stringify(body),
    });

const programs = {
    cpp: '#include <iostream>\nint main(){long long a,b;std::cin>>a>>b;std::cout<<a+b;}',
    py: 'a, b = map(int, input().split())\nprint(a + b)',
    // The class must be Main: executeJava.js runs `java -cp <dir> Main`.
    java: 'import java.util.Scanner;\nclass Main{public static void main(String[] a){Scanner s=new Scanner(System.in);System.out.println(s.nextLong()+s.nextLong());}}',
};

// The container needs a moment after `docker run` before it accepts requests.
const waitForHealth = async () => {
    for (let i = 0; i < 30; i += 1) {
        try {
            if ((await fetch(`${BASE}/health`)).ok) return true;
        } catch { /* not listening yet */ }
        await new Promise((r) => setTimeout(r, 1000));
    }
    return false;
};

console.log('health');
check('service becomes healthy', await waitForHealth());
if (failures.length) { console.log('\nservice never came up'); process.exit(1); }

console.log('\nauthentication');
check('/run rejects a request with no token', (await fetch(`${BASE}/run`, { method: 'POST' })).status === 401);
check('/health needs no token', (await fetch(`${BASE}/health`)).ok);

// /run answers 200 with { output } and 500 with { error }: there is no success flag.
const submit = async (language, code, input = '') => {
    const res = await run({ language, code, input });
    return { ok: res.ok, ...(await res.json()) };
};

console.log('\nlanguages');
for (const [language, code] of Object.entries(programs)) {
    const r = await submit(language, code, '2 3\n');
    check(`${language} compiles and runs`, r.ok, r.error);
    check(`${language} produces 5`, String(r.output).trim() === '5', JSON.stringify(r.output ?? r.error));
}

console.log('\nlimits');
const timed = await submit('py', 'while True: pass');
check('an infinite loop is stopped', !timed.ok, JSON.stringify(timed));

// Memory is bounded by the container, not by an rlimit, so this only passes
// when the image is run with a memory limit (--memory / mem_limit). Allocating
// without touching the pages proves nothing: untouched pages cost no RAM.
// 10 GB in 10 MB steps: larger than any limit this service would sensibly
// run under, so the check does not quietly pass when the limit is raised.
const greedy = await submit('py', 'c = []\nfor i in range(1000):\n    c.append(bytes([1]) * 10_000_000)\nprint(len(c))');
check('a program that exhausts memory is killed', !greedy.ok, 'run the container with a memory limit');
check('the service survives it', (await fetch(`${BASE}/health`)).ok);
const next = await submit('py', 'print(6*7)');
check('later submissions still work', next.ok && String(next.output).trim() === '42', next.error);

// Regression: a fork bomb once left 52 zombies, and zombies hold slots against
// RLIMIT_NPROC, so every later compile died with "Resource temporarily
// unavailable". One submission could brick the service for everybody.
await submit('py', 'import os\nwhile True: os.fork()').catch(() => {});
const after = await submit('cpp', programs.cpp, '2 3\n');
check('a fork bomb does not break later compiles', after.ok && String(after.output).trim() === '5', after.error);

console.log(failures.length ? `\n${failures.length} check(s) failed` : '\nall checks passed');
process.exit(failures.length ? 1 : 0);
