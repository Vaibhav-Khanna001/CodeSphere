# 🌐 CodeSphere — Online Judge Platform

A full-stack online judge where users solve coding problems in C++, Python or Java, run their code against sample and custom test cases, and submit it for a verdict against hidden test cases. It is built as three services (a React client, an Express API and a code-execution microservice) and runs with a single Docker Compose command.

---

## 🚀 Live Demo

**[codesphere-client.onrender.com](https://codesphere-client.onrender.com)**: register, open a problem and submit.

It runs on Render's free plan, which puts idle services to sleep, so the first request can take a minute or so.

---

## 📌 Features

- 🧩 **Problem library**: browse problems by name and difficulty (Easy, Medium, Hard).
- 🧪 **Run before you submit**: run your code against the sample test cases shown on the problem page.
- ➕ **Custom test cases**: add your own input. The problem's reference solution generates the expected output, so you can check your answer against it.
- ✅ **Judging**: submissions run against every test case for the problem, hidden ones included, and stop at the first failure. The verdict is one of:
  - `Successful`: all test cases passed.
  - `Failed`: wrong answer, with the test case number.
  - `Error`: compilation error, runtime error, time limit exceeded or output limit exceeded, with the message.
- 💡 **AI hints**: a failed submission can ask Google Gemini for the likely cause and a hint. The model gets the problem, the sample test cases, the code and the judge's result, but never the hidden test cases or the reference solution. Limited to 10 an hour per user.
- 🔐 **Authentication**: registration and login with hashed passwords (bcrypt) and JWT sessions that expire. The client signs you out automatically when a token expires.
- 🛠️ **Admin dashboard**: create, edit and delete problems, store a reference solution per language, and add or remove sample and hidden test cases.
- 🐳 **Dockerised**: the client, API and compiler each run in their own container.

---

## 🏗️ Architecture

```
                        ┌──────────────────┐
                        │   React Client    │  Vite + Tailwind, served by Nginx
                        │   (frontend)      │
                        └────────┬─────────┘
                                 │ HTTP (REST, JWT in x-auth-token header)
                        ┌────────▼─────────┐
                        │  Express Server   │  Auth, problems, test cases, judging
                        │  (backend)        │
                        └──────┬──────┬────┘
                               │      │ HTTP POST /run
              ┌────────────────▼─┐  ┌─▼─────────────────┐
              │  MongoDB Atlas   │  │ Compiler Service   │  g++, python3, javac/java
              │  (database)      │  │ (compiler)         │
              └──────────────────┘  └────────────────────┘
```

The backend never runs user code itself. It sends the code and input to the compiler service and compares the output with the expected output.

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, React Router, Vite, Tailwind CSS, Axios, react-simple-code-editor + Prism.js |
| Backend | Node.js, Express 5, MongoDB + Mongoose, JSON Web Tokens, bcryptjs, express-validator |
| Compiler service | Node.js, Express; GCC (`g++ -O2`), Python 3, OpenJDK |
| AI hints | Google Gemini API |
| DevOps | Docker, Docker Compose, Nginx, GitHub Actions, Render |

---

## 📁 Project Structure

```
CodeSphere/
├── .github/
│   ├── workflows/ci.yml         # Runs on every push to master and prod
│   └── scripts/compiler-smoke.mjs  # Runs and attacks the sandbox in CI
│
├── client/                      # React frontend
│   ├── src/
│   │   ├── api.js               # Shared Axios client (base URL, auth header, 401 handling)
│   │   ├── App.jsx              # Routes and role-based redirects
│   │   └── components/          # Auth, problem list/page, admin dashboard, editors
│   ├── nginx.conf
│   ├── Dockerfile
│   └── .env.example
│
├── server/                      # Express API
│   ├── config.js                # Loads and validates environment variables
│   ├── middleware/auth.js       # JWT auth and admin guard
│   ├── models/                  # User, Problem, TestCase
│   ├── routes/                  # auth, users, problems, testcases, run, submit, hint
│   ├── utils/                   # Compiler-service client and Gemini client
│   ├── scripts/seedProblems.js  # Adds 15 problems with test cases and solutions
│   ├── test/                    # Tests for the hint endpoint
│   ├── server.js
│   ├── Dockerfile
│   └── .env.example
│
├── compiler/                    # Code-execution microservice
│   ├── index.js                 # POST /run, the waiting line and one user per submission
│   ├── runProcess.js            # Runs one program with its limits, then cleans up after it
│   ├── executeCpp.js
│   ├── executePy.js
│   ├── executeJava.js
│   └── Dockerfile
│
├── docker-compose.yml           # Orchestrates all three services
├── render.yaml                  # Render deployment
└── .env.example                 # Variables read by docker-compose.yml
```

---

## ⚙️ Getting Started

### Prerequisites

- [Docker](https://www.docker.com/products/docker-desktop) with Docker Compose, **or** for local development:
- [Node.js](https://nodejs.org/) 22.12+
- Docker for the compiler service, or, on macOS, `g++`, `python3` and a JDK (`javac`, `java`) on your `PATH`
- A MongoDB database, for example a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

---

### 🐳 Run with Docker (Recommended)

**1. Clone the repository**
```bash
git clone https://github.com/Vaibhav-Khanna001/CodeSphere.git
cd CodeSphere
```

**2. Set up environment variables**

Copy the example file in the project root and fill in your values:
```bash
cp .env.example .env
```
```env
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/codesphere
JWT_SECRET=replace-with-a-long-random-string
RUN_TOKEN=replace-with-another-long-random-string
GEMINI_API_KEY=
```
Compose refuses to start if `MONGO_URI`, `JWT_SECRET` or `RUN_TOKEN` is missing. `GEMINI_API_KEY` is optional: without it, hints are off and everything else works.

**3. Build and start all services**
```bash
docker compose up -d --build
```

**4. Open the app**
```
http://localhost:5173
```

**5. Add some problems** (optional, needs Node.js)

A new database is empty. This adds 15 problems with test cases and reference solutions:
```bash
cd server
cp .env.example .env    # then set the same values as in the root .env
npm install
npm run seed
```

**6. Stop all services**
```bash
docker compose down
```

> If you deploy the app somewhere other than your own machine, set `VITE_API_URL` in `.env` to the backend's public URL before building. The browser uses this address, and it is fixed when the client is built.

---

### 💻 Run Locally (Without Docker)

Start each service in its own terminal.

**1. Backend** (port 5000)
```bash
cd server
cp .env.example .env    # then set MONGO_URI, JWT_SECRET and RUN_TOKEN
npm install
npm start
```

**2. Compiler service** (port 5001)

In Docker, with the full sandbox:
```bash
docker build -t codesphere-compiler compiler
docker run --rm --memory=512m -p 127.0.0.1:5001:5001 -e RUN_TOKEN=<same value as the backend> codesphere-compiler
```

On macOS it also runs directly, for development only:
```bash
cd compiler
cp .env.example .env    # then set the same RUN_TOKEN as the backend
npm install
npm start
```
> ⚠️ Run this way there is **no sandbox**: submitted code runs as your own user. On Linux the service refuses to start unless it is root, so use Docker there.

**3. Frontend** (port 5173)
```bash
cd client
cp .env.example .env    # optional; defaults to http://localhost:5000
npm install
npm run dev
```

---

### 👤 Creating an Admin

New accounts are created with the `user` role. To give an account admin access, set its role in MongoDB:

```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

Sign out and back in. Admins are sent to the dashboard at `/admin`.

---

## 🔑 Environment Variables

### Root (`.env`, used by Docker Compose)

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secret used to sign JWTs |
| `RUN_TOKEN` | Yes | Secret shared by the backend and the compiler service |
| `GEMINI_API_KEY` | No | Turns on AI hints |
| `VITE_API_URL` | No | Backend URL used by the browser (default `http://localhost:5000`) |

### Server (`server/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGO_URI` | Yes | – | MongoDB connection string |
| `JWT_SECRET` | Yes | – | Secret used to sign JWTs |
| `RUN_TOKEN` | Yes | – | Must match the compiler service's `RUN_TOKEN` |
| `PORT` | No | `5000` | Port for the API server |
| `JWT_EXPIRES_IN` | No | `7d` | Token lifetime (for example `1h` or `7d`) |
| `COMPILER_SERVICE_URL` | No | `http://localhost:5001/run` | Compiler service endpoint |
| `GEMINI_API_KEY` | No | – | Turns on AI hints |

The server exits at startup with a clear message if a required variable is missing.

### Client (`client/.env`)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000` | Backend base URL, without `/api`. Read at build time. |

### Compiler service

| Variable | Default | Description |
|---|---|---|
| `RUN_TOKEN` | – (required) | Every `/run` request must send it in the `x-run-token` header |
| `PORT` | `5001` | Port for the compiler service |
| `EXECUTION_TIMEOUT_MS` | `5000` | Time limit for running a program |
| `PYTHON_BIN` | `python3` | Python interpreter to use |

---

## 🐳 Docker Services

| Service | Host port | Description |
|---|---|---|
| `frontend` | 5173 | React client, served by Nginx |
| `backend` | 5000 | Express API server |
| `compiler` | none, internal only | Code-execution microservice, limited to 512 MB of memory |

---

## 📡 API Endpoints

All endpoints are under `/api`. Protected endpoints expect the JWT in the `x-auth-token` header.

### Auth
```
POST   /api/auth/register          Register a new user and get a JWT
POST   /api/auth/login             Log in and get a JWT
GET    /api/users/me               Get the signed-in user's profile       (auth)
```

### Problems
```
GET    /api/problems               List all problems
GET    /api/problems/:id           Get a problem with its sample test cases
GET    /api/problems/:id/admin     Get a problem with its reference solutions  (admin)
POST   /api/problems               Create a problem                        (admin)
PUT    /api/problems/:id           Update a problem                        (admin)
DELETE /api/problems/:id           Delete a problem and its test cases     (admin)
```

### Test Cases
```
GET    /api/testcases/:problemId   List all test cases for a problem       (admin)
POST   /api/testcases              Add a sample or hidden test case        (admin)
DELETE /api/testcases/:id          Delete a test case                      (admin)
```

### Running and Judging
```
POST   /api/run                    Run code on a given input               (auth)
POST   /api/run/solution           Run the reference solution on custom input  (auth)
POST   /api/submit                 Judge code against all test cases       (auth)
POST   /api/hint                   Explain a failed submission             (auth, 10 an hour)
```

### Compiler Service (internal)
```
POST   /run                        { language: "cpp" | "py" | "java", code, input } → { output }   (x-run-token)
GET    /health                     Health check
```

---

## 🔒 Running Untrusted Code

Submitted code can be anything, so the compiler service treats every run as hostile. All runs share one Docker container. Inside it:

| Threat | What stops it |
|---|---|
| Reading the service's secrets, changing its files or stopping it | Each run gets a temporary user of its own, never root, and none of the service's environment variables |
| Reading another submission | Each run gets its own directory, which only its user can open and which is deleted afterwards |
| Endless loops | Killed after **5 seconds**; compiling has its own limit of 15 s for C++ and 20 s for Java |
| Fork bombs | At most 64 processes per run |
| Endless output | Killed after **1 MB** |
| Using up the memory | Each C++ or Python process gets at most 256 MB and the container 512 MB; when that runs out, submitted code is killed before the service |
| Leaving a hidden program running | When a run ends, every process its user still owns is killed |
| A burst of submissions | 4 run at a time and the rest wait their turn |
| Shell or path injection | Programs start without a shell, and only `cpp`, `py` and `java` are accepted |
| Calling the service directly | Every run needs the shared `RUN_TOKEN` |

On every push, CI runs hostile programs against the real container to check most of these, including the users, time, memory, processes, clean-up and waiting line.

**Known limits:** submitted code can use the network, and all runs share the container's memory, so a group of processes that uses too much can make other runs fail. Code written specifically to defeat the memory protection can still crash the service, which Docker or Render then restarts. A public service at scale would need stronger isolation, such as gVisor or a container per run.

In Java submissions, the class with the `main` method must be named `Main`.

---

## 📊 Load Tests

Measured on a laptop, with the compiler container limited to 4 CPUs and 512 MB:

| Test (median times) | Before | After |
|---|---|---|
| 100 full submissions at the same moment, C++, Python and Java | none judged, the container ran out of memory | all 100 judged correctly in under 40 s, by running 4 at a time |
| Opening a problem, 100 requests at once, about 20,000 test cases | 98 ms | 25 ms, with an index on the test cases' problem |

With only the 15 included problems, the index makes no measurable difference.

---

## 🔁 CI/CD

GitHub Actions runs on every push to `master` and `prod`, and on pull requests:
- **client**: lint and build
- **server**: unit tests for the hint endpoint
- **compiler**: builds the image, runs C++, Python and Java programs, then attacks the sandbox and sends 100 submissions at once

`master` is the working branch. Merging into `prod` deploys all three services to Render, once CI has passed.

Run the server tests locally with `npm test` in `server/`.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 👨‍💻 Author

**Vaibhav Khanna**
- GitHub: [@Vaibhav-Khanna001](https://github.com/Vaibhav-Khanna001)
- LinkedIn: [vaibhav-khanna](https://linkedin.com/in/thevaibhavkhanna)

---

## 📄 License

Released under the [MIT License](LICENSE).
