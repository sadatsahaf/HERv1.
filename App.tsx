
import React, { useState, useEffect } from 'react';
import { INITIAL_PATIENTS, Icons } from './constants'; // Keep INITIAL_PATIENTS for type inference if needed, but not usage
import { MonitoredIndividual, Alert, ThreatLevel, AiInsight, UserProfile, UserRole } from './types';
import PatientCard from './components/PatientCard';
import VitalsChart from './components/VitalsChart';
import MapWidget from './components/MapWidget';
import NotesWidget from './components/NotesWidget';
import ThreatBadge from './components/ThreatBadge';
import { analyzePatientStatus } from './services/geminiService';
import { authService } from './services/authService';
import { dataService } from './services/dataService';
import { auth } from './firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';

type ViewState = 'AUTH' | 'ROLE_SELECTION' | 'DASHBOARD' | 'PATIENT_DETAIL' | 'MAP' | 'ALERTS' | 'SETTINGS' | 'PROFILE' | 'DEVICES';

const App: React.FC = () => {
  // Global App State
  const [user, setUser] = useState<UserProfile | null>(null);
  
  // App Data State (Synced with Firestore)
  const [patients, setPatients] = useState<MonitoredIndividual[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [currentView, setCurrentView] = useState<ViewState>('AUTH');
  
  // Auth Form State
  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  
  // Settings State
  const [settings, setSettings] = useState({
    notifications: true,
    emailReports: true,
    locationHistory: true,
    darkMode: true,
    units: 'metric'
  });

  // Device pairing state
  const [isScanning, setIsScanning] = useState(false);
  
  // AI State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiInsight, setAiInsight] = useState<AiInsight | null>(null);
  const [showAiModal, setShowAiModal] = useState(false);

  // --- Auth & Data Listeners ---
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const profile = await authService.getUserProfile(currentUser.uid);
        if (profile) {
          setUser(profile);
          setCurrentView('DASHBOARD');
        } else {
          setCurrentView('ROLE_SELECTION');
        }
      } else {
        setUser(null);
        setPatients([]);
        setAlerts([]);
        setCurrentView('AUTH');
      }
    });
    return () => unsubscribeAuth();
  }, []);

  // Subscribe to Data when User is logged in
  useEffect(() => {
    if (user?.id) {
      const unsubPatients = dataService.subscribeToPatients(user.id, (data) => {
        setPatients(data);
        if (!selectedPatientId && data.length > 0) {
          setSelectedPatientId(data[0].id);
        }
      });
      
      const unsubAlerts = dataService.subscribeToAlerts(user.id, (data) => {
        setAlerts(data);
      });

      return () => {
        unsubPatients();
        unsubAlerts();
      };
    }
  }, [user?.id]);

  // Derived state
  const selectedPatient = patients.find(p => p.id === selectedPatientId) || patients[0];
  
  const activeAlertCount = alerts.filter(a => !a.read).length;

  // --- Handlers ---

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (authMode === 'LOGIN') {
        await authService.login(email, password);
      } else {
        await authService.register(email, password);
      }
    } catch (error: any) {
      console.error(error);
      setAuthError(error.message || "Authentication failed. Please check your credentials.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSocialAuth = async (provider: 'google' | 'apple') => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (provider === 'google') await authService.signInWithGoogle();
      else await authService.signInWithApple();
    } catch (error: any) {
      console.error(error);
      setAuthError(error.message || `${provider} Sign-In failed.`);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRoleSelect = async (role: UserRole) => {
    const currentUser = auth.currentUser;
    if (currentUser) {
      setAuthLoading(true);
      try {
        const newProfile = await authService.createUserProfile(currentUser, role);
        setUser(newProfile);
        setCurrentView('DASHBOARD');
      } catch (error) {
        console.error("Profile Creation Error:", error);
        setAuthError("Failed to create user profile.");
      } finally {
        setAuthLoading(false);
      }
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error("Logout Error:", error);
    }
  };

  const handlePatientSelect = (id: string) => {
    setSelectedPatientId(id);
    setAiInsight(null); 
    setCurrentView('PATIENT_DETAIL');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToDashboard = () => {
    setCurrentView('DASHBOARD');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePatientUpdate = (updatedPatient: MonitoredIndividual) => {
    if (!user) return;

    // Check for Geofence Breach to generate Alert
    const lastPoint = updatedPatient.locationHistory[updatedPatient.locationHistory.length - 1];
    if (lastPoint && lastPoint.type === 'GEOFENCE_BREACH') {
      const alertExists = alerts.some(a => 
        a.patientId === updatedPatient.id && 
        a.type === 'GEOFENCE' && 
        Math.abs(new Date(a.timestamp).getTime() - new Date(lastPoint.timestamp).getTime()) < 5000 // Avoid duplicate alert within 5s
      );

      if (!alertExists) {
        const newAlert: Alert = {
          id: `alert-${Date.now()}`,
          patientId: updatedPatient.id,
          type: 'GEOFENCE',
          message: `${updatedPatient.name} has breached a Safe Zone!`,
          timestamp: lastPoint.timestamp,
          severity: ThreatLevel.DANGER,
          read: false
        };
        // Persist Alert
        dataService.createAlert(user.id, newAlert);
      }
    }

    // Persist Patient Update
    dataService.updatePatient(user.id, updatedPatient);
  };

  const handleAddNote = (content: string) => {
    if (!user || !selectedPatient) return;
    
    const newNote = {
      id: `n-${Date.now()}`,
      timestamp: new Date(),
      content: content,
      author: user.name || 'Guardian'
    };

    const updatedPatient = {
      ...selectedPatient,
      noteHistory: [...selectedPatient.noteHistory, newNote]
    };

    handlePatientUpdate(updatedPatient);
  };

  const handleAiAnalysis = async () => {
    if (!selectedPatient) return;
    setIsAnalyzing(true);
    setShowAiModal(true);
    const result = await analyzePatientStatus(selectedPatient);
    setAiInsight(result);
    setIsAnalyzing(false);
  };

  const dismissAlert = (id: string) => {
    if (!user) return;
    dataService.markAlertRead(user.id, id);
  };

  const simulateScan = () => {
    setIsScanning(true);
    setTimeout(() => setIsScanning(false), 3000);
  };

  const toggleSetting = (key: keyof typeof settings) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // --- Render Helpers ---

  const renderAlertCard = (alert: Alert) => (
    <div 
      key={alert.id} 
      className={`
        p-4 rounded-xl border flex gap-4 transition-all hover:bg-white/5
        ${alert.read ? 'opacity-50 bg-transparent border-transparent' : 'bg-white/5 border-white/10'}
        ${alert.severity === ThreatLevel.DANGER && !alert.read ? 'border-l-4 border-l-red-500 bg-red-500/10' : ''}
      `}
    >
      <div className="mt-1 p-2 rounded-full bg-black/40 h-fit">
        {alert.type === 'VITALS' && <Icons.Heart className="w-5 h-5 text-red-400" />}
        {alert.type === 'GEOFENCE' && <Icons.MapPin className="w-5 h-5 text-yellow-400" />}
        {alert.type === 'FALL' && <Icons.Activity className="w-5 h-5 text-orange-400" />}
        {alert.type === 'SOS' && <Icons.Bell className="w-5 h-5 text-red-500 animate-bounce" />}
        {alert.type === 'SYSTEM' && <Icons.Clipboard className="w-5 h-5 text-blue-400" />}
      </div>
      <div className="flex-1">
        <div className="flex justify-between items-start">
          <h4 className={`text-sm font-bold ${alert.severity === ThreatLevel.DANGER ? 'text-red-400' : 'text-gray-200'}`}>
            {alert.type} ALERT
          </h4>
          <span className="text-xs text-gray-500">{alert.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
        </div>
        <p className="text-sm text-gray-300 mt-1">{alert.message}</p>
        <div className="flex justify-between items-center mt-3">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold">{alert.severity} Priority</span>
            {!alert.read && (
              <button 
                onClick={() => dismissAlert(alert.id)}
                className="px-3 py-1 rounded bg-white/10 hover:bg-white/20 text-xs text-blue-400 transition-colors"
              >
                Mark Resolved
              </button>
            )}
        </div>
      </div>
    </div>
  );

  // --- Auth Screen ---
  if (!user && currentView === 'AUTH') {
    return (
      <div className="min-h-screen bg-guardian-bg flex items-center justify-center p-4 relative overflow-hidden">
        {/* Background Animation */}
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-600/20 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-600/20 rounded-full blur-[120px] animate-pulse"></div>

        <div className="glass-panel p-8 md:p-12 rounded-3xl w-full max-w-md relative z-10 border border-white/10 shadow-2xl">
           <div className="flex flex-col items-center mb-8">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-guardian-safe to-blue-700 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 mb-4">
                <Icons.HerculesLogo className="w-10 h-10" />
              </div>
              <h1 className="text-3xl font-bold text-white tracking-[0.2em]">HERCULES</h1>
              <p className="text-gray-400 text-sm mt-2">Next-Gen Family Protection</p>
           </div>

           {/* Social Auth Buttons */}
           <div className="space-y-3 mb-6">
              <button 
                onClick={() => handleSocialAuth('google')}
                className="w-full py-3 rounded-xl bg-white text-black font-semibold flex items-center justify-center gap-3 hover:bg-gray-100 transition-colors"
              >
                <Icons.Google className="w-5 h-5" />
                Continue with Google
              </button>
              <button 
                onClick={() => handleSocialAuth('apple')}
                className="w-full py-3 rounded-xl bg-black text-white border border-white/20 font-semibold flex items-center justify-center gap-3 hover:bg-black/80 transition-colors"
              >
                <Icons.Apple className="w-5 h-5" />
                Continue with Apple
              </button>
           </div>

           <div className="flex items-center gap-4 mb-6">
              <div className="h-px bg-white/10 flex-1"></div>
              <span className="text-xs text-gray-500 uppercase">Or continue with email</span>
              <div className="h-px bg-white/10 flex-1"></div>
           </div>

           {authError && (
              <div className="mb-4 p-3 rounded-lg bg-red-500/20 border border-red-500/30 text-red-400 text-xs text-center">
                 {authError}
              </div>
           )}

           <form onSubmit={handleAuth} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1 mb-1 block">Email Address</label>
                <div className="relative">
                  <Icons.User className="absolute left-3 top-3.5 w-5 h-5 text-gray-500" />
                  <input 
                    type="email" 
                    required 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-black/30 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:border-guardian-safe transition-colors"
                    placeholder="you@example.com"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1 mb-1 block">Password</label>
                <div className="relative">
                  <Icons.Shield className="absolute left-3 top-3.5 w-5 h-5 text-gray-500" />
                  <input 
                    type="password" 
                    required 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-black/30 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:border-guardian-safe transition-colors"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button 
                type="submit" 
                disabled={authLoading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-guardian-safe to-blue-600 hover:from-blue-500 hover:to-blue-600 text-white font-bold shadow-lg shadow-blue-500/25 transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-wait"
              >
                 {authLoading ? 'Processing...' : (authMode === 'LOGIN' ? 'Secure Login' : 'Create Account')}
              </button>
           </form>

           <div className="mt-6 text-center">
             <p className="text-sm text-gray-400">
               {authMode === 'LOGIN' ? "Don't have an account?" : "Already have an account?"}
               <button 
                 onClick={() => setAuthMode(authMode === 'LOGIN' ? 'REGISTER' : 'LOGIN')}
                 className="ml-2 text-guardian-safe font-semibold hover:underline"
               >
                 {authMode === 'LOGIN' ? 'Sign Up' : 'Log In'}
               </button>
             </p>
           </div>
        </div>
      </div>
    );
  }

  // --- Role Selection View ---
  if (currentView === 'ROLE_SELECTION') {
    const roles: {id: UserRole, title: string, desc: string, icon: any}[] = [
      { 
        id: 'GUARDIAN', 
        title: 'Primary Guardian', 
        desc: 'Family member with full access to location, vitals, alerts and device settings.',
        icon: Icons.Shield
      },
      { 
        id: 'CAREGIVER', 
        title: 'Professional Caregiver', 
        desc: 'Medical aide or nurse with access to vitals, care logs, and emergency alerts.',
        icon: Icons.Heart
      },
      { 
        id: 'USER', 
        title: 'Standard User', 
        desc: 'General access to basic monitoring features and status updates.',
        icon: Icons.User
      }
    ];

    return (
      <div className="min-h-screen bg-guardian-bg flex items-center justify-center p-4 relative overflow-hidden animate-in fade-in duration-500">
         {/* Background Animation */}
         <div className="absolute top-[20%] right-[10%] w-[40%] h-[40%] bg-guardian-safe/10 rounded-full blur-[100px]"></div>
         
         <div className="max-w-4xl w-full relative z-10">
            <div className="text-center mb-10">
               <div className="inline-flex items-center justify-center p-3 rounded-xl bg-white/5 border border-white/10 mb-4 shadow-lg">
                  <Icons.HerculesLogo className="w-8 h-8 text-white" />
               </div>
               <h1 className="text-3xl font-bold text-white mb-2">Select Your Role</h1>
               <p className="text-gray-400 max-w-lg mx-auto">To customize your Hercules experience, please tell us how you relate to the monitored individuals.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
               {roles.map((role) => (
                 <button
                   key={role.id}
                   onClick={() => handleRoleSelect(role.id)}
                   disabled={authLoading}
                   className="glass-panel p-6 rounded-2xl text-left hover:bg-white/10 hover:border-guardian-safe/50 transition-all group relative overflow-hidden flex flex-col h-full disabled:opacity-50 disabled:cursor-wait"
                 >
                    <div className="absolute inset-0 bg-gradient-to-br from-guardian-safe/0 to-guardian-safe/0 group-hover:from-guardian-safe/5 group-hover:to-transparent transition-all duration-500"></div>
                    <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                       <role.icon className="w-6 h-6 text-white group-hover:text-guardian-safe transition-colors" />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">{role.title}</h3>
                    <p className="text-sm text-gray-400 leading-relaxed mb-6 flex-1">{role.desc}</p>
                    <div className="flex items-center text-sm font-bold text-guardian-safe opacity-0 group-hover:opacity-100 transform translate-x-[-10px] group-hover:translate-x-0 transition-all">
                       Select Role <Icons.Send className="w-4 h-4 ml-2" />
                    </div>
                 </button>
               ))}
            </div>

            <div className="mt-8 text-center">
               <button onClick={handleLogout} className="text-sm text-gray-500 hover:text-white transition-colors">
                  Cancel and return to login
               </button>
            </div>
         </div>
      </div>
    );
  }

  // --- Main App ---
  if (!user) return null;

  // Use a fallback dashboard if still loading data but user is auth'd
  if (user && patients.length === 0 && currentView === 'DASHBOARD') {
    // This state might happen during initial seed.
    // We can show a skeleton or just let it render empty state
  }

  return (
    <div className="min-h-screen bg-guardian-bg text-gray-200 font-sans pb-20 md:pb-0">
      
      {/* Header */}
      {user && (
      <header className="fixed top-0 left-0 right-0 h-16 bg-guardian-bg/80 backdrop-blur-md border-b border-white/10 z-50 px-6 flex items-center justify-between">
        <div 
          className="flex items-center gap-3 cursor-pointer"
          onClick={() => setCurrentView('DASHBOARD')}
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-guardian-safe to-blue-700 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
            <Icons.HerculesLogo className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white tracking-[0.2em] hidden md:block">HERCULES</h1>
        </div>

        <div className="flex items-center gap-4">
           {/* Plan Badge */}
           <div className="hidden md:flex px-3 py-1 rounded-full bg-gradient-to-r from-yellow-400/10 to-orange-400/10 border border-yellow-400/20 items-center gap-2">
              <Icons.Shield className="w-3 h-3 text-yellow-500" />
              <span className="text-xs font-bold text-yellow-500">{user.plan}</span>
           </div>

          <button 
            className="relative cursor-pointer hover:bg-white/5 p-2 rounded-full transition-colors"
            onClick={() => setCurrentView('ALERTS')}
          >
            <Icons.Bell className="w-6 h-6 text-gray-400 hover:text-white transition-colors" />
            {activeAlertCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-[10px] font-bold text-white animate-pulse">
                {activeAlertCount}
              </span>
            )}
          </button>
          <button 
            className="relative cursor-pointer hover:bg-white/5 p-2 rounded-full transition-colors"
            onClick={() => setCurrentView('SETTINGS')}
          >
            <Icons.Settings className="w-6 h-6 text-gray-400 hover:text-white transition-colors" />
          </button>
          <button 
            className="w-9 h-9 rounded-full bg-gray-700 border border-gray-600 overflow-hidden hover:ring-2 hover:ring-guardian-safe transition-all"
            onClick={() => setCurrentView('PROFILE')}
          >
            <img src={user.avatarUrl} alt="User" />
          </button>
        </div>
      </header>
      )}

      {/* Main Content Area */}
      <main className={`pt-24 px-4 md:px-8 max-w-7xl mx-auto min-h-[calc(100vh-6rem)] ${!user ? 'hidden' : ''}`}>
        
        {currentView === 'DASHBOARD' && user && (
          /* ================= DASHBOARD VIEW ================= */
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-end">
              <div>
                 <h2 className="text-3xl font-light text-gray-400">Welcome back,</h2>
                 <h1 className="text-4xl font-bold text-white">{user.name.split(' ')[0]}</h1>
                 <span className="text-xs font-bold text-guardian-safe uppercase tracking-widest mt-1 block">{user.role.replace('_', ' ')}</span>
              </div>
              <button 
                onClick={simulateScan}
                disabled={isScanning}
                className="hidden md:flex px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm font-medium hover:bg-white/10 transition-colors items-center gap-2"
              >
                 {isScanning ? <Icons.Refresh className="w-4 h-4 animate-spin" /> : <Icons.Plus className="w-4 h-4" />}
                 Connect Device
              </button>
            </div>
            
            {/* Alert Center Section */}
            <section className="space-y-4">
               <div className="flex items-center justify-between">
                 <h2 className="text-xl font-bold text-white flex items-center gap-2">
                   <Icons.Bell className="text-guardian-warning w-5 h-5" />
                   Alert Center
                 </h2>
                 <button 
                   onClick={() => setCurrentView('ALERTS')}
                   className="text-xs text-guardian-safe hover:underline"
                 >
                   View All
                 </button>
               </div>
               
               <div className="glass-panel p-6 rounded-2xl">
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                      {activeAlertCount === 0 && alerts.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                           <Icons.Shield className="w-12 h-12 mb-2 opacity-20" />
                           <p>All systems normal. No active alerts.</p>
                        </div>
                      ) : (
                        // Show active alerts first
                        alerts.filter(a => !a.read).concat(alerts.filter(a => a.read)).slice(0, 5).map(renderAlertCard)
                      )}
                  </div>
               </div>
            </section>

            {/* Monitored Individuals Section */}
            <section className="space-y-4 pb-10">
               <h2 className="text-xl font-bold text-white flex items-center gap-2 border-t border-white/10 pt-8">
                 <Icons.User className="text-guardian-safe w-5 h-5" />
                 Family Safety Circle
               </h2>
               {patients.length === 0 ? (
                 <div className="text-center py-10 text-gray-500">
                   <p>No family members connected. Initializing ecosystem...</p>
                 </div>
               ) : (
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                   {patients.map(p => (
                     <PatientCard 
                       key={p.id} 
                       patient={p} 
                       isSelected={false}
                       userRole={user.role}
                       onClick={user.role === 'USER' ? undefined : () => handlePatientSelect(p.id)}
                     />
                   ))}
                 </div>
               )}
            </section>
          </div>
        )}

        {currentView === 'PATIENT_DETAIL' && selectedPatient && (
          /* ================= PATIENT DETAIL VIEW ================= */
          <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-300">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
               <div className="flex items-center gap-4">
                 <button 
                   onClick={handleBackToDashboard}
                   className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white transition-colors group"
                 >
                   <Icons.Send className="w-5 h-5 rotate-180 group-hover:-translate-x-1 transition-transform" />
                 </button>
                 <div>
                   <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                     {selectedPatient.name} 
                     <ThreatBadge level={selectedPatient.status} pulsing={true} />
                   </h2>
                   <p className="text-gray-400 text-sm mt-1">{selectedPatient.condition} • Age {selectedPatient.age}</p>
                 </div>
               </div>
               <button 
                  onClick={handleAiAnalysis}
                  className="group relative flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl hover:from-indigo-500 hover:to-purple-500 transition-all shadow-lg shadow-indigo-500/20 overflow-hidden"
               >
                  <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                  <Icons.Brain className="w-5 h-5 text-white" />
                  <span className="font-semibold text-white relative z-10">Get AI Insights</span>
               </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-panel p-4 rounded-xl border-l-4 border-l-red-500">
                 <div className="flex items-center gap-2 mb-2 text-red-400">
                   <Icons.Heart className="w-4 h-4" />
                   <span className="text-xs uppercase font-bold tracking-wider">Heart Rate</span>
                 </div>
                 <div className="text-2xl font-bold text-white">{selectedPatient.vitals.heartRate} <span className="text-sm font-normal text-gray-500">BPM</span></div>
                 <p className="text-[10px] text-gray-400 mt-1">Avg 72 BPM today</p>
              </div>
              <div className="glass-panel p-4 rounded-xl border-l-4 border-l-blue-400">
                 <div className="flex items-center gap-2 mb-2 text-blue-400">
                   <Icons.Activity className="w-4 h-4" />
                   <span className="text-xs uppercase font-bold tracking-wider">Oxygen</span>
                 </div>
                 <div className="text-2xl font-bold text-white">{selectedPatient.vitals.oxygenLevel}<span className="text-sm font-normal text-gray-500">%</span></div>
                 <p className="text-[10px] text-gray-400 mt-1">Normal Range</p>
              </div>
              <div className="glass-panel p-4 rounded-xl border-l-4 border-l-yellow-400">
                 <div className="flex items-center gap-2 mb-2 text-yellow-400">
                   <Icons.Brain className="w-4 h-4" />
                   <span className="text-xs uppercase font-bold tracking-wider">Stress</span>
                 </div>
                 <div className="text-2xl font-bold text-white">{selectedPatient.vitals.stressLevel}<span className="text-sm font-normal text-gray-500">/100</span></div>
                 <p className="text-[10px] text-gray-400 mt-1">Slightly Elevated</p>
              </div>
              <div className="glass-panel p-4 rounded-xl border-l-4 border-l-green-400">
                 <div className="flex items-center gap-2 mb-2 text-green-400">
                   <Icons.Battery className="w-4 h-4" />
                   <span className="text-xs uppercase font-bold tracking-wider">Battery</span>
                 </div>
                 <div className="text-2xl font-bold text-white">{selectedPatient.vitals.batteryLevel}<span className="text-sm font-normal text-gray-500">%</span></div>
                 <p className="text-[10px] text-gray-400 mt-1">~6h remaining</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[500px] lg:h-[420px]">
               <div className="lg:col-span-2 glass-panel p-6 rounded-2xl flex flex-col h-full overflow-hidden">
                  <div className="flex justify-between items-center mb-4 flex-shrink-0">
                    <h3 className="font-semibold text-white">Live Location</h3>
                    <span className="text-xs text-guardian-safe bg-guardian-safe/10 px-2 py-1 rounded">Update: Live</span>
                  </div>
                  <div className="flex-1 min-h-0 relative">
                    <MapWidget patient={selectedPatient} onUpdatePatient={handlePatientUpdate} userRole={user.role} />
                  </div>
               </div>
               <div className="glass-panel p-6 rounded-2xl flex flex-col h-full overflow-hidden">
                  <NotesWidget notes={selectedPatient.noteHistory} onAddNote={handleAddNote} />
               </div>
            </div>
            <div className="glass-panel p-6 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-6">
               <div>
                 <h3 className="font-semibold text-white mb-2">Heart Rate Trend</h3>
                 <VitalsChart type="heartRate" />
               </div>
               <div>
                 <h3 className="font-semibold text-white mb-2">Stress Level Trend</h3>
                 <VitalsChart type="stress" />
               </div>
            </div>
          </div>
        )}

        {currentView === 'MAP' && selectedPatient && (
          /* ================= MAP VIEW ================= */
          <div className="h-[calc(100vh-8rem)] flex flex-col gap-4 animate-in fade-in duration-500">
             <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                   <Icons.MapPin className="text-guardian-safe w-6 h-6" />
                   Family Map
                </h2>
             </div>
             {/* Horizontal Patient Selector */}
             <div className="flex overflow-x-auto gap-3 pb-2 custom-scrollbar">
                {patients.map(p => (
                   <button 
                     key={p.id}
                     onClick={() => setSelectedPatientId(p.id)}
                     className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all whitespace-nowrap min-w-[160px]
                       ${selectedPatientId === p.id 
                         ? 'bg-guardian-safe/10 border-guardian-safe text-white shadow-lg shadow-guardian-safe/20' 
                         : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'}`}
                   >
                     <img src={p.photoUrl} alt={p.name} className="w-8 h-8 rounded-full border border-white/20" />
                     <div className="text-left">
                       <div className="text-sm font-semibold">{p.name}</div>
                       <div className="text-[10px] opacity-70 flex items-center gap-1">
                          <div className={`w-1.5 h-1.5 rounded-full ${p.status === 'DANGER' ? 'bg-red-500' : p.status === 'WARNING' ? 'bg-yellow-400' : 'bg-green-400'}`}></div>
                          {p.status}
                       </div>
                     </div>
                   </button>
                ))}
             </div>
             
             <div className="flex-1 glass-panel rounded-2xl overflow-hidden p-0 border border-white/10 shadow-2xl relative">
                <MapWidget patient={selectedPatient} onUpdatePatient={handlePatientUpdate} userRole={user.role} />
                
                {/* Floating Info Overlay (Hidden for Standard User) */}
                {user.role !== 'USER' && (
                  <div className="absolute top-4 right-4 glass-panel p-4 rounded-xl max-w-xs z-20 pointer-events-none">
                    <h3 className="font-bold text-white">{selectedPatient.name}</h3>
                    <p className="text-xs text-gray-400">{selectedPatient.location.lat.toFixed(4)}, {selectedPatient.location.lng.toFixed(4)}</p>
                    <div className="mt-2 flex gap-2">
                        <span className="text-[10px] px-2 py-1 rounded bg-white/10 text-white border border-white/10">Speed: 0 km/h</span>
                        <span className="text-[10px] px-2 py-1 rounded bg-white/10 text-white border border-white/10">Alt: 45m</span>
                    </div>
                  </div>
                )}
             </div>
          </div>
        )}

        {/* ... DEVICES, ALERTS, SETTINGS, PROFILE views remain mostly the same structure, data is driven by 'patients' and 'alerts' state ... */}
        
        {currentView === 'DEVICES' && (
          <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
                <div>
                   <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                      <Icons.Watch className="w-8 h-8 text-guardian-safe" />
                      Wearable Connection
                   </h2>
                   <p className="text-gray-400 mt-2">Manage paired devices, check battery health, and update firmware.</p>
                </div>
                {/* ... existing button ... */}
                <button onClick={simulateScan} disabled={isScanning} className="px-6 py-3 rounded-xl bg-gradient-to-r from-guardian-safe to-blue-600 hover:from-blue-500 hover:to-blue-600 text-white font-semibold flex items-center gap-2 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50">
                  {isScanning ? <><Icons.Refresh className="w-5 h-5 animate-spin" /> Scanning...</> : <><Icons.Bluetooth className="w-5 h-5" /> Pair New Device</>}
                </button>
             </div>
             {/* ... device list mapped from patients ... */}
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {patients.map(p => (
                   <div key={p.id} className="glass-panel p-6 rounded-2xl relative overflow-hidden group hover:bg-white/5 transition-all">
                      <div className="flex justify-between items-start mb-6">
                         <div className="flex items-center gap-3">
                            <img src={p.photoUrl} alt={p.name} className="w-12 h-12 rounded-full border border-white/10" />
                            <div>
                               <h3 className="font-bold text-white text-lg">{p.device.modelName}</h3>
                               <p className="text-xs text-gray-400">Assigned to: <span className="text-white">{p.name}</span></p>
                            </div>
                         </div>
                         <div className={`px-3 py-1 rounded-full text-[10px] font-bold border ${p.device.connectionStatus === 'CONNECTED' ? 'bg-green-500/10 text-green-400 border-green-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30'}`}>{p.device.connectionStatus}</div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 mb-6">
                         <div className="bg-black/20 rounded-lg p-3">
                            <div className="flex items-center gap-2 mb-1 text-gray-400"><Icons.Battery className="w-4 h-4" /><span className="text-xs uppercase font-semibold">Battery</span></div>
                            <div className="text-xl font-bold text-white">{p.vitals.batteryLevel}%</div>
                         </div>
                         <div className="bg-black/20 rounded-lg p-3">
                            <div className="flex items-center gap-2 mb-1 text-gray-400"><Icons.Signal className="w-4 h-4" /><span className="text-xs uppercase font-semibold">Signal</span></div>
                            <div className="text-xl font-bold text-white">{p.device.signalStrength}</div>
                         </div>
                      </div>
                      <div className="space-y-2 text-xs text-gray-500 border-t border-white/10 pt-4 mb-4">
                         <div className="flex justify-between"><span>Device ID</span><span className="font-mono text-gray-300">{p.device.deviceId}</span></div>
                         <div className="flex justify-between"><span>Firmware</span><span className="font-mono text-gray-300">{p.device.firmwareVersion}</span></div>
                         <div className="flex justify-between"><span>Last Paired</span><span className="text-gray-300">{p.device.lastPairDate.toLocaleDateString()}</span></div>
                      </div>
                      <div className="flex gap-2">
                         <button className="flex-1 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-white border border-white/10 transition-colors">Ping Device</button>
                         <button className="flex-1 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-white border border-white/10 transition-colors">Settings</button>
                      </div>
                   </div>
                ))}
             </div>
          </div>
        )}

        {currentView === 'ALERTS' && (
           <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto">
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                 <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                   <Icons.Bell className="w-7 h-7 text-guardian-warning" />
                   System Alerts
                 </h2>
                 <div className="flex gap-2">
                    <button className="px-4 py-2 rounded-lg bg-white/10 text-sm hover:bg-white/20 transition-colors">Filter: All</button>
                    {/* Clear all feature not implemented in backend service yet, keep as placeholder UI */}
                 </div>
              </div>
              <div className="space-y-3">
                 {/* Sort by unread first, then by date (already sorted by date from service) */}
                 {[...alerts].sort((a,b) => (a.read === b.read ? 0 : a.read ? 1 : -1)).map(renderAlertCard)}
                 {alerts.length === 0 && (
                    <div className="text-center py-20 bg-white/5 rounded-2xl border border-white/10 border-dashed">
                       <Icons.Shield className="w-16 h-16 mx-auto text-gray-600 mb-4" />
                       <h3 className="text-xl font-bold text-gray-400">All Clear</h3>
                       <p className="text-gray-500">No active threats detected in the ecosystem.</p>
                    </div>
                 )}
              </div>
           </div>
        )}

        {currentView === 'SETTINGS' && (
           /* ================= SETTINGS VIEW ================= */
           <div className="max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-bold text-white mb-8 flex items-center gap-3">
                 <Icons.Settings className="w-7 h-7 text-gray-400" />
                 Settings
              </h2>
              
              <div className="space-y-6">
                 {/* Account Section */}
                 <div className="glass-panel p-6 rounded-2xl">
                    <h3 className="text-lg font-semibold text-white mb-4 border-b border-white/10 pb-2">Account</h3>
                    <div className="flex items-center justify-between">
                       <div className="flex items-center gap-3">
                          <img src={user.avatarUrl} alt="User" className="w-12 h-12 rounded-full" />
                          <div>
                             <p className="font-bold text-white">{user.name}</p>
                             <p className="text-xs text-gray-400">{user.email}</p>
                             <p className="text-[10px] text-guardian-safe font-bold mt-0.5 uppercase tracking-wide">{user.role}</p>
                          </div>
                       </div>
                       <button onClick={() => setCurrentView('PROFILE')} className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-medium transition-colors">
                          Edit Profile
                       </button>
                    </div>
                 </div>

                 {/* Notifications Section */}
                 <div className="glass-panel p-6 rounded-2xl">
                    <h3 className="text-lg font-semibold text-white mb-4 border-b border-white/10 pb-2">Notifications</h3>
                    <div className="space-y-4">
                       <div className="flex items-center justify-between">
                          <div>
                             <p className="font-medium text-gray-200">Push Notifications</p>
                             <p className="text-xs text-gray-500">Receive alerts on mobile device</p>
                          </div>
                          <button 
                             onClick={() => toggleSetting('notifications')}
                             className={`w-12 h-6 rounded-full relative transition-colors ${settings.notifications ? 'bg-guardian-safe' : 'bg-gray-600'}`}
                          >
                             <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${settings.notifications ? 'right-1' : 'left-1'}`}></div>
                          </button>
                       </div>
                       <div className="flex items-center justify-between">
                          <div>
                             <p className="font-medium text-gray-200">Weekly Email Reports</p>
                             <p className="text-xs text-gray-500">Summary of activity sent to email</p>
                          </div>
                          <button 
                             onClick={() => toggleSetting('emailReports')}
                             className={`w-12 h-6 rounded-full relative transition-colors ${settings.emailReports ? 'bg-guardian-safe' : 'bg-gray-600'}`}
                          >
                             <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${settings.emailReports ? 'right-1' : 'left-1'}`}></div>
                          </button>
                       </div>
                    </div>
                 </div>

                 {/* General Section */}
                 <div className="glass-panel p-6 rounded-2xl">
                    <h3 className="text-lg font-semibold text-white mb-4 border-b border-white/10 pb-2">General</h3>
                    <div className="space-y-4">
                       <div className="flex items-center justify-between">
                          <div>
                             <p className="font-medium text-gray-200">Units</p>
                             <p className="text-xs text-gray-500">Measurement system</p>
                          </div>
                          <div className="flex bg-black/40 rounded-lg p-1">
                             <button 
                                onClick={() => setSettings({...settings, units: 'metric'})}
                                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${settings.units === 'metric' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}
                             >
                                Metric
                             </button>
                             <button 
                                onClick={() => setSettings({...settings, units: 'imperial'})}
                                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${settings.units === 'imperial' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}
                             >
                                Imperial
                             </button>
                          </div>
                       </div>
                    </div>
                 </div>

                 <div className="text-center pt-4">
                    <p className="text-xs text-gray-600">Hercules v1.2.0 (Build 4402)</p>
                 </div>
              </div>
           </div>
        )}

        {currentView === 'PROFILE' && (
           /* ================= PROFILE VIEW ================= */
           <div className="max-w-2xl mx-auto animate-in zoom-in-95 duration-300">
              <div className="glass-panel p-8 rounded-3xl text-center relative overflow-hidden">
                 <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-r from-blue-600/20 to-purple-600/20"></div>
                 <div className="relative">
                    <div className="w-24 h-24 mx-auto rounded-full p-1 bg-gradient-to-tr from-guardian-safe to-purple-500 mb-4">
                       <img src={user.avatarUrl} alt="Profile" className="w-full h-full rounded-full border-4 border-[#0A0E14]" />
                    </div>
                    <h2 className="text-2xl font-bold text-white">{user.name}</h2>
                    <p className="text-guardian-safe font-medium">Primary Guardian Account</p>
                    <p className="text-sm text-gray-500 mt-1">{user.email}</p>
                    
                    <div className="grid grid-cols-3 gap-4 mt-8">
                       <div className="bg-white/5 p-4 rounded-2xl">
                          <div className="text-2xl font-bold text-white">{patients.length}</div>
                          <div className="text-xs text-gray-500 uppercase tracking-wider">Members</div>
                       </div>
                       <div className="bg-white/5 p-4 rounded-2xl">
                          <div className="text-2xl font-bold text-white">{activeAlertCount}</div>
                          <div className="text-xs text-gray-500 uppercase tracking-wider">Alerts</div>
                       </div>
                       <div className="bg-white/5 p-4 rounded-2xl">
                          <div className="text-2xl font-bold text-green-400">Good</div>
                          <div className="text-xs text-gray-500 uppercase tracking-wider">Status</div>
                       </div>
                    </div>

                    <div className="mt-8 pt-8 border-t border-white/10 flex flex-col gap-3">
                       <button 
                         onClick={() => setCurrentView('SETTINGS')}
                         className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white font-medium transition-colors flex items-center justify-center gap-2"
                       >
                          <Icons.Settings className="w-4 h-4" /> App Settings
                       </button>
                       <button 
                         onClick={handleLogout}
                         className="w-full py-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 font-medium transition-colors flex items-center justify-center gap-2"
                       >
                          Log Out
                       </button>
                    </div>
                 </div>
              </div>
           </div>
        )}

      </main>

      {/* AI Analysis Modal */}
      {showAiModal && selectedPatient && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !isAnalyzing && setShowAiModal(false)}
          ></div>
          <div className="relative w-full max-w-2xl bg-[#0F141C] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
             <div className="p-6 border-b border-white/10 bg-gradient-to-r from-indigo-900/20 to-purple-900/20">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center animate-pulse">
                      <Icons.Brain className="w-6 h-6 text-white" />
                   </div>
                   <div>
                     <h2 className="text-xl font-bold text-white">Guardian AI Advisor</h2>
                     <p className="text-sm text-indigo-300">Analyzing real-time data...</p>
                   </div>
                </div>
             </div>
             <div className="p-6 overflow-y-auto">
               {isAnalyzing ? (
                 <div className="flex flex-col items-center justify-center py-12 space-y-4">
                    <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-indigo-300 animate-pulse">Processing vitals and location data...</p>
                 </div>
               ) : (
                 aiInsight && (
                   <div className="space-y-6">
                      <div className="bg-white/5 rounded-xl p-5 border border-white/10">
                        <h4 className="text-sm uppercase tracking-wider text-gray-400 font-bold mb-2">Executive Summary</h4>
                        <p className="text-lg text-white leading-relaxed">{aiInsight.summary}</p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div className="bg-red-500/10 rounded-xl p-5 border border-red-500/20">
                            <h4 className="text-sm uppercase tracking-wider text-red-400 font-bold mb-3 flex items-center gap-2">
                               <Icons.Shield className="w-4 h-4" />
                               Threat Analysis
                            </h4>
                            <p className="text-gray-300 text-sm">{aiInsight.threatAnalysis}</p>
                         </div>
                         <div className="bg-blue-500/10 rounded-xl p-5 border border-blue-500/20">
                            <h4 className="text-sm uppercase tracking-wider text-blue-400 font-bold mb-3">Recommendations</h4>
                            <ul className="space-y-2">
                               {aiInsight.recommendations.map((rec, i) => (
                                 <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                                   <span className="text-blue-500 mt-1">•</span>
                                   {rec}
                                 </li>
                               ))}
                            </ul>
                         </div>
                      </div>
                      <div className="text-center pt-2">
                        <p className="text-[10px] text-gray-600">
                          AI insights are assistive and do not replace professional medical judgment. 
                          Generated by Gemini 2.5 Flash.
                        </p>
                      </div>
                   </div>
                 )
               )}
             </div>
             <div className="p-4 border-t border-white/10 bg-[#0A0E14] flex justify-end">
               <button 
                 onClick={() => setShowAiModal(false)}
                 disabled={isAnalyzing}
                 className="px-6 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors"
               >
                 Close
               </button>
             </div>
          </div>
        </div>
      )}

      {/* Mobile Nav (Bottom Bar) */}
      <nav className={`fixed bottom-0 left-0 right-0 h-16 bg-[#0A0E14]/90 backdrop-blur-lg border-t border-white/10 md:hidden flex items-center justify-around z-40 ${!user ? 'hidden' : ''}`}>
        <button 
          onClick={() => setCurrentView('DASHBOARD')}
          className={`flex flex-col items-center gap-1 ${currentView === 'DASHBOARD' ? 'text-guardian-safe' : 'text-gray-500'}`}
        >
          <Icons.Shield className="w-5 h-5" />
          <span className="text-[10px]">Home</span>
        </button>
        <button 
          onClick={() => setCurrentView('MAP')}
          className={`flex flex-col items-center gap-1 ${currentView === 'MAP' ? 'text-guardian-safe' : 'text-gray-500'}`}
        >
          <Icons.MapPin className="w-5 h-5" />
          <span className="text-[10px]">Map</span>
        </button>
        <button 
          onClick={() => setCurrentView('DEVICES')}
          className={`flex flex-col items-center gap-1 ${currentView === 'DEVICES' ? 'text-guardian-safe' : 'text-gray-500'}`}
        >
          <Icons.Watch className="w-5 h-5" />
          <span className="text-[10px]">Devices</span>
        </button>
        <button 
          onClick={() => setCurrentView('ALERTS')}
          className={`flex flex-col items-center gap-1 ${currentView === 'ALERTS' ? 'text-guardian-safe' : 'text-gray-500'}`}
        >
          <Icons.Bell className="w-5 h-5" />
          <span className="text-[10px]">Alerts</span>
        </button>
        <button 
           onClick={() => setCurrentView('SETTINGS')}
           className={`flex flex-col items-center gap-1 ${currentView === 'SETTINGS' ? 'text-guardian-safe' : 'text-gray-500'}`}
        >
          <Icons.Settings className="w-5 h-5" />
          <span className="text-[10px]">Settings</span>
        </button>
      </nav>
    </div>
  );
};

export default App;
