import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { StorageService } from '../services/storageService';
import { 
  Lock, 
  Mail, 
  User, 
  GraduationCap, 
  Calendar, 
  Clock, 
  ArrowRight, 
  Sparkles,
  CheckCircle,
  Eye,
  EyeOff,
  Phone,
  KeyRound,
  ShieldCheck,
  RotateCcw,
  Smartphone,
  ChevronLeft
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: UserProfile) => void;
}

type AuthMode = 'login' | 'register' | 'forgot';
type RecoveryChannel = 'mobile' | 'email';
type ForgotStep = 'request' | 'verify' | 'new_password' | 'success';

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  
  // Login / Register inputs
  const [identifier, setIdentifier] = useState(''); // Email or Phone
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [targetRole, setTargetRole] = useState('Software Development Engineer (SDE)');
  const [college, setCollege] = useState('');
  const [driveDate, setDriveDate] = useState('');
  const [dailyHours, setDailyHours] = useState(2);

  // Forgot Password / OTP Recovery States
  const [recoveryChannel, setRecoveryChannel] = useState<RecoveryChannel>('mobile');
  const [forgotTarget, setForgotTarget] = useState(''); // Phone or Email
  const [forgotStep, setForgotStep] = useState<ForgotStep>('request');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [generatedOtpDisplay, setGeneratedOtpDisplay] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  // Messages
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Timer countdown for OTP resend
  useEffect(() => {
    let interval: any;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  if (!isOpen) return null;

  const resetAllErrors = () => {
    setError(null);
    setNotice(null);
  };

  // 1. Handle Login (Supports both Email and Mobile Number)
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    resetAllErrors();

    if (!identifier.trim()) {
      setError('Please enter your registered Email or Mobile Number');
      return;
    }
    if (!password.trim()) {
      setError('Please enter your password');
      return;
    }

    const savedPassword = StorageService.getUserPassword(identifier);
    if (savedPassword && savedPassword !== password) {
      setError('Incorrect password. You can reset it using "Forgot password?" below.');
      return;
    }

    const user = StorageService.findUserByIdentifier(identifier);
    if (user) {
      StorageService.setActiveUser(user);
      onLoginSuccess(user);
      onClose();
    } else {
      // Auto-create session if new
      const isEmail = identifier.includes('@');
      const newUser: UserProfile = {
        id: `usr-${Date.now()}`,
        fullName: isEmail ? identifier.split('@')[0] : 'Campus Student',
        email: isEmail ? identifier : `${identifier.replace(/\D/g, '')}@student.prepilot.edu`,
        phone: isEmail ? undefined : identifier,
        targetRole: 'Software Development Engineer (SDE)',
        dailyHours: 2,
        createdAt: new Date().toISOString(),
      };
      StorageService.registerNewUser(newUser, password);
      onLoginSuccess(newUser);
      onClose();
    }
  };

  // 2. Handle Registration
  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    resetAllErrors();

    if (!fullName.trim()) {
      setError('Please enter your full name');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please provide a valid college or personal email address');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    const newUser: UserProfile = {
      id: `usr-${Date.now()}`,
      fullName,
      email,
      phone: phone.trim() || undefined,
      targetRole,
      college: college || 'University College of Engineering',
      graduationYear: 2027,
      driveDate: driveDate || new Date(Date.now() + 45 * 86400000).toISOString().split('T')[0],
      dailyHours,
      createdAt: new Date().toISOString(),
    };

    StorageService.registerNewUser(newUser, password);
    onLoginSuccess(newUser);
    onClose();
  };

  // 3. Forgot Password: Step 1 - Send OTP
  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    resetAllErrors();

    if (!forgotTarget.trim()) {
      setError(`Please enter your ${recoveryChannel === 'mobile' ? 'Mobile Number' : 'Email Address'}`);
      return;
    }

    if (recoveryChannel === 'email' && !forgotTarget.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    if (recoveryChannel === 'mobile' && forgotTarget.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }

    const result = StorageService.sendOtp(forgotTarget, recoveryChannel);
    setGeneratedOtpDisplay(result.otp);
    setResendTimer(60);
    setForgotStep('verify');
    setNotice(`A 6-digit OTP code has been dispatched via ${result.target}.`);
  };

  // 4. Forgot Password: Step 2 - Verify OTP
  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    resetAllErrors();

    if (!otpCode.trim() || otpCode.trim().length !== 6) {
      setError('Please enter the 6-digit OTP code');
      return;
    }

    const result = StorageService.verifyOtp(forgotTarget, otpCode);
    if (!result.valid) {
      setError(result.message);
      return;
    }

    setForgotStep('new_password');
    setNotice('OTP code verified! Please set your new password.');
  };

  // 5. Forgot Password: Step 3 - Set New Password
  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    resetAllErrors();

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    const result = StorageService.resetPassword(forgotTarget, newPassword);
    setForgotStep('success');
    setNotice(result.message);

    setTimeout(() => {
      onLoginSuccess(result.user);
      onClose();
    }, 2200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl relative my-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          ✕
        </button>

        {/* Branding header */}
        <div className="text-center mb-5">
          <div className="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/25 mb-2.5">
            <GraduationCap className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-extrabold text-white">
            {mode === 'login' 
              ? 'Sign In to PrePilot' 
              : mode === 'register' 
                ? 'Join PrePilot Platform' 
                : 'Recover / Reset Password'}
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
            {mode === 'login' 
              ? 'Access your placement readiness profile, daily sprint & streak' 
              : mode === 'register' 
                ? 'Personalized placement recommendations and diagnostic tracking'
                : 'Reset your credentials via Mobile Number SMS OTP or Email'}
          </p>
        </div>

        {/* Tab switcher (Only shown on Login and Register) */}
        {mode !== 'forgot' && (
          <div className="flex rounded-xl bg-slate-800/80 p-1 mb-4 text-xs font-semibold border border-slate-700/50">
            <button
              onClick={() => { setMode('login'); resetAllErrors(); }}
              className={`flex-1 py-2 rounded-lg transition-all ${
                mode === 'login' ? 'bg-sky-500 text-slate-950 font-bold shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setMode('register'); resetAllErrors(); }}
              className={`flex-1 py-2 rounded-lg transition-all ${
                mode === 'register' ? 'bg-sky-500 text-slate-950 font-bold shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {error}
          </div>
        )}

        {/* Notice Alert */}
        {notice && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{notice}</span>
          </div>
        )}

        {/* 1. SIGN IN FORM */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-3.5 text-xs">
            <div>
              <label className="text-slate-300 block mb-1 font-medium flex items-center justify-between">
                <span>Email or Mobile Number</span>
                <span className="text-[10px] text-slate-500">e.g. +91 9876543210</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="student@college.edu or 9876543210"
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-slate-200 focus:outline-none focus:border-sky-500 text-xs"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-300 font-medium">Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setForgotStep('request');
                    setForgotTarget(identifier);
                    resetAllErrors();
                  }}
                  className="text-[11px] text-sky-400 hover:text-sky-300 font-semibold hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-10 py-2.5 text-slate-200 focus:outline-none focus:border-sky-500 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold transition-all shadow-lg shadow-sky-500/25 flex items-center justify-center gap-2 mt-4"
            >
              <span>Sign In to PrePilot</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* 2. REGISTER FORM */}
        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3 text-xs max-h-[60vh] overflow-y-auto pr-1 custom-scrollbar">
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Rahul Verma"
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-slate-300 block mb-1 font-medium">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@college.edu"
                    className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-medium">Mobile Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 text-xs"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-slate-300 block mb-1 font-medium">Password (min 6 chars)</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-300 block mb-1 font-medium">Target Placement Role</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 text-xs"
              >
                <option value="Software Development Engineer (SDE)">Software Development Engineer (SDE)</option>
                <option value="Data Analyst / Data Engineer">Data Analyst / Data Engineer</option>
                <option value="Frontend Developer">Frontend Developer</option>
                <option value="Backend Engineer">Backend Engineer</option>
                <option value="General IT Services (TCS, Infosys, Wipro)">General IT Services (TCS, Infosys, Wipro)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-slate-300 block mb-1 font-medium">Drive Date</label>
                <input
                  type="date"
                  value={driveDate}
                  onChange={(e) => setDriveDate(e.target.value)}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-sky-500 text-xs"
                />
              </div>
              <div>
                <label className="text-slate-300 block mb-1 font-medium">Study Hours/Day</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={dailyHours}
                  onChange={(e) => setDailyHours(parseInt(e.target.value) || 2)}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-sky-500 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold transition-all shadow-lg shadow-sky-500/25 flex items-center justify-center gap-2 mt-3"
            >
              <span>Complete Registration</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* 3. FORGOT PASSWORD / OTP RECOVERY MULTI-STEP FLOW */}
        {mode === 'forgot' && (
          <div className="space-y-4 text-xs">
            
            {/* Back button */}
            <button
              type="button"
              onClick={() => {
                if (forgotStep === 'verify') setForgotStep('request');
                else if (forgotStep === 'new_password') setForgotStep('verify');
                else { setMode('login'); resetAllErrors(); }
              }}
              className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-white transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to {forgotStep === 'request' ? 'Sign In' : 'Previous Step'}</span>
            </button>

            {/* STEP 1: Choose Channel & Enter Target */}
            {forgotStep === 'request' && (
              <form onSubmit={handleSendOtp} className="space-y-3.5">
                <div>
                  <label className="text-slate-300 block mb-1.5 font-bold">
                    Select Verification Channel:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRecoveryChannel('mobile')}
                      className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                        recoveryChannel === 'mobile'
                          ? 'bg-sky-500/10 border-sky-500 text-sky-300 font-bold shadow-sm'
                          : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Smartphone className="w-5 h-5 text-sky-400 shrink-0" />
                      <div>
                        <span className="block text-xs font-semibold">Mobile OTP</span>
                        <span className="block text-[10px] text-slate-500 font-normal">SMS code</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRecoveryChannel('email')}
                      className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                        recoveryChannel === 'email'
                          ? 'bg-sky-500/10 border-sky-500 text-sky-300 font-bold shadow-sm'
                          : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Mail className="w-5 h-5 text-indigo-400 shrink-0" />
                      <div>
                        <span className="block text-xs font-semibold">Email OTP</span>
                        <span className="block text-[10px] text-slate-500 font-normal">Inbox code</span>
                      </div>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-slate-300 block mb-1 font-medium">
                    {recoveryChannel === 'mobile' ? 'Enter Registered Mobile Number' : 'Enter Registered Email Address'}
                  </label>
                  <div className="relative">
                    {recoveryChannel === 'mobile' ? (
                      <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    ) : (
                      <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    )}
                    <input
                      type={recoveryChannel === 'mobile' ? 'tel' : 'email'}
                      required
                      value={forgotTarget}
                      onChange={(e) => setForgotTarget(e.target.value)}
                      placeholder={recoveryChannel === 'mobile' ? '+91 98765 43210' : 'student@college.edu'}
                      className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-slate-200 focus:outline-none focus:border-sky-500 text-xs"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold transition-all shadow-lg shadow-sky-500/25 flex items-center justify-center gap-2"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Send 6-Digit OTP</span>
                </button>
              </form>
            )}

            {/* STEP 2: Verify OTP Code */}
            {forgotStep === 'verify' && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                {/* Active OTP Simulation Banner */}
                {generatedOtpDisplay && (
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-sky-950/80 to-indigo-950/80 border border-sky-500/40 text-sky-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-sky-400 flex items-center gap-1">
                        <Smartphone className="w-3.5 h-3.5" />
                        Simulated {recoveryChannel === 'mobile' ? 'SMS' : 'Email'} Alert
                      </span>
                      <span className="text-[10px] text-slate-400">Just now</span>
                    </div>
                    <p className="text-xs font-medium">
                      PrePilot Security: Your 6-digit OTP is{' '}
                      <strong className="text-white font-mono bg-sky-500/20 px-1.5 py-0.5 rounded border border-sky-400/40 text-sm">
                        {generatedOtpDisplay}
                      </strong>
                    </p>
                    <p className="text-[10px] text-slate-400">Do not share this code with anyone. Valid for 10 minutes.</p>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-300 font-medium">Enter 6-Digit OTP Code</label>
                    {resendTimer > 0 ? (
                      <span className="text-[11px] text-slate-500 font-mono">Resend in {resendTimer}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => handleSendOtp(e)}
                        className="text-[11px] text-sky-400 hover:underline font-semibold flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Resend OTP</span>
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="• • • • • •"
                    className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-4 py-3 text-center font-mono text-xl tracking-[0.5em] text-sky-400 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold transition-all shadow-lg shadow-sky-500/25 flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verify OTP Code</span>
                </button>
              </form>
            )}

            {/* STEP 3: Set New Password */}
            {forgotStep === 'new_password' && (
              <form onSubmit={handleResetPassword} className="space-y-3.5">
                <div>
                  <label className="text-slate-300 block mb-1 font-medium">Create New Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-10 py-2.5 text-slate-200 focus:outline-none focus:border-sky-500 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-white"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-slate-300 block mb-1 font-medium">Confirm New Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-slate-200 focus:outline-none focus:border-sky-500 text-xs"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-all shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Update Password & Log In</span>
                </button>
              </form>
            )}

            {/* STEP 4: Success confirmation */}
            {forgotStep === 'success' && (
              <div className="py-6 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500 text-emerald-400 flex items-center justify-center mx-auto animate-bounce">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h4 className="text-base font-bold text-white">Password Updated Successfully!</h4>
                <p className="text-xs text-slate-300">
                  Your credentials have been securely updated. Logging you into PrePilot now...
                </p>
              </div>
            )}

          </div>
        )}

        {/* Quick Demo Persona Switcher Banner */}
        {mode !== 'forgot' && (
          <div className="mt-5 pt-4 border-t border-slate-800 text-center">
            <span className="text-[11px] text-slate-500 block mb-2">Or test with preset student personas:</span>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => {
                  const u = StorageService.switchToPreset('arjun');
                  onLoginSuccess(u);
                  onClose();
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-sky-300 font-medium"
              >
                Arjun (High Aptitude / Low DSA)
              </button>
              <button
                onClick={() => {
                  const u = StorageService.switchToPreset('priya');
                  onLoginSuccess(u);
                  onClose();
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-purple-300 font-medium"
              >
                Priya (High DSA / Low Aptitude)
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
