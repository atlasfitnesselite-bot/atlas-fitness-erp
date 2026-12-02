import { useEffect, useState } from "react"
import {
  Loader2,
  ArrowLeft,
  Mail,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "@/hooks/use-toast"
import api from "../../lib/api"

const STEPS = [
  { id: "email", label: "1. Email" },
  { id: "otp", label: "2. Enter OTP" },
  { id: "reset", label: "3. New Password" },
]

export default function ForgotPassword() {
  const navigate = useNavigate()
  const [step, setStep] = useState("email") // 'email' | 'otp' | 'reset'
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState("")
  const [resendCooldown, setResendCooldown] = useState(0)

  useEffect(() => {
    if (resendCooldown <= 0) return undefined
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [resendCooldown])

  const sendOtpRequest = async (targetEmail) => {
    const trimmed = targetEmail.trim()
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMsg("Please enter a valid email address.")
      return
    }
    setIsLoading(true)
    setErrorMsg("")
    try {
      await api.post("/api/auth/forgot-password", { email: trimmed })
      setEmail(trimmed)
      setOtp("")
      setStep("otp")
      setResendCooldown(30)
      toast({
        title: "OTP Sent",
        description: `A 6-digit OTP has been sent to ${trimmed}.`,
      })
    } catch (error) {
      const msg = error.response?.data?.message || "Failed to send OTP"
      setErrorMsg(msg)
      toast({
        title: "Error",
        description: msg,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSendOtp = async (e) => {
    e.preventDefault()
    await sendOtpRequest(email)
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    const cleanOtp = otp.replace(/\D/g, "")
    if (cleanOtp.length !== 6) {
      setErrorMsg("Please enter the 6-digit OTP sent to your email.")
      return
    }
    setIsLoading(true)
    setErrorMsg("")
    try {
      await api.post("/api/auth/verify-reset-otp", { email, otp: cleanOtp })
      setOtp(cleanOtp)
      setStep("reset")
      toast({
        title: "OTP Verified",
        description: "Now enter your new password.",
      })
    } catch (error) {
      const msg = error.response?.data?.message || "Invalid or expired OTP"
      setErrorMsg(msg)
      toast({
        title: "Verification Failed",
        description: msg,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (newPassword.length < 6) {
      setErrorMsg("Password must be at least 6 characters long.")
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.")
      return
    }
    setIsLoading(true)
    setErrorMsg("")
    try {
      await api.post("/api/auth/reset-password", {
        email,
        otp,
        newPassword,
      })
      toast({
        title: "Password Updated",
        description: "Your password has been changed. Please sign in.",
      })
      navigate("/login")
    } catch (error) {
      const msg = error.response?.data?.message || "Failed to reset password"
      setErrorMsg(msg)
      toast({
        title: "Error",
        description: msg,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const currentStepIdx = STEPS.findIndex((s) => s.id === step)

  return (
    <div className="w-full">
      <Link
        to="/login"
        className="inline-flex items-center text-xs font-medium text-muted-foreground hover:text-foreground mb-4"
      >
        <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
        Back to login
      </Link>

      {/* Compact 3-Step Indicator */}
      <div className="grid grid-cols-3 gap-1.5 mb-5">
        {STEPS.map((s, idx) => {
          const isActive = idx === currentStepIdx
          const isDone = idx < currentStepIdx
          return (
            <div
              key={s.id}
              className={`rounded-md px-2 py-1 text-center text-[11px] font-medium border transition-colors ${
                isActive
                  ? "bg-red-600/15 border-red-500/50 text-red-400"
                  : isDone
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                    : "bg-muted/40 border-border text-muted-foreground"
              }`}
            >
              {s.label}
            </div>
          )
        })}
      </div>

      {errorMsg && (
        <div className="mb-4 p-3 bg-red-500/10 border-l-4 border-red-500 text-red-400 text-xs rounded-md flex items-start gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p>{errorMsg}</p>
        </div>
      )}

      {step === "email" && (
        <>
          <div className="mb-5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Forgot password?
            </h2>
            <p className="text-xs text-muted-foreground mt-1.5">
              Enter your registered email ID to receive a 6-digit verification OTP.
            </p>
          </div>

          <form onSubmit={handleSendOtp} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-email">Email ID</Label>
              <div className="relative">
                <Mail className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="reset-email"
                  type="email"
                  placeholder="atlasfitnesselite@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-red-600 hover:bg-red-700 text-white"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending OTP...
                </>
              ) : (
                "Send OTP"
              )}
            </Button>
          </form>
        </>
      )}

      {step === "otp" && (
        <>
          <div className="mb-5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Enter Email OTP
            </h2>
            <p className="text-xs text-muted-foreground mt-1.5">
              Enter the 6-digit OTP sent to{" "}
              <span className="text-foreground font-medium">{email}</span>.
            </p>
          </div>

          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-otp">6-Digit OTP</Label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="reset-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className="pl-9 text-center text-lg font-mono tracking-[0.45em]"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-red-600 hover:bg-red-700 text-white"
              disabled={isLoading || otp.length !== 6}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Verifying OTP...
                </>
              ) : (
                "Verify OTP"
              )}
            </Button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg("")
                  setStep("email")
                }}
                className="text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
              >
                Change email
              </button>
              <button
                type="button"
                disabled={isLoading || resendCooldown > 0}
                onClick={() => sendOtpRequest(email)}
                className="font-medium text-red-500 hover:text-red-400 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {resendCooldown > 0
                  ? `Resend OTP in ${resendCooldown}s`
                  : "Resend OTP"}
              </button>
            </div>
          </form>
        </>
      )}

      {step === "reset" && (
        <>
          <div className="mb-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-full px-2.5 py-0.5 mb-2.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              OTP Verified for {email}
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Set new password
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Enter your new password below.
            </p>
          </div>

          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-password">New Password</Label>
              <div className="relative">
                <Lock className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="pl-9 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <div className="relative">
                <Lock className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-9 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-red-600 hover:bg-red-700 text-white"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving Password...
                </>
              ) : (
                "Set New Password"
              )}
            </Button>
          </form>
        </>
      )}
    </div>
  )
}
