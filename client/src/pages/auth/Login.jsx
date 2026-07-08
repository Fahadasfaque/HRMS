import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '../../components/ui/card';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '../../components/ui/input-otp';
import { ShieldCheck, Mail, KeyRound, Sparkles, Loader2 } from 'lucide-react';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: Password Fallback
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { loginWithPassword, requestOtp, verifyOtp } = useAuth();
  const navigate = useNavigate();

  // Countdown timer for OTP resend
  useEffect(() => {
    let interval = null;
    if (step === 2 && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setCanResend(true);
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    if (!email) return;

    setLoading(true);
    setError('');
    try {
      await requestOtp(email);
      setStep(2);
      setTimer(60);
      setCanResend(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP. Please verify email.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    if (e) e.preventDefault();
    if (!otpCode || otpCode.length < 6) return;

    setLoading(true);
    setError('');
    try {
      await verifyOtp(email, otpCode);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    setError('');
    try {
      await loginWithPassword(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const triggerResend = () => {
    if (!canResend) return;
    handleRequestOtp(null);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background select-none">
      {/* LEFT SIDE: GLOWING GRADIENT HEADER */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-tr from-primary via-indigo-600 to-secondary text-white relative overflow-hidden">
        {/* Animated backdrop particles */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.05),transparent)] pointer-events-none" />
        <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-white/5 blur-3xl pointer-events-none" />
        
        <div className="flex items-center gap-3 relative z-10">
          <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center font-bold text-xl backdrop-blur-md">
            M
          </div>
          <span className="font-bold text-lg font-display tracking-wide">Mobi HR</span>
        </div>

        <div className="space-y-6 relative z-10 max-w-lg">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/10 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md">
            <Sparkles className="h-4 w-4 text-amber-300 animate-pulse" />
            <span>India's Premier HR Operations Suite</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black font-display leading-[1.1] tracking-tight">
            Seamless Employee Management, Simplified.
          </h1>
          <p className="text-white/80 leading-relaxed text-sm">
            Experience Mobi HR self-service dashboard, integrated OTP security, dynamic leave conflict trackers, and automated payslip disburser. Built for modern businesses.
          </p>
        </div>

        <div className="text-xs text-white/50 relative z-10">
          &copy; 2026 Mobi HR. All rights reserved.
        </div>
      </div>

      {/* RIGHT SIDE: AUTH PANELS */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <Card className="w-full max-w-md border-border/50 shadow-lg">
          <CardHeader className="space-y-1">
            <div className="flex lg:hidden flex-col items-center gap-2 mb-2 animate-in fade-in slide-in-from-bottom-2">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-bold text-xl shadow-md shadow-primary/20">
                M
              </div>
              <span className="font-bold text-base font-display tracking-wide text-foreground">Mobi HR</span>
            </div>
            <CardTitle className="text-2xl font-bold font-display text-center">Welcome Back</CardTitle>
            <CardDescription className="text-center">
              {step === 1 && 'Enter your company email to request a secure OTP'}
              {step === 2 && `We sent a 6-digit verification code to ${email}`}
              {step === 3 && 'Sign in using your account password'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {error && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md text-xs text-destructive font-medium text-center">
                {error}
              </div>
            )}

            {/* STEP 1: REQUEST OTP */}
            {step === 1 && (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Work Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="e.g. rohan@mobihr.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
                <Button type="submit" disabled={loading || !email} className="w-full font-display bg-gradient-to-r from-primary to-secondary text-white">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ShieldCheck className="h-4 w-4 mr-2" />}
                  Request Login OTP
                </Button>
              </form>
            )}

            {/* STEP 2: VERIFY OTP */}
            {step === 2 && (
              <form onSubmit={handleVerifyOtp} className="space-y-6 flex flex-col items-center">
                <div className="space-y-2 w-full text-center">
                  <Label className="text-center inline-block mb-2">6-Digit Verification Code</Label>
                  <div className="flex justify-center">
                    <InputOTP
                      maxLength={6}
                      value={otpCode}
                      onChange={setOtpCode}
                      onComplete={() => {}}
                    >
                      <InputOTPGroup>
                        <InputOTPSlot index={0} />
                        <InputOTPSlot index={1} />
                        <InputOTPSlot index={2} />
                        <InputOTPSlot index={3} />
                        <InputOTPSlot index={4} />
                        <InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                </div>

                <div className="w-full space-y-3">
                  <Button
                    type="submit"
                    disabled={loading || otpCode.length < 6}
                    className="w-full font-display"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                    Verify & Login
                  </Button>

                  <div className="flex items-center justify-between text-xs px-1">
                    <button
                      type="button"
                      onClick={triggerResend}
                      disabled={!canResend}
                      className={`font-semibold ${
                        canResend ? 'text-primary hover:underline' : 'text-muted-foreground cursor-not-allowed'
                      }`}
                    >
                      Resend OTP Code
                    </button>
                    <span className="text-muted-foreground">
                      {!canResend && `Resend in ${timer}s`}
                    </span>
                  </div>
                </div>
              </form>
            )}

            {/* STEP 3: PASSWORD LOGIN */}
            {step === 3 && (
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email-pw">Work Email</Label>
                  <Input
                    id="email-pw"
                    type="email"
                    placeholder="e.g. rohan@mobihr.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
                <Button type="submit" disabled={loading || !email || !password} className="w-full font-display">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Sign In
                </Button>
              </form>
            )}
          </CardContent>

          <CardFooter className="flex flex-col border-t p-6 gap-3 bg-muted/10 rounded-b-lg">
            {step === 1 && (
              <Button variant="link" size="sm" onClick={() => setStep(3)} className="text-xs text-muted-foreground hover:text-foreground">
                Or login with account password
              </Button>
            )}
            {step === 2 && (
              <button
                onClick={() => {
                  setStep(1);
                  setOtpCode('');
                }}
                className="text-xs text-primary hover:underline font-semibold"
              >
                Go back to email request
              </button>
            )}
            {step === 3 && (
              <Button variant="link" size="sm" onClick={() => setStep(1)} className="text-xs text-primary font-semibold hover:underline">
                Login via secure Email OTP
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default Login;
