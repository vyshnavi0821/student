import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Home, 
  CalendarRange, 
  History, 
  User, 
  CheckCircle, 
  X, 
  BellRing 
} from 'lucide-react';

import Header from './components/Header';
import Sidebar, { TabType } from './components/Sidebar';
import DashboardView from './components/DashboardView';
import LeaveForm from './components/LeaveForm';
import HistoryList from './components/HistoryList';
import ProfileView from './components/ProfileView';

import { LeaveBalance, LeaveRequest, LeaveStatus } from './types';

// Default State configurations
const INITIAL_BALANCES: LeaveBalance = { Sick: 8, Casual: 12, Duty: 5 };

const INITIAL_REQUESTS: LeaveRequest[] = [
  {
    id: "EDU-REQ-761201",
    leaveType: "Casual" as const,
    startDate: "2026-05-18",
    endDate: "2026-05-20",
    reason: "Attending sister's wedding ceremony and family gathering",
    status: "Approved" as const,
    appliedDate: "May 15, 2026",
    durationDays: 3
  },
  {
    id: "EDU-REQ-402914",
    leaveType: "Sick" as const,
    startDate: "2026-06-01",
    endDate: "2026-06-02",
    reason: "Severe fever and clinical health recovery rest",
    status: "Approved" as const,
    appliedDate: "Jun 1, 2026",
    durationDays: 2
  },
  {
    id: "EDU-REQ-183025",
    leaveType: "Duty" as const,
    startDate: "2026-06-18",
    endDate: "2026-06-20",
    reason: "Representing CSI board at the Academic Technology Conference",
    status: "Pending" as const,
    appliedDate: "Jun 11, 2026",
    durationDays: 2
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [balances, setBalances] = useState<LeaveBalance>(INITIAL_BALANCES);
  const [requests, setRequests] = useState<LeaveRequest[]>(INITIAL_REQUESTS);
  
  // Custom Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'info' | 'cancel'>('success');

  // Load from local storage on mount
  useEffect(() => {
    const cachedBalances = localStorage.getItem('edutrack_balances_v1');
    const cachedRequests = localStorage.getItem('edutrack_requests_v1');
    
    if (cachedBalances) {
      setBalances(JSON.parse(cachedBalances));
    } else {
      localStorage.setItem('edutrack_balances_v1', JSON.stringify(INITIAL_BALANCES));
    }

    if (cachedRequests) {
      setRequests(JSON.parse(cachedRequests));
    } else {
      localStorage.setItem('edutrack_requests_v1', JSON.stringify(INITIAL_REQUESTS));
    }
  }, []);

  // Show customized toasts
  const triggerToast = (message: string, type: 'success' | 'info' | 'cancel' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // Submit leave form handler
  const handleLeaveFormSubmit = (newRequest: LeaveRequest, deductImmediately: boolean) => {
    const updatedRequests = [newRequest, ...requests];
    setRequests(updatedRequests);
    localStorage.setItem('edutrack_requests_v1', JSON.stringify(updatedRequests));

    if (deductImmediately) {
      const updatedBalances = {
        ...balances,
        [newRequest.leaveType]: Math.max(0, balances[newRequest.leaveType] - newRequest.durationDays)
      };
      setBalances(updatedBalances);
      localStorage.setItem('edutrack_balances_v1', JSON.stringify(updatedBalances));
      triggerToast(`Leave request ${newRequest.id} submitted & pre-approved! ${newRequest.durationDays} days deducted.`, 'success');
    } else {
      triggerToast(`Leave request ${newRequest.id} is submitted. Awaiting administrative review.`, 'info');
    }

    // Switch view back to Dashboard
    setActiveTab('dashboard');
  };

  // Remove / Cancel a request
  const handleCancelRequest = (id: string) => {
    const reqToCancel = requests.find(r => r.id === id);
    if (!reqToCancel) return;

    // Filter out canceled request
    const updatedRequests = requests.filter(r => r.id !== id);
    setRequests(updatedRequests);
    localStorage.setItem('edutrack_requests_v1', JSON.stringify(updatedRequests));

    // If it was already Approved, restore the balance days!
    if (reqToCancel.status === 'Approved') {
      const updatedBalances = {
        ...balances,
        [reqToCancel.leaveType]: balances[reqToCancel.leaveType] + reqToCancel.durationDays
      };
      setBalances(updatedBalances);
      localStorage.setItem('edutrack_balances_v1', JSON.stringify(updatedBalances));
      triggerToast(`Cancelled request ${id}. Restored ${reqToCancel.durationDays} days of ${reqToCancel.leaveType} leave.`, 'cancel');
    } else {
      triggerToast(`Withdrew request ${id} successfully.`, 'cancel');
    }
  };

  // Simulated Administration Status Toggler (Approved / Rejected)
  const handleAdminToggleStatus = (id: string, newStatus: LeaveStatus) => {
    const updatedRequests = requests.map((req) => {
      if (req.id === id) {
        // If transitioning to Approved, deduct the balance!
        if (newStatus === 'Approved') {
          const currentBalance = balances[req.leaveType];
          if (req.durationDays > currentBalance) {
            triggerToast(`Cannot approve ${id}: Insufficient ${req.leaveType} balance.`, 'cancel');
            return req; // keep unchanged
          }

          // Deduct from balances
          const updatedBalances = {
            ...balances,
            [req.leaveType]: Math.max(0, currentBalance - req.durationDays)
          };
          setBalances(updatedBalances);
          localStorage.setItem('edutrack_balances_v1', JSON.stringify(updatedBalances));
          triggerToast(`Approved request ${id}! ${req.durationDays} days deducted from ${req.leaveType} leave.`, 'success');
        } else if (newStatus === 'Rejected') {
          triggerToast(`Request ${id} was marked Rejected by administrator.`, 'info');
        }

        return { ...req, status: newStatus };
      }
      return req;
    });

    setRequests(updatedRequests);
    localStorage.setItem('edutrack_requests_v1', JSON.stringify(updatedRequests));
  };

  // Reset sandbox play data
  const handleResetData = () => {
    setBalances(INITIAL_BALANCES);
    setRequests(INITIAL_REQUESTS);
    localStorage.setItem('edutrack_balances_v1', JSON.stringify(INITIAL_BALANCES));
    localStorage.setItem('edutrack_requests_v1', JSON.stringify(INITIAL_REQUESTS));
  };

  return (
    <div className="min-h-screen bg-background text-on-surface antialiased flex flex-col font-sans selection:bg-primary/20">
      
      {/* Dynamic Global TopAppBar header */}
      <Header onProfileClick={() => setActiveTab('profile')} />

      {/* Main Body container */}
      <div className="flex pt-16 flex-1">
        
        {/* Persistent Desktop Sidebar */}
        <Sidebar activeTab={activeTab} onTabChange={(tab) => setActiveTab(tab)} />

        {/* Scaled Core Content Node */}
        <main className="flex-1 md:ml-[260px] p-4 md:p-8 max-w-7xl mx-auto w-full mb-20 md:mb-0">
          
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.22, ease: "easeInOut" }}
            >
              {activeTab === 'dashboard' && (
                <DashboardView 
                  balance={balances}
                  requests={requests}
                  onNavigateToApply={() => setActiveTab('leave_application')}
                  onNavigateToHistory={() => setActiveTab('history')}
                  onCancelRequest={handleCancelRequest}
                />
              )}

              {activeTab === 'leave_application' && (
                <LeaveForm 
                  onBackToDashboard={() => setActiveTab('dashboard')}
                  onSubmitSuccess={handleLeaveFormSubmit}
                  availableBalances={balances}
                />
              )}

              {activeTab === 'history' && (
                <HistoryList 
                  requests={requests}
                  onCancelRequest={handleCancelRequest}
                  onAdminToggleStatus={handleAdminToggleStatus}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileView onResetData={handleResetData} />
              )}
            </motion.div>
          </AnimatePresence>

        </main>
      </div>

      {/* Mobile-Only BottomNavBar */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-1.5 py-3 bg-white border-t border-outline-variant shadow-lg h-16">
        
        {/* Dashboard button */}
        <button 
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center justify-center p-1 cursor-pointer transition-all ${
            activeTab === 'dashboard' 
              ? 'text-primary scale-105 font-bold' 
              : 'text-on-surface-variant/75 hover:text-on-surface'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-semibold mt-0.5">Home</span>
        </button>

        {/* History button */}
        <button 
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center justify-center p-1 cursor-pointer transition-all ${
            activeTab === 'history' 
              ? 'text-primary scale-105 font-bold' 
              : 'text-on-surface-variant/75 hover:text-on-surface'
          }`}
        >
          <History className="w-5 h-5" />
          <span className="text-[10px] font-semibold mt-0.5">Records</span>
        </button>

        {/* Apply quick tab */}
        <button 
          onClick={() => setActiveTab('leave_application')}
          className={`relative -top-5 flex flex-col items-center justify-center w-12 h-12 rounded-full border border-outline-variant shadow-md cursor-pointer transition-all ${
            activeTab === 'leave_application'
              ? 'bg-primary text-white scale-110'
              : 'bg-primary text-white hover:opacity-95'
          }`}
          title="Apply Leave"
        >
          <CalendarRange className="w-5.5 h-5.5" />
        </button>

        {/* Profile/Settings button */}
        <button 
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center justify-center p-1 cursor-pointer transition-all ${
            activeTab === 'profile' 
              ? 'text-primary scale-105 font-bold' 
              : 'text-on-surface-variant/75 hover:text-on-surface'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] font-semibold mt-0.5">Profile</span>
        </button>

      </nav>

      {/* Slide-In Floating Universal Notification Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, transform: 'translateY(100px) scale(0.95)' }}
            animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }}
            exit={{ opacity: 0, transform: 'translateY(100px) scale(0.95)' }}
            className={`fixed bottom-20 md:bottom-6 right-6 p-4 rounded-xl shadow-xl border z-50 max-w-sm flex items-start gap-3 ${
              toastType === 'success' 
                ? 'bg-emerald-620 dark:bg-emerald-900 border-emerald-500/10 text-white' 
                : toastType === 'cancel'
                  ? 'bg-rose-620 dark:bg-red-950 border-rose-500/10 text-white'
                  : 'bg-indigo-620 dark:bg-slate-900 border-indigo-500/10 text-white'
            }`}
          >
            <div className="p-1 rounded-lg bg-white/10 text-white">
              {toastType === 'success' && <CheckCircle className="w-4.5 h-4.5" />}
              {toastType === 'cancel' && <X className="w-4.5 h-4.5" />}
              {toastType === 'info' && <BellRing className="w-4.5 h-4.5" />}
            </div>
            <div className="flex-1 space-y-0.5">
              <p className="text-xs font-semibold leading-normal">{toastMessage}</p>
            </div>
            <button 
              onClick={() => setToastMessage(null)}
              className="text-white/60 hover:text-white transition-opacity p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
