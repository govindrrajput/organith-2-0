import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Lock, Mail } from 'lucide-react';
import { api, extractErrorMessage } from '../../api/client';
import { useAppStore } from '../../store/useAppStore';
import { toTitleCaseInput } from '../../utils/format';

export function LoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setUser = useAppStore((s) => s.setUser);
  const showToast = useAppStore((s) => s.showToast);
  const [mode, setMode] = useState('password');
  const [form, setForm] = useState({ email: '', password: '' });
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  const finishLogin = (user) => {
    setUser(user);
    queryClient.invalidateQueries({ queryKey: ['cart'] });
    showToast('Welcome back!');
    const isStaff = ['ADMIN', 'MANAGER', 'INVENTORY_MANAGER', 'ORDER_MANAGER'].includes(user.role_code);
    navigate(isStaff ? '/admin' : '/account');
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login/', form);
      finishLogin(res.data.user);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Invalid email or password'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (!form.email.trim()) return;
    setLoading(true);
    try {
      await api.post('/auth/otp/request/', { email: form.email.trim() });
      setOtpSent(true);
      showToast('If eligible, a 6-digit OTP has been sent to your email.');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not send OTP'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/otp/verify/', { email: form.email.trim(), otp: otp.trim() });
      finishLogin(res.data.user);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Invalid or expired OTP'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="glass-panel rounded-[2rem] p-8 space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">Welcome Back</p>
          <h1 className="font-display text-4xl font-bold text-forest">Sign In</h1>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 rounded-full border border-forest/10 bg-white/50 p-1 dark:bg-white/5">
          <button
            type="button"
            onClick={() => { setMode('password'); setOtpSent(false); }}
            className={`rounded-full py-2 text-xs font-semibold transition ${mode === 'password' ? 'bg-forest text-ivory shadow-sm' : 'text-charcoal-muted hover:text-forest'}`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => setMode('otp')}
            className={`rounded-full py-2 text-xs font-semibold transition ${mode === 'otp' ? 'bg-forest text-ivory shadow-sm' : 'text-charcoal-muted hover:text-forest'}`}
          >
            Email OTP
          </button>
        </div>

        {mode === 'password' ? (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-forest">Email</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-glass" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-forest">Password</label>
              <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-glass" />
            </div>
            <div className="flex justify-end text-xs">
              <Link to="/auth/forgot-password" className="font-medium text-forest hover:underline">Forgot password?</Link>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              <Lock className="h-4 w-4" />
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        ) : !otpSent ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-forest">Email Address</label>
              <input type="email" required placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-glass" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              <Mail className="h-4 w-4" />
              {loading ? 'Sending OTP...' : 'Send 6-Digit OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <p className="text-center text-xs text-charcoal-muted">
              Enter the 6-digit code sent to <strong className="text-forest">{form.email}</strong>
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              placeholder="123456"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="input-glass text-center text-xl font-bold tracking-[0.4em] tabular-nums"
            />
            <button type="submit" disabled={loading || otp.length !== 6} className="btn-primary w-full">
              <CheckCircle2 className="h-4 w-4" />
              {loading ? 'Verifying...' : 'Verify & Sign In'}
            </button>
            <button type="button" onClick={handleRequestOtp} className="w-full text-center text-xs font-medium text-forest hover:underline">
              Resend OTP
            </button>
          </form>
        )}

        <p className="text-center text-xs text-charcoal-muted">
          New to Organith?{' '}
          <Link to="/auth/register" className="font-semibold text-forest hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const showToast = useAppStore((s) => s.showToast);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    mobile_number: '',
    password: '',
    confirm_password: '',
    terms_accepted: true,
  });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/register/', form);
      setDone(true);
      showToast('Check your email for the verification link.');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not register account'), 'error');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="glass-panel rounded-[2rem] p-8 text-center space-y-4">
          <Mail className="mx-auto h-10 w-10 text-forest" />
          <h1 className="font-display text-3xl font-bold text-forest">Verify Your Email</h1>
          <p className="text-sm text-charcoal-muted">
            If this email is eligible, a verification link has been sent to your inbox. Please check your spam or promotions folder if you don&apos;t see it shortly.
          </p>
          <Link to="/auth/login" className="btn-primary w-full">Go to Sign In</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="glass-panel rounded-[2rem] p-8 space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">Join Organith</p>
          <h1 className="font-display text-4xl font-bold text-forest">Create Account</h1>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <input required placeholder="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: toTitleCaseInput(e.target.value) })} className="input-glass" autoCapitalize="words" />
          <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-glass" />
          <input placeholder="Mobile Number (+91...)" value={form.mobile_number} onChange={(e) => setForm({ ...form, mobile_number: e.target.value })} className="input-glass" />
          <input required type="password" minLength={8} placeholder="Password (min 8 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-glass" />
          <input required type="password" placeholder="Confirm Password" value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} className="input-glass" />
          <label className="flex items-center gap-2 text-xs text-charcoal-muted">
            <input type="checkbox" checked={form.terms_accepted} onChange={(e) => setForm({ ...form, terms_accepted: e.target.checked })} />
            I accept the <Link to="/terms-and-conditions" className="text-forest underline">Terms & Conditions</Link>
          </label>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Creating...' : 'Create Account'}
          </button>
        </form>
        <p className="text-center text-xs text-charcoal-muted">
          Already have an account? <Link to="/auth/login" className="font-semibold text-forest hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState('verifying');
  const [msg, setMsg] = useState('');
  const requestedRef = useRef(false);

  useEffect(() => {
    if (requestedRef.current) return;
    requestedRef.current = true;
    if (!token) {
      setStatus('error');
      setMsg('Verification token is missing.');
      return;
    }
    api
      .post('/auth/verify-email/', { token })
      .then((res) => {
        setStatus('ok');
        setMsg(res.data.message);
      })
      .catch((err) => {
        setStatus('error');
        setMsg(extractErrorMessage(err, 'Verification link is invalid or expired.'));
      });
  }, [token]);

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <div className="glass-panel rounded-[2rem] p-8 space-y-4">
        <CheckCircle2 className={`mx-auto h-10 w-10 ${status === 'ok' ? 'text-forest' : 'text-charcoal-soft'}`} />
        <h1 className="font-display text-3xl font-bold text-forest">
          {status === 'verifying' ? 'Verifying...' : status === 'ok' ? 'Email Verified' : 'Verification Failed'}
        </h1>
        <p className="text-sm text-charcoal-muted">{msg}</p>
        <Link to="/auth/login" className="btn-primary w-full">Sign In</Link>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await api.post('/auth/forgot-password/', { email });
    setDone(true);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="glass-panel rounded-[2rem] p-8 space-y-5">
        <h1 className="font-display text-3xl font-bold text-forest text-center">Reset Password</h1>
        {done ? (
          <p className="text-sm text-charcoal-muted text-center">
            If an account matches that email, a single-use reset link has been sent.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input required type="email" placeholder="Your account email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-glass" />
            <button type="submit" className="btn-primary w-full">Send Reset Link</button>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const showToast = useAppStore((s) => s.showToast);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/reset-password/', {
        token: params.get('token') || '',
        password,
        confirm_password: confirm,
      });
      showToast('Password updated. You can sign in now.');
      navigate('/auth/login');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="glass-panel rounded-[2rem] p-8 space-y-5">
        <h1 className="font-display text-3xl font-bold text-forest text-center">Choose New Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input required type="password" minLength={8} placeholder="New Password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-glass" />
          <input required type="password" placeholder="Confirm New Password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="input-glass" />
          <button type="submit" className="btn-primary w-full">Update Password</button>
        </form>
      </div>
    </div>
  );
}
