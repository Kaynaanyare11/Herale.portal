import React, { useState, useEffect } from 'react';
import { 
  Shield, Users, DollarSign, CreditCard, FileText, 
  LogOut, Plus, Search, CheckCircle, AlertCircle, 
  X, Printer, Lock, Server, Database, QrCode, UserPlus, KeyRound, Menu
} from 'lucide-react';

// --- Configuration ---
const DEFAULT_API = `${import.meta.env.VITE_APP_API_URL}`;

// --- Utils ---
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
};

const apiCall = async (url, options, useMock, mockData) => {
  if (useMock) {
    return new Promise(resolve => setTimeout(() => resolve(mockData), 400));
  }
  const res = await fetch(url, options);
  if (!res.ok) {
    const errData = await res.json();
    throw new Error(errData.message || 'Server error');
  }
  return res.json();
};

// --- Main App Component ---
export default function App() {
  const [user, setUser] = useState(null);
  const [apiBase, setApiBase] = useState(DEFAULT_API);
  const [useMock, setUseMock] = useState(false); // DEFAULT TO LIVE CONNECTION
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

      {/* Config Overlay (No-Print) */}
      <div className="no-print">
        <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
          <button onClick={() => setShowConfig(!showConfig)} className="bg-slate-900 text-white p-3 rounded-full shadow-2xl hover:scale-110 transition-all border border-white/20"><Server size={20} /></button>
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
                <div className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                  <span className="text-xs font-semibold">Use Mock Mode</span>
                  <button onClick={() => setUseMock(!useMock)} className={`w-10 h-5 rounded-full relative transition-colors ${useMock ? 'bg-blue-600' : 'bg-slate-300'}`}>
                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${useMock ? 'left-6' : 'left-1'}`} />
                  </button>
                </div>
                <button onClick={() => setShowConfig(false)} className="w-full bg-slate-900 text-white py-2 rounded-lg text-xs font-bold">Save</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {!user ? (
        <Login onLogin={setUser} apiBase={apiBase} useMock={useMock} />
      ) : user.role === 'admin' ? (
        <AdminDashboard onLogout={handleLogout} apiBase={apiBase} useMock={useMock} />
      ) : (
        <StudentPortal student={user} onLogout={handleLogout} />
      )}
    </div>
  );
}

const Login = ({ onLogin, apiBase, useMock }) => {
  const [role, setRole] = useState('student'); 
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [setupMode, setSetupMode] = useState(false);
  const [setupStudentId, setSetupStudentId] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await apiCall(`${apiBase}/login`, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ id, password, role }) 
      }, useMock, { 
        success: true, 
        user: { role: 'student', studentId: '1001', fullName: 'Mock Student', balance: 0 } 
      });

      if (data.needsSetup) {
        setSetupMode(true);
        setSetupStudentId(data.student._id);
      } else if (data.user) {
        onLogin(data.user);
      }
    } catch (err) { 
      setError(err.message || 'Login failed'); 
    } finally { 
      setLoading(false); 
    }
  };

  const handleSetup = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiCall(`${apiBase}/students/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firestoreId: setupStudentId, password: newPassword })
      }, useMock, { success: true });
      
      setSetupMode(false);
      setError('Password set successfully! Please login.');
      setPassword('');
    } catch (err) {
      setError('Setup failed');
    } finally {
      setLoading(false);
    }
  };

  if (setupMode) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white p-6 md:p-8 rounded-2xl shadow-2xl w-full max-w-md border border-blue-100">
          <div className="text-center mb-8">
            <div className="inline-flex p-3 bg-blue-50 rounded-2xl mb-4 text-blue-600"><KeyRound size={40} /></div>
            <h1 className="text-2xl font-bold">Set Your Password</h1>
            <p className="text-slate-500 text-sm mt-2">First-time login detected. Create a secure password for your account.</p>
          </div>
          <form onSubmit={handleSetup} className="space-y-4">
            <input 
              type="password" 
              className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20" 
              placeholder="New Password" 
              value={newPassword} 
              onChange={e => setNewPassword(e.target.value)} 
              required 
              minLength={6}
            />
            <button disabled={loading} className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-blue-100">
              {loading ? 'Processing...' : 'Save Password'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="bg-white p-6 md:p-8 rounded-2xl shadow-2xl w-full max-w-md border border-slate-100">
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-blue-50 rounded-2xl mb-4 text-blue-600"><Shield size={40} /></div>
          <h1 className="text-2xl font-bold">School Portal</h1>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
          <button className={`flex-1 py-2 rounded-lg text-sm transition-all ${role === 'student' ? 'bg-white shadow text-blue-600 font-bold' : 'text-slate-400'}`} onClick={() => setRole('student')}>Student</button>
          <button className={`flex-1 py-2 rounded-lg text-sm transition-all ${role === 'admin' ? 'bg-white shadow text-blue-600 font-bold' : 'text-slate-400'}`} onClick={() => setRole('admin')}>Admin</button>
        </div>
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-slate-400 ml-1 tracking-widest">Identification</label>
            <input className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:border-blue-500 transition-colors" placeholder={role === 'admin' ? "Username" : "Student ID"} value={id} onChange={e => setId(e.target.value)} required />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-slate-400 ml-1 tracking-widest">Security Code</label>
            <input className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:border-blue-500 transition-colors" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          {error && <div className="p-3 bg-red-50 text-red-600 text-xs rounded-lg border border-red-100 flex items-center gap-2 animate-pulse"><AlertCircle size={14}/> {error}</div>}
          <button disabled={loading} className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 active:scale-[0.98] transition-all">
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
};

const AdminDashboard = ({ onLogout, apiBase, useMock }) => {
  const [students, setStudents] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [formData, setFormData] = useState({ fullName: '', phone: '', parentPhone: '', monthlyFee: 10 });
  const [loading, setLoading] = useState(true);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const data = await apiCall(`${apiBase}/students`, {}, useMock, []);
      setStudents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStudents(); }, [useMock]);

  const handlePay = async (id) => {
    try {
      await apiCall(`${apiBase}/students/${id}/pay`, { method: 'PATCH' }, useMock, {});
      fetchStudents();
    } catch (err) {
      alert("Payment failed: " + err.message);
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    try {
      const studentPayload = {
        ...formData,
        balance: formData.monthlyFee,
        paymentStatus: 'Pending',
        examinationAccess: false
      };

      await apiCall(`${apiBase}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentPayload)
      }, useMock, {});
      
      setShowAddModal(false);
      setFormData({ fullName: '', phone: '', parentPhone: '', monthlyFee: 100 });
      fetchStudents();
    } catch (err) {
      alert("Error adding student: " + err.message);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 relative overflow-hidden">
      {/* Sidebar - Desktop */}
      <aside className="w-64 bg-slate-900 text-white p-6 hidden lg:flex flex-col">
        <h2 className="text-xl font-bold mb-10 flex items-center gap-2"><Shield /> Dashboard</h2>
        <nav className="space-y-2"><div className="bg-blue-600 p-3 rounded-xl flex items-center gap-3"><Users size={18}/> Students</div></nav>
        <button onClick={onLogout} className="mt-auto flex items-center gap-2 text-slate-400 hover:text-white transition-colors"><LogOut size={16}/> Sign Out</button>
      </aside>

      {/* Mobile Drawer */}
      <div className={`fixed inset-0 bg-slate-900/60 z-[60] transition-opacity lg:hidden ${isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} onClick={() => setIsSidebarOpen(false)}>
        <aside className={`w-64 bg-slate-900 h-full p-6 text-white transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`} onClick={e => e.stopPropagation()}>
          <h2 className="text-xl font-bold mb-10 flex items-center gap-2"><Shield /> Dashboard</h2>
          <nav className="space-y-2"><div className="bg-blue-600 p-3 rounded-xl flex items-center gap-3"><Users size={18}/> Students</div></nav>
          <button onClick={onLogout} className="mt-10 flex items-center gap-2 text-slate-400 hover:text-white transition-colors"><LogOut size={16}/> Sign Out</button>
        </aside>
      </div>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b p-4 flex justify-between items-center lg:hidden">
          <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-slate-100 rounded-lg"><Menu /></button>
          <h1 className="font-bold">Admin Panel</h1>
          <div className="w-10"></div>
        </header>

        <div className="flex-1 p-4 md:p-8 overflow-auto">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <h1 className="text-2xl md:text-3xl font-bold">Registered Students</h1>
            <button onClick={() => setShowAddModal(true)} className="w-full sm:w-auto bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold flex justify-center items-center gap-2 shadow-lg hover:bg-blue-700"><UserPlus size={18} /> Add Student</button>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
              <p>Loading records...</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[600px]">
                  <thead className="bg-slate-50 border-b text-[10px] uppercase font-bold text-slate-400">
                    <tr><th className="p-5">ID</th><th className="p-5">Student Details</th><th className="p-5">Contact</th><th className="p-5">Balance</th><th className="p-5 text-right">Action</th></tr>
                  </thead>
                  <tbody className="divide-y">
                    {students.map(s => (
                      <tr key={s._id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-5 font-mono text-xs text-blue-600 font-bold">#{s.studentId}</td>
                        <td className="p-5">
                          <p className="font-bold">{s.fullName}</p>
                          <p className="text-[10px] text-slate-400">Parent: {s.parentPhone}</p>
                        </td>
                        <td className="p-5 text-xs text-slate-500 font-medium">{s.phone}</td>
                        <td className={`p-5 font-bold ${s.balance > 0 ? 'text-red-500' : 'text-emerald-600'}`}>{formatCurrency(s.balance)}</td>
                        <td className="p-5 text-right">
                          {s.balance > 0 ? (
                            <button onClick={() => handlePay(s._id)} className="bg-emerald-50 text-emerald-600 px-4 py-1.5 rounded-lg font-bold text-xs hover:bg-emerald-100 border border-emerald-100 whitespace-nowrap">Clear Fees</button>
                          ) : (
                            <span className="text-emerald-500 flex items-center gap-1 justify-end font-bold text-xs"><CheckCircle size={14}/> Paid</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-2xl md:rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in duration-200 my-auto">
            <div className="p-4 md:p-6 border-b flex justify-between items-center bg-slate-50">
              <h2 className="text-lg md:text-xl font-bold flex items-center gap-2"><UserPlus className="text-blue-600"/> New Registration</h2>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X size={20}/></button>
            </div>
            <form onSubmit={handleAddStudent} className="p-4 md:p-8 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Full Name</label>
                <input required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none" placeholder="Abdi Ali Ambad" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Phone</label>
                  <input required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none" placeholder="000-0000" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Parent Phone</label>
                  <input required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none" placeholder="000-0000" value={formData.parentPhone} onChange={e => setFormData({...formData, parentPhone: e.target.value})} />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Monthly Fee Amount</label>
                <input required type="number" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none" value={formData.monthlyFee} onChange={e => setFormData({...formData, monthlyFee: parseFloat(e.target.value)})} />
              </div>
              <button type="submit" className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold shadow-lg hover:bg-blue-700 transition-all mt-4">Save Student Record</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const StudentPortal = ({ student, onLogout }) => {
  const qrData = `VERIFIED: ${student.fullName} | ID: ${student.studentId} | STATUS: CLEARED | VERIFICATION: ${student._id}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(qrData)}`;

  return (
    <div className="min-h-screen p-4 md:p-12 overflow-x-hidden">
      <div className="no-print max-w-2xl mx-auto space-y-6 md:space-y-8">
        <div className="bg-slate-900 text-white p-6 md:p-8 rounded-[1.5rem] md:rounded-[2.5rem] flex flex-row justify-between items-center shadow-2xl">
          <div className="min-w-0">
            <h2 className="text-lg md:text-2xl font-bold truncate">{student.fullName}</h2>
            <p className="opacity-40 text-xs font-mono tracking-widest uppercase">ID: {student.studentId}</p>
          </div>
          <button onClick={onLogout} className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl transition-colors shrink-0"><LogOut size={20} /></button>
        </div>

        {student.balance <= 0 ? (
          <div className="bg-gradient-to-br from-emerald-600 to-teal-700 p-6 md:p-8 rounded-[1.5rem] md:rounded-[2.5rem] text-white shadow-xl shadow-emerald-100 flex items-center justify-between">
            <div className="space-y-2">
              <h3 className="text-lg md:text-xl font-bold">Exam Permit Active</h3>
              <p className="text-xs md:text-sm opacity-90 max-w-[280px]">All payments cleared. You are authorized to sit for examinations.</p>
            </div>
            <div className="bg-white/20 p-3 md:p-4 rounded-full shrink-0 ml-4"><CheckCircle size={24} className="md:w-8 md:h-8" /></div>
          </div>
        ) : (
          <div className="bg-gradient-to-br from-red-500 to-rose-700 p-6 md:p-8 rounded-[1.5rem] md:rounded-[2.5rem] text-white shadow-xl shadow-red-100 flex items-center justify-between">
            <div className="space-y-2">
              <h3 className="text-lg md:text-xl font-bold">Permit Blocked</h3>
              <p className="text-xs md:text-sm opacity-90 max-w-[280px]">Outstanding fees detected. Please contact the registrar office.</p>
            </div>
            <div className="bg-white/20 p-3 md:p-4 rounded-full shrink-0 ml-4"><Lock size={24} className="md:w-8 md:h-8" /></div>
          </div>
        )}

        <div className="bg-white p-6 md:p-10 rounded-[1.5rem] md:rounded-[2.5rem] shadow-sm border border-slate-200">
          <p className="text-[10px] md:text-xs font-bold uppercase text-slate-400 tracking-widest mb-2">Financial Standing</p>
          <div className="flex items-baseline gap-2 mb-8 md:mb-10 flex-wrap">
            <p className={`text-4xl md:text-6xl font-black ${student.balance > 0 ? 'text-red-500' : 'text-emerald-600'}`}>{formatCurrency(student.balance)}</p>
            <span className="text-slate-400 font-bold uppercase text-[10px] md:text-xs">Due</span>
          </div>

          <button 
            disabled={student.balance > 0} 
            onClick={() => window.print()}
            className={`w-full py-4 md:py-5 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all ${student.balance <= 0 ? 'bg-slate-900 text-white hover:bg-black shadow-xl active:scale-95' : 'bg-slate-100 text-slate-300 cursor-not-allowed border-2 border-dashed border-slate-200'}`}
          >
            <Printer size={18} /> <span className="text-sm md:text-base">Generate Examination Slip</span>
          </button>
        </div>
      </div>

      {/* --- PRINTABLE CARD OVERLAY --- */}
      <div className="printable-card hidden print:block bg-white text-black">
        <div className="border-[8px] border-black p-10 h-full flex flex-col font-serif">
          <div className="text-center border-b-[4px] border-black pb-8 mb-10">
            <h1 className="text-5xl font-black uppercase tracking-tighter mb-2">Herale Secondary School</h1>
            <p className="text-base font-bold tracking-[0.3em] uppercase">Examination Admission Permit</p>
          </div>

          <div className="flex justify-between mb-16">
            <div className="space-y-8">
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-500 mb-1">Student Candidate</p>
                <p className="text-3xl font-black uppercase tracking-tight">{student.fullName}</p>
              </div>
              <div className="grid grid-cols-2 gap-10">
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-500 mb-1">Register ID</p>
                  <p className="text-xl font-mono font-bold">#{student.studentId}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-500 mb-1">Status</p>
                  <p className="text-xl font-black bg-black text-white px-3 py-1 inline-block">CLEARED</p>
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-500 mb-1">Academic Session</p>
                <p className="font-bold text-xl">2025/2026 Examination Phase</p>
              </div>
            </div>
            
            <div className="text-center border-[4px] border-black p-4 bg-white">
              <img src={qrUrl} alt="Security QR" className="w-44 h-44" />
              <p className="text-[8px] font-mono mt-2 font-bold tracking-widest">AUTHENTICITY TOKEN</p>
            </div>
          </div>

          <div className="bg-slate-50 p-8 border-2 border-black mb-10 rounded-xl">
            <h3 className="text-sm font-black uppercase mb-4 border-b-2 border-black pb-1 inline-block">Compliance & Entry Terms</h3>
            <ul className="text-xs space-y-2 list-disc pl-5 font-bold leading-tight uppercase">
              <li>Candidate must produce this original slip for every session.</li>
              <li>Calculators must be approved by the department head prior to entry.</li>
              <li>Mobile devices found in the exam hall will be confiscated immediately.</li>
              <li>Misconduct leads to automatic disqualification and suspension.</li>
            </ul>
          </div>

          <div className="mt-auto grid grid-cols-2 gap-20 pt-16 border-t-4 border-black">
            <div className="text-center">
              <div className="h-10 border-b-2 border-black mb-1 flex items-center justify-center italic opacity-40 text-xl font-bold">Digitally Authorized</div>
              <p className="text-[10px] font-black uppercase">Registrar of Exams</p>
            </div>
            <div className="text-center">
              <div className="h-10 border-b-2 border-black mb-1 flex items-center justify-center font-bold text-lg">{new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
              <p className="text-[10px] font-black uppercase">Date of Validation</p>
            </div>
          </div>
          
          <div className="mt-16 text-center pt-6 border-t border-slate-200">
            <p className="text-[9px] uppercase tracking-[0.4em] font-bold text-slate-400">
              SECURE SCHOOL MANAGEMENT SYSTEM • VERIFIED PAYMENT LEDGER • {student.studentId}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};





// import React, { useState, useEffect } from 'react';
// import { 
//   Shield, Users, LogOut, Plus, X, 
//   CheckCircle, AlertCircle, Printer, Lock, 
//   Server, Database, UserPlus, KeyRound, 
//   Trash2, Phone, History, User, DollarSign, Wallet
// } from 'lucide-react';

// const DEFAULT_API = 'http://localhost:5000/api';

// const formatCurrency = (amount) => {
//   return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount || 0);
// };

// const apiCall = async (url, options) => {
//   const res = await fetch(url, {
//     ...options,
//     headers: { 'Content-Type': 'application/json', ...options.headers }
//   });
//   if (!res.ok) {
//     const data = await res.json();
//     throw new Error(data.message || 'Server error');
//   }
//   return res.json();
// };

// export default function App() {
//   const [user, setUser] = useState(null);
//   const [apiBase, setApiBase] = useState(DEFAULT_API);
//   const [showConfig, setShowConfig] = useState(false);

//   return (
//     <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
//       <style>{`
//         @media print {
//           body * { visibility: hidden; }
//           .printable-card, .printable-card * { visibility: visible; }
//           .printable-card { position: fixed; left: 0; top: 0; width: 100%; height: 100%; margin: 0; padding: 2cm; background: white !important; color: black !important; }
//           .no-print { display: none !important; }
//         }
//       `}</style>

//       <div className="no-print">
//         <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
//           <button onClick={() => setShowConfig(!showConfig)} className="bg-slate-900 text-white p-3 rounded-full shadow-2xl border border-white/20"><Server size={20} /></button>
//           {showConfig && (
//             <div className="absolute bottom-16 right-0 bg-white p-5 rounded-2xl shadow-2xl border border-slate-200 w-72">
//               <h4 className="text-sm font-bold mb-3 flex items-center gap-2"><Database size={16} /> Connection</h4>
//               <input className="w-full p-2 border rounded text-xs mb-4" value={apiBase} onChange={(e) => setApiBase(e.target.value)} />
//               <button onClick={() => setShowConfig(false)} className="w-full bg-slate-900 text-white py-2 rounded-lg text-xs font-bold">Save</button>
//             </div>
//           )}
//         </div>
//       </div>

//       {!user ? (
//         <Login onLogin={setUser} apiBase={apiBase} />
//       ) : user.role === 'admin' ? (
//         <AdminDashboard onLogout={() => setUser(null)} apiBase={apiBase} />
//       ) : (
//         <StudentPortal student={user} onLogout={() => setUser(null)} apiBase={apiBase} />
//       )}
//     </div>
//   );
// }

// const Login = ({ onLogin, apiBase }) => {
//   const [role, setRole] = useState('student'); 
//   const [id, setId] = useState('');
//   const [password, setPassword] = useState('');
//   const [error, setError] = useState('');
//   const [setupMode, setSetupMode] = useState(false);
//   const [setupId, setSetupId] = useState(null);

//   const handleLogin = async (e) => {
//     e.preventDefault();
//     setError('');
//     try {
//       const data = await apiCall(`${apiBase}/login`, { 
//         method: 'POST', 
//         body: JSON.stringify({ id, password, role }) 
//       });
//       if (data.needsSetup) { setSetupMode(true); setSetupId(data.student._id); }
//       else onLogin(data.user);
//     } catch (err) { setError(err.message); }
//   };

//   if (setupMode) {
//     return (
//       <div className="min-h-screen flex items-center justify-center p-4">
//         <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md border">
//           <h2 className="text-2xl font-bold mb-6 text-center">Set Password</h2>
//           <form onSubmit={async (e) => {
//             e.preventDefault();
//             await apiCall(`${apiBase}/students/setup`, { method: 'POST', body: JSON.stringify({ firestoreId: setupId, password })});
//             setSetupMode(false); setError('Password saved! Login now.');
//           }} className="space-y-4">
//             <input className="w-full px-4 py-3 border rounded-xl outline-none" type="password" placeholder="New Password" onChange={e => setPassword(e.target.value)} required minLength={6} />
//             <button className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-bold">Save & Continue</button>
//           </form>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="min-h-screen flex items-center justify-center p-4">
//       <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md border">
//         <div className="text-center mb-8"><Shield className="mx-auto text-blue-600 mb-2" size={40} /><h1 className="text-2xl font-bold">School Portal</h1></div>
//         <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
//           <button className={`flex-1 py-2 rounded-lg text-sm transition-all ${role === 'student' ? 'bg-white shadow text-blue-600 font-bold' : 'text-slate-400'}`} onClick={() => setRole('student')}>Student</button>
//           <button className={`flex-1 py-2 rounded-lg text-sm transition-all ${role === 'admin' ? 'bg-white shadow text-blue-600 font-bold' : 'text-slate-400'}`} onClick={() => setRole('admin')}>Admin</button>
//         </div>
//         <form onSubmit={handleLogin} className="space-y-4">
//           <input className="w-full px-4 py-3 border rounded-xl outline-none" placeholder={role === 'admin' ? "Admin User" : "Student ID"} value={id} onChange={e => setId(e.target.value)} required />
//           <input className="w-full px-4 py-3 border rounded-xl outline-none" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
//           {error && <div className="text-red-500 text-xs text-center font-bold">{error}</div>}
//           <button className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-bold">Sign In</button>
//         </form>
//       </div>
//     </div>
//   );
// };

// const AdminDashboard = ({ onLogout, apiBase }) => {
//   const [students, setStudents] = useState([]);
//   const [showAdd, setShowAdd] = useState(false);
//   const [historyModal, setHistoryModal] = useState(null);
//   const [chargeModal, setChargeModal] = useState(null);
//   const [formData, setFormData] = useState({ fullName: '', phone: '', parentPhone: '', monthlyFee: 0 });

//   const fetchStudents = async () => {
//     try {
//       const data = await apiCall(`${apiBase}/students`, { method: 'GET' });
//       setStudents(data);
//     } catch (e) { console.error(e); }
//   };

//   useEffect(() => { fetchStudents(); }, []);

//   const handlePay = async (id) => {
//     const input = document.getElementById(`pay-input-${id}`);
//     const amount = input.value;
//     if (!amount || amount <= 0) return;
//     try {
//       await apiCall(`${apiBase}/students/${id}/pay`, { method: 'PATCH', body: JSON.stringify({ amount, note: 'Partial Payment' }) });
//       input.value = '';
//       fetchStudents();
//     } catch (e) { alert(e.message); }
//   };

//   const handleAddCharge = async (e) => {
//     e.preventDefault();
//     const amount = e.target.amount.value;
//     const note = e.target.note.value;
//     try {
//       await apiCall(`${apiBase}/students/${chargeModal._id}/charge`, { method: 'PATCH', body: JSON.stringify({ amount, note }) });
//       setChargeModal(null);
//       fetchStudents();
//     } catch (e) { alert(e.message); }
//   };

//   const handleDelete = async (id) => {
//     if (!window.confirm("Delete this student permanently?")) return;
//     try {
//       await apiCall(`${apiBase}/students/${id}`, { method: 'DELETE' });
//       fetchStudents();
//     } catch (e) { alert(e.message); }
//   };

//   return (
//     <div className="flex h-screen bg-slate-50">
//       <aside className="w-64 bg-slate-900 text-white p-6 hidden lg:flex flex-col">
//         <h2 className="text-xl font-bold mb-10 flex items-center gap-2 font-mono"><Shield /> ADMIN</h2>
//         <div className="bg-blue-600 p-3 rounded-xl flex items-center gap-3 shadow-lg shadow-blue-500/20"><Users size={18}/> Student Ledger</div>
//         <button onClick={onLogout} className="mt-auto flex items-center gap-2 text-slate-400 hover:text-white"><LogOut size={16}/> Logout</button>
//       </aside>

//       <main className="flex-1 p-8 overflow-auto">
//         <div className="flex justify-between items-center mb-8">
//           <div>
//             <h1 className="text-2xl font-bold">Student Management</h1>
//             <p className="text-slate-400 text-xs">Flexible Fee & Payment Tracking</p>
//           </div>
//           <button onClick={() => setShowAdd(true)} className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold flex gap-2 shadow-lg active:scale-95 transition-all"><UserPlus size={18} /> Add Student</button>
//         </div>

//         <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
//           <table className="w-full text-left">
//             <thead className="bg-slate-50 border-b text-[10px] uppercase font-bold text-slate-400">
//               <tr>
//                 <th className="p-5">Student / ID</th>
//                 <th className="p-5">Contact</th>
//                 <th className="p-5">Balance Due</th>
//                 <th className="p-5">Quick Pay</th>
//                 <th className="p-5 text-right">Actions</th>
//               </tr>
//             </thead>
//             <tbody className="divide-y">
//               {students.map(s => (
//                 <tr key={s._id} className="hover:bg-slate-50 transition-colors text-sm">
//                   <td className="p-5">
//                     <div className="font-bold">{s.fullName}</div>
//                     <div className="text-[10px] text-blue-500 font-mono tracking-tighter uppercase">ID: {s.studentId}</div>
//                   </td>
//                   <td className="p-5 space-y-1">
//                     <div className="flex items-center gap-2 text-xs text-slate-600 font-medium"><Phone size={12} className="text-slate-400"/> {s.phone}</div>
//                     <div className="flex items-center gap-2 text-[10px] text-slate-400 italic"><User size={10}/> Parent: {s.parentPhone}</div>
//                   </td>
//                   <td className={`p-5 font-black text-lg ${s.balance > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
//                     {formatCurrency(s.balance)}
//                   </td>
//                   <td className="p-5">
//                     <div className="flex gap-2">
//                       <div className="relative">
//                         <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 text-[10px]">$</span>
//                         <input type="number" id={`pay-input-${s._id}`} className="w-24 pl-5 p-2 border rounded-lg text-xs outline-blue-500" placeholder="0.00" />
//                       </div>
//                       <button onClick={() => handlePay(s._id)} className="bg-emerald-600 text-white px-3 py-2 rounded-lg text-[10px] font-bold shadow-sm hover:bg-emerald-700">Pay</button>
//                     </div>
//                   </td>
//                   <td className="p-5 text-right flex justify-end gap-1">
//                     <button onClick={() => setChargeModal(s)} title="Add Charge" className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg"><Wallet size={18}/></button>
//                     <button onClick={() => setHistoryModal(s)} title="View History" className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"><History size={18}/></button>
//                     <button onClick={() => handleDelete(s._id)} title="Delete" className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 size={18}/></button>
//                   </td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </div>
//       </main>

//       {/* History Modal */}
//       {historyModal && (
//         <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
//           <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl animate-in zoom-in duration-200">
//             <div className="flex justify-between items-center mb-6 border-b pb-4">
//               <h2 className="font-bold text-lg">{historyModal.fullName}'s Statement</h2>
//               <button onClick={() => setHistoryModal(null)} className="p-2 hover:bg-slate-100 rounded-full"><X size={20}/></button>
//             </div>
//             <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
//               {historyModal.history?.slice().reverse().map((h, i) => (
//                 <div key={i} className="flex justify-between items-center p-4 bg-slate-50 rounded-xl border border-slate-100">
//                   <div className="flex flex-col">
//                     <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{new Date(h.date).toLocaleDateString()}</span>
//                     <span className="text-xs font-bold text-slate-600">{h.note}</span>
//                   </div>
//                   <div className="text-right">
//                     <span className={`font-black text-sm ${h.type === 'Payment' ? 'text-emerald-600' : 'text-red-500'}`}>
//                       {h.type === 'Payment' ? '-' : '+'}{formatCurrency(h.amount)}
//                     </span>
//                     <div className="text-[8px] uppercase font-bold text-slate-400">{h.type}</div>
//                   </div>
//                 </div>
//               ))}
//             </div>
//           </div>
//         </div>
//       )}

//       {/* Add Charge Modal */}
//       {chargeModal && (
//         <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
//           <form onSubmit={handleAddCharge} className="bg-white w-full max-w-sm rounded-2xl p-6 shadow-2xl animate-in fade-in duration-200">
//             <h2 className="font-bold text-lg mb-4">Add Extra Charge</h2>
//             <div className="space-y-4">
//               <div className="space-y-1">
//                 <label className="text-[10px] font-bold text-slate-400 uppercase">Amount to add ($)</label>
//                 <input name="amount" required type="number" step="0.01" className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20" placeholder="e.g. 50.00" />
//               </div>
//               <div className="space-y-1">
//                 <label className="text-[10px] font-bold text-slate-400 uppercase">Reason / Note</label>
//                 <input name="note" required className="w-full p-3 border rounded-xl outline-none" placeholder="e.g. New Month Fee or Exam Fee" />
//               </div>
//               <div className="flex gap-3 pt-4">
//                 <button type="button" onClick={() => setChargeModal(null)} className="flex-1 py-3 text-slate-400 font-bold">Cancel</button>
//                 <button type="submit" className="flex-1 bg-slate-900 text-white py-3 rounded-xl font-bold">Add Charge</button>
//               </div>
//             </div>
//           </form>
//         </div>
//       )}

//       {/* Add Student Modal */}
//       {showAdd && (
//         <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
//           <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl p-8 space-y-4 animate-in zoom-in duration-300">
//             <h2 className="text-xl font-bold border-b pb-4 mb-4">Register New Student</h2>
//             <div className="space-y-3">
//               <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Full Name</label><input required className="w-full p-3 bg-slate-50 border rounded-xl outline-none" placeholder="e.g. Abdi Mohamed" onChange={e => setFormData({...formData, fullName: e.target.value})} /></div>
//               <div className="grid grid-cols-2 gap-4">
//                 <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Student Phone</label><input required className="w-full p-3 bg-slate-50 border rounded-xl outline-none" placeholder="000-000-000" onChange={e => setFormData({...formData, phone: e.target.value})} /></div>
//                 <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Parent Phone</label><input required className="w-full p-3 bg-slate-50 border rounded-xl outline-none" placeholder="000-000-000" onChange={e => setFormData({...formData, parentPhone: e.target.value})} /></div>
//               </div>
//               <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Initial Fee / Month Fee</label><input required type="number" className="w-full p-3 bg-slate-50 border rounded-xl outline-none" placeholder="0.00" onChange={e => setFormData({...formData, monthlyFee: e.target.value})} /></div>
//             </div>
//             <div className="flex gap-4 pt-6">
//               <button onClick={() => setShowAdd(false)} className="flex-1 py-3 text-slate-400 font-bold">Cancel</button>
//               <button onClick={async () => {
//                 await apiCall(`${apiBase}/students`, { method: 'POST', body: JSON.stringify(formData)});
//                 setShowAdd(false); fetchStudents();
//               }} className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold shadow-lg">Save Student</button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// };

// const StudentPortal = ({ student, onLogout, apiBase }) => {
//   const [data, setData] = useState(student);
  
//   useEffect(() => {
//     apiCall(`${apiBase}/students`).then(list => {
//       const me = list.find(s => s.studentId === student.studentId);
//       if (me) setData(me);
//     });
//   }, []);

//   const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`VERIFIED: ${data.fullName} ID: ${data.studentId}`)}`;

//   return (
//     <div className="min-h-screen p-8 max-w-2xl mx-auto space-y-8">
//       <div className="bg-slate-900 text-white p-8 rounded-[2rem] flex justify-between items-center shadow-2xl no-print">
//         <div className="min-w-0"><h2 className="text-2xl font-bold truncate">{data.fullName}</h2><p className="opacity-40 text-xs font-mono tracking-widest uppercase">ID: {data.studentId}</p></div>
//         <button onClick={onLogout} className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl transition-all"><LogOut size={20} /></button>
//       </div>

//       <div className="no-print space-y-6">
//         <div className="grid grid-cols-2 gap-4">
//            <div className="bg-white p-6 rounded-3xl border shadow-sm">
//              <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Current Balance</p>
//              <p className={`text-3xl font-black ${data.balance > 0 ? 'text-red-500' : 'text-emerald-600'}`}>{formatCurrency(data.balance)}</p>
//            </div>
//            <div className="bg-white p-6 rounded-3xl border shadow-sm flex flex-col justify-center">
//              <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Permit Status</p>
//              <p className={`font-bold ${data.balance <= 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
//                {data.balance <= 0 ? '✓ Ready for Exams' : '⚠ Fees Pending'}
//              </p>
//            </div>
//         </div>

//         <div className="bg-white p-8 rounded-[2rem] shadow-sm border">
//           <h3 className="text-sm font-bold mb-4 flex items-center gap-2"><History size={16}/> Payment History</h3>
//           <div className="space-y-2 max-h-48 overflow-y-auto">
//             {data.history?.slice().reverse().map((h, i) => (
//               <div key={i} className="flex justify-between items-center text-sm p-3 bg-slate-50 rounded-xl border">
//                 <div>
//                    <p className="font-bold text-slate-700">{h.note}</p>
//                    <p className="text-[10px] text-slate-400">{new Date(h.date).toLocaleDateString()}</p>
//                 </div>
//                 <p className={`font-black ${h.type === 'Payment' ? 'text-emerald-600' : 'text-red-500'}`}>
//                   {h.type === 'Payment' ? '-' : '+'}{formatCurrency(h.amount)}
//                 </p>
//               </div>
//             ))}
//           </div>
//           <button disabled={data.balance > 0} onClick={() => window.print()} className={`w-full py-5 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all mt-6 ${data.balance <= 0 ? 'bg-black text-white hover:bg-slate-800' : 'bg-slate-100 text-slate-300 cursor-not-allowed border-dashed border-2'}`}>
//             <Printer size={18} /> Print Examination Slip
//           </button>
//         </div>
//       </div>

//       {/* Printing Version */}
//       <div className="printable-card hidden print:block bg-white text-black">
//         <div className="border-[8px] border-black p-12 flex flex-col h-full font-serif">
//           <div className="text-center border-b-[4px] border-black pb-8 mb-12">
//             <h1 className="text-4xl font-black uppercase mb-1">Herale Secondary School</h1>
//             <p className="text-sm font-bold tracking-widest uppercase">Official Exam Admission Permit</p>
//           </div>
//           <div className="flex justify-between items-start mb-16">
//             <div className="space-y-8">
//               <div><p className="text-[10px] uppercase font-bold text-slate-500">Candidate Name</p><p className="text-2xl font-black uppercase tracking-tight">{data.fullName}</p></div>
//               <div><p className="text-[10px] uppercase font-bold text-slate-500">Student ID</p><p className="text-xl font-mono font-bold">#{data.studentId}</p></div>
//               <div><p className="text-[10px] uppercase font-bold text-slate-500">Status</p><p className="text-xl font-black bg-black text-white px-3 py-1 inline-block">CLEARED</p></div>
//             </div>
//             <div className="border-[4px] border-black p-3 bg-white"><img src={qrUrl} alt="QR" className="w-32 h-32" /></div>
//           </div>
//           <div className="mt-auto pt-10 border-t-2 border-slate-100 text-center">
//              <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-slate-400">Secure School System • Verified Ledger ID: {data._id}</p>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };





