import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api';
import ManageTestCasesModal from './ManageTestCasesModal';

// --- Admin Dashboard Component ---
const emptyProblem = () => ({
  name: '',
  statement: '',
  difficulty: 'Easy',
  solutionCode: { cpp: '', py: '', java: '' },
});

const AdminDashboard = () => {
  const [problems, setProblems] = useState([]);
  const [formData, setFormData] = useState(emptyProblem);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProblemId, setSelectedProblemId] = useState(null);

  const handleLogout = () => {
    localStorage.removeItem('token');
    window.location.reload();
  };

  useEffect(() => {
    const fetchProblems = async () => {
      try {
        const res = await api.get('/problems');
        setProblems(res.data);
      } catch (err) {
        // 401s are handled globally by the API client, which signs the user out.
        console.error('Failed to fetch problems:', err);
      }
    };
    fetchProblems();
  }, []);

  const onChange = e => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSolutionCodeChange = e => {
    const { name, value } = e.target;
    setFormData(prev => ({
        ...prev,
        solutionCode: {
            ...prev.solutionCode,
            [name]: value
        }
    }));
  };

  const onSubmit = async e => {
    e.preventDefault();
    try {
      const res = await api.post('/problems', formData);
      setProblems((prev) => [res.data, ...prev]);
      // Only clear the form once the problem is saved, so a failed request keeps the admin's input.
      setFormData(emptyProblem());
      alert('Problem created successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to create problem: ' + getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this problem?')) {
      try {
        await api.delete(`/problems/${id}`);
        setProblems((prev) => prev.filter(p => p._id !== id));
        alert('Problem deleted successfully!');
      } catch (err) {
        console.error(err);
        alert('Failed to delete problem: ' + getErrorMessage(err));
      }
    }
  };

  const openTestCasesModal = (problemId) => {
    setSelectedProblemId(problemId);
    setIsModalOpen(true);
  };

  const closeTestCasesModal = () => {
    setIsModalOpen(false);
    setSelectedProblemId(null);
  };

  return (
    <>
      <div className="container mx-auto p-4 md:p-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold">Admin Dashboard</h1>
          <button onClick={handleLogout} className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-700 transition-colors">
            Logout
          </button>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-lg mb-8">
            <h2 className="text-2xl font-bold mb-4">Create New Problem</h2>
            <form onSubmit={onSubmit}>
                <div className="mb-4">
                    <label className="block text-gray-700">Problem Name</label>
                    <input type="text" name="name" value={formData.name} onChange={onChange} className="w-full p-2 border rounded mt-1" required />
                </div>
                <div className="mb-4">
                    <label className="block text-gray-700">Problem Statement</label>
                    <textarea name="statement" value={formData.statement} onChange={onChange} className="w-full p-2 border rounded mt-1" rows="4" required></textarea>
                </div>
                <div className="mb-4">
                    <label className="block text-gray-700">Difficulty</label>
                    <select name="difficulty" value={formData.difficulty} onChange={onChange} className="w-full p-2 border rounded mt-1">
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                    </select>
                </div>

                <div className="mb-4 p-4 border-t border-gray-200">
                    <h3 className="text-lg font-semibold mb-2">Solution Code</h3>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-gray-700 text-sm font-bold">C++ Solution</label>
                            <textarea name="cpp" value={formData.solutionCode.cpp} onChange={handleSolutionCodeChange} className="w-full p-2 border rounded mt-1 font-mono bg-gray-50" rows="6"></textarea>
                        </div>
                        <div>
                            <label className="block text-gray-700 text-sm font-bold">Python Solution</label>
                            <textarea name="py" value={formData.solutionCode.py} onChange={handleSolutionCodeChange} className="w-full p-2 border rounded mt-1 font-mono bg-gray-50" rows="6"></textarea>
                        </div>
                        <div>
                            <label className="block text-gray-700 text-sm font-bold">Java Solution</label>
                            <textarea name="java" value={formData.solutionCode.java} onChange={handleSolutionCodeChange} className="w-full p-2 border rounded mt-1 font-mono bg-gray-50" rows="6"></textarea>
                        </div>
                    </div>
                </div>

                <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors">
                    Create Problem
                </button>
            </form>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h2 className="text-2xl font-bold mb-4">Existing Problems</h2>
          <div className="space-y-4">
            {problems.map(problem => (
              <div key={problem._id} className="border-b pb-4 flex flex-col md:flex-row justify-between md:items-center">
                <div>
                  <h3 className="text-xl font-semibold">{problem.name} <span className={`text-xs font-medium align-middle ml-2 px-2.5 py-0.5 rounded-full ${problem.difficulty === 'Easy' ? 'bg-green-100 text-green-800' : problem.difficulty === 'Medium' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>{problem.difficulty}</span></h3>
                  <p className="text-gray-600 mt-2">{problem.statement}</p>
                </div>
                <div className="mt-4 md:mt-0 md:ml-4 flex-shrink-0">
                  <Link to={`/problems/${problem._id}/edit`} className="bg-yellow-400 text-white px-3 py-1 rounded mr-2 hover:bg-yellow-500 transition-colors text-sm">
                    Edit
                  </Link>
                  <button onClick={() => openTestCasesModal(problem._id)} className="bg-indigo-500 text-white px-3 py-1 rounded mr-2 hover:bg-indigo-600 transition-colors text-sm">Test Cases</button>
                  <button onClick={() => handleDelete(problem._id)} className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700 transition-colors text-sm">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {isModalOpen && <ManageTestCasesModal problemId={selectedProblemId} onClose={closeTestCasesModal} />}
    </>
  );
};

export default AdminDashboard;