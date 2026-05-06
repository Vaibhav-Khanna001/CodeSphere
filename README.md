# 🌐 CodeSphere — Online Judge Platform

A full-stack online judge platform where users can solve coding problems, submit solutions, and get real-time verdicts against predefined and custom test cases. Built with a microservices architecture and fully Dockerised.

---

## 🚀 Live Demo

> Coming Soon / [Add your deployed URL here]

---

## 📌 Features

- 🧩 **Problem Library** — Browse and solve a curated set of coding problems
- ✅ **Code Submission** — Submit code and get verdicts (Accepted, Wrong Answer, TLE, Runtime Error, Compilation Error)
- 🧪 **Custom Test Cases** — Run your code against your own inputs before submitting
- ⚡ **Real-time Verdict** — Instant feedback on code correctness and performance
- 🔐 **Authentication** — JWT-based secure login and registration
- 🐳 **Dockerised** — All services containerised for easy setup and deployment
- 🔧 **Compiler Microservice** — Isolated code execution in sandboxed containers

---

## 🏗️ Architecture

```
                        ┌─────────────────┐
                        │   React Client   │
                        │   (Frontend)     │
                        └────────┬────────┘
                                 │ HTTP
                        ┌────────▼────────┐
                        │  Express Server  │
                        │   (Backend)      │
                        └──────┬──────────┘
                               │          │
              ┌────────────────▼─┐    ┌───▼──────────────┐
              │   MongoDB Atlas   │    │ Compiler Service  │
              │   (Database)      │    │ (Microservice)    │
              └───────────────────┘    └──────────────────┘
```

---

## 🛠️ Tech Stack

### Frontend
- React.js
- Tailwind CSS / CSS Modules
- Axios

### Backend
- Node.js + Express.js
- MongoDB + Mongoose
- JWT Authentication
- REST API

### Compiler Microservice
- Node.js / Python
- Docker Sandboxing (isolated execution)
- Supports: C++, Java, Python

### DevOps
- Docker + Docker Compose
- AWS EC2 / Render (Deployment)
- CI/CD Pipeline

---

## 📁 Project Structure

```
codesphere/
├── client/                  # React Frontend
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── App.jsx
│   ├── Dockerfile
│   └── package.json
│
├── server/                  # Express Backend
│   ├── routes/
│   ├── models/
│   ├── controllers/
│   ├── middleware/
│   ├── server.js
│   ├── Dockerfile
│   └── package.json
│
├── compiler/                # Compiler Microservice
│   ├── src/
│   ├── Dockerfile
│   └── package.json
│
├── docker-compose.yml       # Orchestrates all services
└── README.md
```

---

## ⚙️ Getting Started

### Prerequisites

Make sure you have the following installed:
- [Docker](https://www.docker.com/products/docker-desktop)
- [Docker Compose](https://docs.docker.com/compose/)
- [Node.js](https://nodejs.org/) (for local development without Docker)

---

### 🐳 Run with Docker (Recommended)

**1. Clone the repository**
```bash
git clone https://github.com/Vaibhav-Khanna001/codesphere.git
cd codesphere
```

**2. Set up environment variables**

Create a `.env` file in the `server/` directory:
```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
PORT=5000
```

Create a `.env` file in the `client/` directory:
```env
VITE_API_URL=http://localhost:5000
```

**3. Start all services**
```bash
docker compose up -d
```

**4. Open in browser**
```
http://localhost:3000
```

**5. Stop all services**
```bash
docker compose down
```

---

### 💻 Run Locally (Without Docker)

**1. Start MongoDB** — Make sure your MongoDB Atlas cluster is running

**2. Start the Backend**
```bash
cd server
npm install
npm start
```

**3. Start the Compiler Service**
```bash
cd compiler
npm install
npm start
```

**4. Start the Frontend**
```bash
cd client
npm install
npm run dev
```

---

## 🔑 Environment Variables

### Server (`server/.env`)

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret key for JWT token signing |
| `PORT` | Port for backend server (default: 5000) |
| `COMPILER_URL` | URL of the compiler microservice |

### Client (`client/.env`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL |

---

## 🐳 Docker Services

| Service | Port | Description |
|---|---|---|
| `frontend` | 3000 | React client |
| `backend` | 5000 | Express API server |
| `compiler` | 5001 | Code execution microservice |

---

## 📡 API Endpoints

### Auth
```
POST   /api/auth/register     Register a new user
POST   /api/auth/login        Login and get JWT token
```

### Problems
```
GET    /api/problems           Get all problems
GET    /api/problems/:id       Get problem by ID
POST   /api/problems           Add a new problem (Admin)
```

### Submissions
```
POST   /api/submissions        Submit code for a problem
GET    /api/submissions/:id    Get submission result
```

### Compiler
```
POST   /api/compiler/run       Run code against custom test cases
```

---

## 🔒 Code Execution Security

User-submitted code runs in **isolated Docker containers** with:
- Memory limit: `128MB`
- CPU limit: `0.5 cores`
- No network access
- Auto-cleanup after execution

This prevents malicious code from affecting the host system.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push to branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 👨‍💻 Author

**Vaibhav Khanna**
- GitHub: [@Vaibhav-Khanna001](https://github.com/Vaibhav-Khanna001)
- LinkedIn: [vaibhav-khanna](https://linkedin.com/in/thevaibhavkhanna)

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

