
import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import RequestForm from './components/RequestForm';
import RequestList from './components/RequestList';
import AdminUserManagement from './components/AdminUserManagement';
import AdminApprovalDetail from './components/AdminApprovalDetail';
import UserProfile from './components/UserProfile';
import SecurityGate from './components/SecurityGate';
import MonthlySummary from './components/MonthlySummary';
import SystemSettings from './components/SystemSettings';
import Login from './components/Login';
import Toast, { ToastType } from './components/Toast';
import { lineService } from './services/lineService';
import { DeviceService } from './services/DeviceService';
import { UXContext } from './strategies/UXStrategy';
import { useStore } from './store/useStore';
import { realtimeService } from './services/RealtimeService';
import { RequestStatus } from './types';

type UserRole = 'employee' | 'admin' | 'security';

const MOCK_USER = {
  id: 'ADM-001',
  name: 'Sarah Admin',
  role: 'admin' as UserRole,
  department: 'Production Dept',
  position: 'Dept. Manager'
};

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [role, setRole] = useState<UserRole>('employee');
  const [currentUser, setCurrentUser] = useState(MOCK_USER);
  
  // Zustand State
  const requests = useStore((state) => state.requests);

  const [deviceType, setDeviceType] = useState<'mobile' | 'tablet' | 'desktop'>('desktop');
  const uxStrategy = useMemo(() => new UXContext(deviceType).getStrategy(), [deviceType]);

  const [employeeSubView, setEmployeeSubView] = useState<'form' | 'list' | 'profile'>('list');
  const [adminSubView, setAdminSubView] = useState<'users' | 'detail' | 'profile' | 'summary' | 'approvals' | 'settings'>('summary');
  const [securitySubView, setSecuritySubView] = useState<'gate' | 'profile'>('gate');
  
  const [toast, setToast] = useState<{ show: boolean; msg: string; type: ToastType }>({ show: false, msg: '', type: 'info' });
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);

  useEffect(() => {
    const handleResize = () => setDeviceType(DeviceService.getDeviceType());
    window.addEventListener('resize', handleResize);
    handleResize();
    
    // Initialize Realtime Connection
    realtimeService.connect();

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // ดักจับการอัปเดตแบบ Real-time เพื่อแสดง Toast แจ้งเตือน
  useEffect(() => {
    const handleRealtimeUpdate = () => {
      setToast({ show: true, msg: '📢 อัปเดตสถานะคำขอแบบเรียลไทม์เรียบร้อยแล้ว!', type: 'success' });
    };
    window.addEventListener('REQ-891-UPDATED', handleRealtimeUpdate);
    return () => window.removeEventListener('REQ-891-UPDATED', handleRealtimeUpdate);
  }, []);

  const handleLogin = (selectedRole: UserRole) => {
    setIsAuthenticated(true);
    setRole(selectedRole);
    if (selectedRole === 'admin') setAdminSubView('summary');
    else if (selectedRole === 'security') setSecuritySubView('gate');
    else setEmployeeSubView('list');
    setToast({ show: true, msg: `Welcome, ${selectedRole.toUpperCase()}`, type: 'success' });
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setToast({ show: true, msg: 'Logged out successfully', type: 'info' });
  };

  const handleNavigate = (view: string) => {
    switch (view) {
      case 'FORM': setEmployeeSubView('form'); break;
      case 'LIST': 
        if (role === 'employee') setEmployeeSubView('list');
        if (role === 'admin') setAdminSubView('users');
        break;
      case 'SUMMARY': setAdminSubView('summary'); break;
      case 'APPROVAL_TASKS': setAdminSubView('approvals'); break;
      case 'SETTINGS': setAdminSubView('settings'); break;
      case 'GATE': setSecuritySubView('gate'); break;
      case 'PROFILE': 
        if (role === 'admin') setAdminSubView('profile');
        else if (role === 'security') setSecuritySubView('profile');
        else setEmployeeSubView('profile');
        break;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderContent = () => {
    if (role === 'admin') {
      switch (adminSubView) {
        case 'profile': return <UserProfile />;
        case 'settings': return <SystemSettings />;
        case 'detail': 
          return <AdminApprovalDetail 
                   onBack={() => setAdminSubView('approvals')} 
                   requestId={selectedRequestId}
                   onApprove={(comment) => handleApprove(selectedRequestId!, comment)}
                   onReject={(comment) => handleReject(selectedRequestId!, comment)}
                 />;
        case 'summary': return <MonthlySummaryView onLineTest={() => handleLineTest()} />;
        case 'approvals': 
          return <ApprovalsView 
                   requests={requests} 
                   userDept={currentUser.department} 
                   onReview={(id: string) => {
                     setSelectedRequestId(id);
                     setAdminSubView('detail');
                   }}
                 />;
        case 'users': return <AdminUserManagement />;
        default: return <MonthlySummaryView onLineTest={() => handleLineTest()} />;
      }
    } 
    
    if (role === 'security') {
      switch (securitySubView) {
        case 'profile': return <UserProfile />;
        case 'gate': return <SecurityGate />;
        default: return <SecurityGate />;
      }
    } 
    
    switch (employeeSubView) {
      case 'profile': return <UserProfile />;
      case 'form': return <EmployeeFormView onCancel={() => setEmployeeSubView('list')} />;
      case 'list': return <RequestList onCreateNew={() => setEmployeeSubView('form')} />;
      default: return <RequestList onCreateNew={() => setEmployeeSubView('form')} />;
    }
  };

  const handleLineTest = async () => {
    setToast({ show: true, msg: 'Testing Connection...', type: 'info' });
    const result = await lineService.sendNotification(`⚡ Connectivity Test: OK`);
    setToast({ show: true, msg: result.success ? 'Line Connected' : 'Connection Failed', type: result.success ? 'success' : 'error' });
  };

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin as any} />;
  }

  const getPageTitle = () => {
    if (role === 'admin') {
      if (adminSubView === 'approvals') return 'Task Center';
      if (adminSubView === 'detail') return 'Review Request';
      if (adminSubView === 'settings') return 'System Configuration';
      return 'Admin Hub';
    }
    if (role === 'security') return 'Gate Terminal';
    return 'User Portal';
  };

  const getCurrentActiveView = () => {
    if (role === 'admin') return adminSubView;
    if (role === 'security') return securitySubView;
    return employeeSubView;
  };

  const handleApprove = async (id: string, comment: string) => {
    setToast({ show: true, msg: 'Processing Approval...', type: 'info' });
    await realtimeService.notifyStatusChange(id, RequestStatus.APPROVED);
    setToast({ show: true, msg: 'Request Approved Successfully', type: 'success' });
    setAdminSubView('approvals');
  };

  const handleReject = async (id: string, comment: string) => {
    await realtimeService.notifyStatusChange(id, RequestStatus.REJECTED);
    setToast({ show: true, msg: 'Request Rejected', type: 'error' });
    setAdminSubView('approvals');
  };

  return (
    <div className="min-h-screen flex bg-slate-50 font-sans selection:bg-blue-100 selection:text-blue-900">
      <Toast isVisible={toast.show} message={toast.msg} type={toast.type} onClose={() => setToast({ ...toast, show: false })} />
      <Sidebar role={role} onNavigate={handleNavigate} onLogout={handleLogout} activeView={getCurrentActiveView()} />

      <main className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${deviceType === 'desktop' ? 'md:ml-72' : 'pb-24'}`}>
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 h-16 md:h-20 flex items-center justify-between px-4 md:px-10 sticky top-0 z-40">
          <div className="flex items-center gap-3">
             <div className="bg-blue-600/10 p-2 rounded-xl md:hidden">
               <span className="material-icons-round text-blue-600 text-xl">security</span>
             </div>
             <h2 className="text-sm md:text-lg font-black text-slate-900 tracking-tight uppercase">{getPageTitle()}</h2>
          </div>
          
          <div className="flex items-center space-x-3 cursor-pointer group" onClick={() => handleNavigate('PROFILE')}>
            <div className="text-right hidden sm:block">
              <p className="text-xs font-black text-slate-900 group-hover:text-blue-600 transition-colors uppercase">{currentUser.name}</p>
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{currentUser.department}</p>
            </div>
            <div className="relative">
              <img src={`https://picsum.photos/seed/${role}/80/80`} className="h-10 w-10 md:h-11 md:w-11 rounded-2xl border-2 border-slate-100 object-cover shadow-sm group-hover:border-blue-200 transition-all" alt="Avatar" />
              <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full"></span>
            </div>
          </div>
        </header>

        <div className={`flex-1 transition-all duration-500 ${uxStrategy.getDataDensity() === 'compact' ? 'p-6 md:p-8 lg:p-10' : 'p-4 md:p-6'}`}>
           <div className="max-w-7xl mx-auto h-full">
             {renderContent()}
           </div>
        </div>
      </main>
    </div>
  );
};

// Sub-components as defined in the original code...
const HierarchyStepCard = ({ level, levelName, title, sub, dotColor, bgColor }: any) => (
  <div className="relative pl-10 group">
    <div className={`absolute left-0 top-1.5 h-5 w-5 rounded-full border-[3px] bg-white ring-4 ring-white z-10 transition-transform group-hover:scale-110 ${dotColor}`}></div>
    <div className="mb-8 last:mb-0">
      <p className={`text-[10px] font-black uppercase tracking-widest mb-2 ${dotColor.replace('border-', 'text-')}`}>LEVEL {level}: {levelName}</p>
      <div className={`p-5 rounded-[1.8rem] border border-slate-100/50 shadow-sm transition-all group-hover:shadow-md ${bgColor}`}>
        <h4 className="text-sm md:text-base font-bold text-slate-900 leading-tight">{title}</h4>
        <p className="text-[11px] md:text-xs text-slate-400 font-medium mt-1.5">{sub}</p>
      </div>
    </div>
  </div>
);

const ApprovalHierarchyComponent = () => (
  <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 md:p-10 shadow-sm relative overflow-hidden h-full">
    <div className="flex items-center gap-3 mb-10">
      <div className="bg-blue-600 p-2.5 rounded-xl shadow-lg shadow-blue-100"><span className="material-icons-round text-white text-xl">account_tree</span></div>
      <h3 className="text-lg font-black text-slate-900 tracking-tight">Workflow Levels</h3>
    </div>
    <div className="relative">
      <div className="absolute left-[9px] top-4 bottom-4 w-0.5 bg-slate-100"></div>
      <div className="space-y-1">
        <HierarchyStepCard level="1" levelName="DEPT. HEAD" title="หัวหน้าแผนก (L1)" sub="สิทธิ์อนุมัติภายในแผนก" dotColor="border-slate-300" bgColor="bg-slate-50/40" />
        <HierarchyStepCard level="2" levelName="PLANT MANAGER" title="ผู้จัดการโรงงาน (L2)" sub="กรณีมากกว่า 4 ชม. หรือข้ามคืน" dotColor="border-purple-400" bgColor="bg-purple-50/30" />
        <HierarchyStepCard level="3" levelName="DIRECTOR" title="ผู้อำนวยการ (L3)" sub="กรณีวาระพิเศษหรือนโยบายบริษัท" dotColor="border-blue-400" bgColor="bg-blue-50/30" />
      </div>
    </div>
  </div>
);

const ApprovalsView = ({ requests, userDept, onReview }: any) => {
  const filtered = requests.filter((r: any) => r.status.includes("PENDING") || r.status.includes("Pending"));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-8 space-y-6">
         <div className="bg-white rounded-[2.5rem] p-8 md:p-10 border border-slate-200 shadow-sm">
           <div className="flex justify-between items-center mb-8">
             <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">Inbox Tasks</h3>
             <span className="bg-blue-600 text-white text-[10px] font-black px-4 py-1.5 rounded-full shadow-lg shadow-blue-100 uppercase tracking-widest">{filtered.length} Requests</span>
           </div>
           
           {filtered.length > 0 ? (
             <div className="space-y-4">
               {filtered.map((r: any) => (
                 <div key={r.id} className="flex items-center justify-between p-5 md:p-6 bg-slate-50/50 rounded-3xl border border-slate-100 group hover:border-blue-200 hover:bg-white transition-all duration-300">
                   <div className="flex items-center gap-4">
                      <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-blue-600 font-black shadow-sm group-hover:scale-105 transition-transform">{r.id.split('-')[1]}</div>
                      <div>
                        <p className="text-sm font-black text-slate-900">{r.userName || r.requester}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase mt-1 tracking-wider">{r.id} • {r.duration || 4} HRS</p>
                      </div>
                   </div>
                   <button onClick={() => onReview(r.id)} className="px-6 py-3 bg-white border border-slate-200 text-slate-900 hover:bg-blue-600 hover:text-white hover:border-blue-600 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm active:scale-95 transition-all">Review</button>
                 </div>
               ))}
             </div>
           ) : (
             <div className="py-24 text-center">
               <span className="material-icons-outlined text-5xl text-slate-200 mb-4">task_alt</span>
               <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Inbox Empty • Well Done!</p>
             </div>
           )}
         </div>
      </div>
      <div className="lg:col-span-4 sticky top-28"><ApprovalHierarchyComponent /></div>
    </div>
  );
};

const MonthlySummaryView = ({ onLineTest }: { onLineTest: () => void }) => (
  <div className="flex flex-col lg:flex-row gap-8">
    <div className="flex-1"><MonthlySummary /></div>
    <div className="w-full lg:w-96 flex-shrink-0 space-y-8">
      <ApprovalHierarchyComponent />
      <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-6">
        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Connectivity Diagnostics</h4>
        <button onClick={onLineTest} className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-emerald-100 active:scale-95 flex items-center justify-center gap-3">
          <span className="material-icons-round text-lg">bolt</span>
          Test Line Notify
        </button>
      </div>
    </div>
  </div>
);

const EmployeeFormView = ({ onCancel }: { onCancel: () => void }) => (
  <div className="max-w-4xl mx-auto">
    <button onClick={onCancel} className="mb-8 flex items-center gap-2 text-slate-400 hover:text-slate-900 uppercase text-[10px] font-black transition-colors group">
       <span className="material-icons-round text-lg group-hover:-translate-x-1 transition-transform">arrow_back</span>
       Return to Dashboard
    </button>
    <RequestForm />
  </div>
);

export default App;
