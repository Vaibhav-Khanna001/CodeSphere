# 🌐 CodeSphere — Online Judge Platform

A full-stack online judge where users solve coding problems in C++, Python or Java, run their code against sample and custom test cases, and submit it for a verdict against hidden test cases. It is built as three services (a React client, an Express API and a code-execution microservice) and runs with a single Docker Compose command.

---

## 🚀 Live Demo

> Coming Soon

---

## 📌 Features

- 🧩 **Problem library**: browse problems by name and difficulty (Easy, Medium, Hard).
- 🧪 **Run before you submit**: run your code against the sample test cases shown on the problem page.
- ➕ **Custom test cases**: add your own input. The problem's reference solution generates the expected output, so you can check your answer against it.
- ✅ **Judging**: submissions run against every test case for the problem, hidden ones included, and stop at the first failure. The verdict is one of:
  - `Successful`: all test cases passed.
  - `Failed`: wrong answer, with the test case number.
  - `Error`: compilation error, runtime error, time limit exceeded or output limit exceeded, with the message.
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
| DevOps | Docker, Docker Compose, Nginx |

---

## 📁 Project Structure

```
CodeSphere/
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
│   ├── routes/                  # auth, users, problems, testcases, run, submit
│   ├── utils/compiler.js        # Compiler-service client and output normalisation
│   ├── server.js
│   ├── Dockerfile
│   └── .env.example
│
├── compiler/                    # Code-execution microservice
│   ├── index.js                 # POST /run
│   ├── runProcess.js            # Spawns a process with time and output limits
│   ├── executeCpp.js
│   ├── executePy.js
│   ├── executeJava.js
│   └── Dockerfile
│
├── docker-compose.yml           # Orchestrates all three services
└── .env.example                 # Variables read by docker-compose.yml
```

---

## ⚙️ Getting Started

### Prerequisites

- [Docker](https://www.docker.com/products/docker-desktop) with Docker Compose, **or** for local development:
- [Node.js](https://nodejs.org/) 18+
- `g++`, `python3` and a JDK (`javac`, `java`) on your `PATH`, which the compiler service needs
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
```
Compose refuses to start if `MONGO_URI` or `JWT_SECRET` is missing.

**3. Build and start all services**
```bash
docker compose up -d --build
```

**4. Open the app**
```
http://localhost:5173
```

**5. Stop all services**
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
cp .env.example .env    # then set MONGO_URI and JWT_SECRET
npm install
npm start
```

**2. Compiler service** (port 5001)
```bash
cd compiler
npm install
npm start
```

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
| `VITE_API_URL` | No | Backend URL used by the browser (default `http://localhost:5000`) |

### Server (`server/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGO_URI` | Yes | – | MongoDB connection string |
| `JWT_SECRET` | Yes | – | Secret used to sign JWTs |
| `PORT` | No | `5000` | Port for the API server |
| `JWT_EXPIRES_IN` | No | `7d` | Token lifetime (for example `1h` or `7d`) |
| `COMPILER_SERVICE_URL` | No | `http://localhost:5001/run` | Compiler service endpoint |

The server exits at startup with a clear message if a required variable is missing.

### Client (`client/.env`)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000` | Backend base URL, without `/api`. Read at build time. |

### Compiler service

| Variable | Default | Description |
|---|---|---|
| `PORT` | `5001` | Port for the compiler service |
| `EXECUTION_TIMEOUT_MS` | `5000` | Time limit for running a program |
| `PYTHON_BIN` | `python3` | Python interpreter to use |

---

## 🐳 Docker Services

| Service | Host port | Description |
|---|---|---|
| `frontend` | 5173 | React client, served by Nginx |
| `backend` | 5000 | Express API server |
| `compiler` | 5001 | Code-execution microservice |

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
```

### Compiler Service (internal)
```
POST   /run                        { language: "cpp" | "py" | "java", code, input } → { output }
```

---

## 🔒 Code Execution

The compiler service handles each run like this:
- Each run gets its own temporary directory, which is deleted when the run finishes. Concurrent submissions never share files.
- Only `cpp`, `py` and `java` are accepted. The language is never used to build a file path.
- Programs are started without a shell, so code and input cannot inject shell commands.
- A program is killed if it runs for more than **5 seconds** or writes more than **1 MB** of output. Compilation has its own limit: 15 s for C++, 20 s for Java.
- Request bodies are limited to 1 MB.

> ⚠️ **Limitation:** user code runs as a normal process inside the compiler container. There are no per-run memory, CPU or network limits. Before running untrusted code in production, add stronger isolation, for example a separate container per run with resource and network limits, gVisor, or nsjail.

In Java submissions, the class with the `main` method must be named `Main`.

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

This project is licensed under the MIT License.
