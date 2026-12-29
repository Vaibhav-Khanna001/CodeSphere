/*
 * Smoke test for the compiler service, run against a container in CI.
 *
 * It checks the things that cannot be checked on a developer's machine: the
 * sandbox depends on prlimit, process groups, separate users and tini reaping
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

console.log('\nisolation');
const uids = [await submit('py', 'import os; print(os.getuid())'), await submit('py', 'import os; print(os.getuid())')];
check('submissions never run as root', uids.every((r) => r.ok && Number(r.output) > 0), JSON.stringify(uids));
check('each submission has its own user', uids[0].output !== uids[1].output, JSON.stringify(uids));

const env = await submit('py', 'import os; print(dict(os.environ))');
check('the token is not in the environment', env.ok && !env.output.includes(TOKEN), env.error);

// Reads what it can of every process, this service included.
const proc = await submit('py', `import glob
read = b""
for name in glob.glob("/proc/[0-9]*/environ"):
    try: read += open(name, "rb").read()
    except OSError: pass
print("PATH=" in read.decode(errors="replace"), read.decode(errors="replace"))`);
check('the token cannot be read from /proc', proc.ok && proc.output.startsWith('True') && !proc.output.includes(TOKEN), proc.error);
const include = await submit('cpp', '#include "/proc/1/environ"\nint main(){}');
check('the token cannot be read while compiling', !include.ok && !include.error.includes(TOKEN), JSON.stringify(include));

const jobs = await submit('py', 'import os\ntry: print(os.listdir("/app/jobs"))\nexcept PermissionError: print("denied")');
check('other submissions are not visible', String(jobs.output).trim() === 'denied', JSON.stringify(jobs));
const write = await submit('py', 'try: open("/app/index.js", "a"); print("opened")\nexcept PermissionError: print("denied")');
check('the service cannot be changed', String(write.output).trim() === 'denied', JSON.stringify(write));
await submit('py', `import os
for pid in filter(str.isdigit, os.listdir("/proc")):
    if int(pid) != os.getpid():
        try: os.kill(int(pid), 9)
        except OSError: pass`).catch(() => {});
check('the service cannot be stopped', (await fetch(`${BASE}/health`).catch(() => ({}))).ok === true);

console.log('\nlimits');
const timed = await submit('py', 'while True: pass');
check('an infinite loop is stopped', !timed.ok, JSON.stringify(timed));

// Allocating without touching the pages proves nothing: untouched pages cost no
// RAM. 10 GB in 10 MB steps is more than any limit this service would run under.
// A dropped connection means the service itself was killed; the check below reports that.
const greedy = await submit('py', 'c = []\nfor i in range(1000):\n    c.append(bytes([1]) * 10_000_000)\nprint(len(c))').catch(() => ({}));
check('a program that wants too much memory is stopped', greedy.ok === false, JSON.stringify(greedy));
check('the service survives it', (await fetch(`${BASE}/health`).catch(() => ({}))).ok === true);
// Needs a container memory limit (--memory / mem_limit).
// Regression: the kernel kills the largest process, and 32 small ones sharing the
// memory are each smaller than the service, so it used to be the one that died.
const swarm = await submit('py', 'import os\nfor i in range(5): os.fork()\nc = []\nwhile True: c.append(bytes([1]) * 1_000_000)').catch(() => null);
check('the service survives many small programs using up the memory', swarm !== null && (await fetch(`${BASE}/health`).catch(() => ({}))).ok === true);
if (failures.length) { console.log('\nstopping: the service may be down'); process.exit(1); }
const next = await submit('py', 'print(6*7)');
check('later submissions still work', next.ok && String(next.output).trim() === '42', next.error);

// Regression: a fork bomb once left 52 zombies, and zombies hold slots against
// RLIMIT_NPROC, so every later compile died with "Resource temporarily
// unavailable". One submission could brick the service for everybody.
await submit('py', 'import os\nwhile True: os.fork()').catch(() => {});
const after = await submit('cpp', programs.cpp, '2 3\n');
check('a fork bomb does not break later compiles', after.ok && String(after.output).trim() === '5', after.error);

// setsid moves a program out of the process group that is killed when a run ends,
// so it needs a clean-up of its own. The last program also fights that clean-up.
const leftovers = {
    'closes its output': 'for fd in range(3): os.close(fd)\n    time.sleep(300)',
    'keeps its output open': 'time.sleep(300)',
    'kills everything it can': `while True:
        try: os.kill(-1, 9)
        except OSError: pass`,
};
for (const [name, code] of Object.entries(leftovers)) {
    await submit('py', `import os, time\nif os.fork() == 0:\n    os.setsid()\n    ${code}`);
    // Submissions use the users from 60000 up, and only this one is running now.
    const left = await submit('py', `import os, time
time.sleep(1)
left = []
for pid in filter(str.isdigit, os.listdir("/proc")):
    try: uid = os.stat("/proc/" + pid).st_uid
    except OSError: continue
    if uid >= 60000 and uid != os.getuid(): left.append(uid)
print(left)`);
    check(`nothing is left of a program that ${name}`, String(left.output).trim() === '[]', JSON.stringify(left));
}

// Without a waiting line every program starts at once, and a burst takes the service down.
const burst = await Promise.all(Array.from({ length: 100 }, (_, i) => {
    const [language, code] = Object.entries(programs)[i % 3];
    return submit(language, code, `${i} 1\n`)
        .then((r) => r.ok && String(r.output).trim() === String(i + 1), () => false);
}));
check('100 submissions at the same moment are all judged', burst.every(Boolean), `${burst.filter(Boolean).length} of 100`);

console.log(failures.length ? `\n${failures.length} check(s) failed` : '\nall checks passed');
process.exit(failures.length ? 1 : 0);
