import React, { useState, useEffect } from 'react';
import { 
  Shield, Users, DollarSign, CreditCard, FileText, 
  LogOut, Plus, Search, CheckCircle, AlertCircle, 
  X, Printer, Lock, Server, Database, QrCode, UserPlus, KeyRound, Menu, Trash2, History, Wallet
} from 'lucide-react';

// --- Configuration ---
// Accessing environment variables safely for the build environment
const getApiUrl = () => {
  try {
    // Attempt to get the URL from the environment
    const url = import.meta.env.VITE_APP_API_URL;
    if (url && url !== 'undefined') {
      return url.endsWith('/') ? url.slice(0, -1) : url;
    }
  } catch (e) {
    console.warn("Environment variable access failed, using default.");
  }
  return 'https://school-portal-db.vercel.app'; // Default fallback
};

const DEFAULT_API = getApiUrl();

// --- Utils ---
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount || 0);
};

const apiCall = async (url, options = {}) => {
  // Ensure the URL is valid and doesn't contain "undefined"
  const cleanUrl = url.replace('/undefined/', '/');
  
  try {
    const res = await fetch(cleanUrl, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    });

    const contentType = res.headers.get("content-type");
    if (!contentType || !contentType.includes("application/json")) {
      const text = await res.text();
      console.error("Non-JSON response received:", text);
      throw new Error("Server error: Check if the backend API is awake and the URL is correct.");
    }

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Server error');
    return data;
  } catch (err) {
    console.error("Fetch Error:", err);
    throw err;
  }
};

// --- Main App Component ---
export default function App() {
  const [user, setUser] = useState(null);
  const [apiBase, setApiBase] = useState(DEFAULT_API);
  const [showConfig, setShowConfig] = useState(false);

  const handleLogout = () => setUser(null);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 overflow-x-hidden">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .printable-card, .printable-card * { visibility: visible; }
          .printable-card { 
            position: fixed; left: 0; top: 0; width: 100%; height: 100%;
            margin: 0; padding: 2cm; background: white !important; color: black !important;
          }
          .no-print { display: none !important; }
          @page { size: A4; margin: 0; }
        }
      `}</style>

      <div className="no-print">
        <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
          <button onClick={() => setShowConfig(!showConfig)} className="bg-slate-900 text-white p-3 rounded-full shadow-2xl border border-white/20"><Server size={20} /></button>
          {showConfig && (
            <div className="absolute bottom-16 right-0 bg-white p-5 rounded-2xl shadow-2xl border border-slate-200 w-72 max-w-[calc(100vw-2rem)]">
              <h4 className="text-sm font-bold mb-3 flex items-center gap-2"><Database size={16} /> Connection Settings</h4>
              <div className="space-y-4">
                <input 
                  className="w-full p-2 border rounded text-xs" 
                  value={apiBase} 
                  onChange={(e) => setApiBase(e.target.value)} 
                  placeholder="API URL"
                />
                <button onClick={() => setShowConfig(false)} className="w-full bg-slate-900 text-white py-2 rounded-lg text-xs font-bold">Close</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {!user ? (
        <Login onLogin={setUser} apiBase={apiBase} />
      ) : user.role === 'admin' ? (
        <AdminDashboard onLogout={handleLogout} apiBase={apiBase} />
      ) : (
        <StudentPortal student={user} onLogout={handleLogout} apiBase={apiBase} />
      )}
    </div>
  );
}

const Login = ({ onLogin, apiBase }) => {
  const [role, setRole] = useState('student'); 
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await apiCall(`${apiBase}/api/login`, { 
        method: 'POST', 
        body: JSON.stringify({ id, password, role }) 
      });
      if (data.user) onLogin(data.user);
    } catch (err) { 
      setError(err.message || 'Login failed'); 
    } finally { 
      setLoading(false); 
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md border">
        <div className="text-center mb-8">
          <Shield size={40} className="mx-auto text-blue-600 mb-4" />
          <h1 className="text-2xl font-bold">School Portal</h1>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
          <button className={`flex-1 py-2 rounded-lg text-sm transition-all ${role === 'student' ? 'bg-white shadow text-blue-600 font-bold' : 'text-slate-400'}`} onClick={() => setRole('student')}>Student</button>
          <button className={`flex-1 py-2 rounded-lg text-sm transition-all ${role === 'admin' ? 'bg-white shadow text-blue-600 font-bold' : 'text-slate-400'}`} onClick={() => setRole('admin')}>Admin</button>
        </div>
        <form onSubmit={handleLogin} className="space-y-4">
          <input className="w-full px-4 py-3 border rounded-xl outline-none" placeholder={role === 'admin' ? "Admin Username" : "Student ID"} value={id} onChange={e => setId(e.target.value)} required />
          <input className="w-full px-4 py-3 border rounded-xl outline-none" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
          {error && <div className="p-3 bg-red-50 text-red-600 text-xs rounded-lg text-center font-bold">{error}</div>}
          <button disabled={loading} className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-bold">
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
};

const AdminDashboard = ({ onLogout, apiBase }) => {
  const [students, setStudents] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({ fullName: '', phone: '', parentPhone: '', monthlyFee: '' });
  const [loading, setLoading] = useState(true);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const data = await apiCall(`${apiBase}/api/students`);
      setStudents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStudents(); }, [apiBase]);

  const handlePay = async (id, amount) => {
    try {
      await apiCall(`${apiBase}/api/students/${id}/pay`, { 
        method: 'PATCH',
        body: JSON.stringify({ amount, note: 'Manual Payment' })
      });
      fetchStudents();
    } catch (err) {
      alert("Payment failed: " + err.message);
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    try {
      await apiCall(`${apiBase}/api/students`, {
        method: 'POST',
        body: JSON.stringify({
          ...formData,
          monthlyFee: parseFloat(formData.monthlyFee)
        })
      });
      setShowAddModal(false);
      setFormData({ fullName: '', phone: '', parentPhone: '', monthlyFee: '' });
      fetchStudents();
    } catch (err) {
      alert("Error adding student: " + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Permanently delete student?")) return;
    try {
      await apiCall(`${apiBase}/api/students/${id}`, { method: 'DELETE' });
      fetchStudents();
    } catch (err) { alert(err.message); }
  };

  return (
    <div className="flex h-screen bg-slate-50">
      <aside className="w-64 bg-slate-900 text-white p-6 hidden lg:flex flex-col">
        <h2 className="text-xl font-bold mb-10 flex items-center gap-2"><Shield /> Admin</h2>
        <div className="bg-blue-600 p-3 rounded-xl flex items-center gap-3"><Users size={18}/> Students</div>
        <button onClick={onLogout} className="mt-auto flex items-center gap-2 text-slate-400 hover:text-white transition-colors"><LogOut size={16}/> Logout</button>
      </aside>

      <main className="flex-1 p-8 overflow-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Records</h1>
          <button onClick={() => setShowAddModal(true)} className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold flex gap-2 shadow-lg"><UserPlus size={18} /> Add Student</button>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b text-[10px] uppercase font-bold text-slate-400">
              <tr>
                <th className="p-5">Student / ID</th>
                <th className="p-5">Balance</th>
                <th className="p-5">Payment</th>
                <th className="p-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {students.map(s => (
                <tr key={s._id} className="hover:bg-slate-50">
                  <td className="p-5">
                    <p className="font-bold">{s.fullName}</p>
                    <p className="text-[10px] text-blue-500 font-mono">ID: {s.studentId}</p>
                  </td>
                  <td className={`p-5 font-bold ${s.balance > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                    {formatCurrency(s.balance)}
                  </td>
                  <td className="p-5">
                    <div className="flex gap-2">
                      <input 
                        type="number" 
                        placeholder="Amt" 
                        className="w-20 p-2 border rounded text-xs"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handlePay(s._id, e.target.value);
                        }}
                      />
                    </div>
                  </td>
                  <td className="p-5 text-right space-x-2">
                    <button onClick={() => handleDelete(s._id)} className="text-red-400 hover:text-red-600 p-2"><Trash2 size={16}/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <div className="p-20 text-center text-slate-400">Loading...</div>}
        </div>
      </main>

      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl p-8 animate-in zoom-in">
            <h2 className="text-xl font-bold mb-6">Register Student</h2>
            <form onSubmit={handleAddStudent} className="space-y-4">
              <input required className="w-full p-3 bg-slate-50 border rounded-xl outline-none" placeholder="Full Name" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <input required className="w-full p-3 bg-slate-50 border rounded-xl outline-none" placeholder="Phone" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                <input required className="w-full p-3 bg-slate-50 border rounded-xl outline-none" placeholder="Parent Phone" value={formData.parentPhone} onChange={e => setFormData({...formData, parentPhone: e.target.value})} />
              </div>
              <input required type="number" className="w-full p-3 bg-slate-50 border rounded-xl outline-none" placeholder="Monthly Fee" value={formData.monthlyFee} onChange={e => setFormData({...formData, monthlyFee: e.target.value})} />
              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-3 text-slate-400 font-bold">Cancel</button>
                <button type="submit" className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold shadow-lg">Save Student</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const StudentPortal = ({ student, onLogout, apiBase }) => {
  const [currentStudent, setCurrentStudent] = useState(student);
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`VERIFIED: ${currentStudent.fullName} ID: ${currentStudent.studentId}`)}`;

  useEffect(() => {
    const refresh = async () => {
      try {
        const list = await apiCall(`${apiBase}/api/students`);
        const me = list.find(s => s.studentId === student.studentId);
        if (me) setCurrentStudent(me);
      } catch (e) { console.error(e); }
    };
    refresh();
  }, [apiBase, student.studentId]);

  return (
    <div className="min-h-screen p-4 md:p-12">
      <div className="max-w-2xl mx-auto space-y-8 no-print">
        <div className="bg-slate-900 text-white p-8 rounded-[2rem] flex justify-between items-center shadow-2xl">
          <div><h2 className="text-2xl font-bold">{currentStudent.fullName}</h2><p className="opacity-40 text-xs">ID: {currentStudent.studentId}</p></div>
          <button onClick={onLogout} className="p-3 bg-white/10 rounded-2xl"><LogOut size={20} /></button>
        </div>

        <div className="bg-white p-10 rounded-[2rem] shadow-sm border text-center">
          <p className="text-xs font-bold uppercase text-slate-400 mb-2">Current Balance</p>
          <p className={`text-6xl font-black mb-10 ${currentStudent.balance > 0 ? 'text-red-500' : 'text-emerald-600'}`}>{formatCurrency(currentStudent.balance)}</p>
          <button disabled={currentStudent.balance > 0} onClick={() => window.print()} className={`w-full py-5 rounded-2xl font-bold flex items-center justify-center gap-3 ${currentStudent.balance <= 0 ? 'bg-black text-white hover:scale-[1.02]' : 'bg-slate-100 text-slate-300 cursor-not-allowed'}`}>
            <Printer size={18} /> Print Admission Permit
          </button>
          {currentStudent.balance > 0 && <p className="text-xs text-red-500 mt-4 font-bold">Fees must be cleared for examination access.</p>}
        </div>
      </div>

      <div className="printable-card hidden print:block">
        <div className="border-[10px] border-black p-12 h-full flex flex-col font-serif">
          <h1 className="text-4xl font-black text-center uppercase border-b-4 border-black pb-4 mb-10">Admission Slip</h1>
          <div className="flex justify-between items-start">
            <div className="space-y-6">
              <p className="text-xl font-bold">Name: <span className="uppercase">{currentStudent.fullName}</span></p>
              <p className="text-xl font-bold">ID: {currentStudent.studentId}</p>
              <p className="text-xl font-bold">Status: <span className="bg-black text-white px-2">CLEARED</span></p>
            </div>
            <img src={qrUrl} alt="QR" className="w-40 h-40 border-4 border-black p-2" />
          </div>
          <div className="mt-auto pt-10 border-t-2 border-slate-200 text-center opacity-50">
            <p className="text-xs font-bold uppercase">Herale Secondary School Management System</p>
          </div>
        </div>
      </div>
    </div>
  );
};