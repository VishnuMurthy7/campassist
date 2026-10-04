import { FormEvent, useEffect, useState } from "react";
import { CheckCircle2, KeyRound, LockKeyhole, LogIn, UserRound } from "lucide-react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import PublicLayout from "@/components/PublicLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCollege } from "@/contexts/CollegeContext";
import { trpc } from "@/lib/trpc";

export default function StudentLogin() {
  const [, navigate] = useLocation();
  const { college, selectCollege } = useCollege();
  const [params] = useState(() => new URLSearchParams(window.location.search));
  const resetToken = params.get("reset") ?? "";
  const resetCollegeId = Number(params.get("collegeId") ?? 0);
  const requestedMode = params.get("mode") ?? (resetToken ? "reset" : "login");
  const [mode, setMode] = useState<"login" | "change" | "forgot" | "reset">(requestedMode === "change" || requestedMode === "forgot" || requestedMode === "reset" ? requestedMode : "login");
  const [email, setEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showForgotConfirm, setShowForgotConfirm] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const { data: student, isLoading: studentLoading } = trpc.studentAuth.me.useQuery();
  const lookup = trpc.studentAuth.lookup.useQuery({ collegeId: college?.id ?? resetCollegeId, email }, { enabled: Boolean((college?.id ?? resetCollegeId) && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) });
  const resetCollege = trpc.colleges.byId.useQuery({ collegeId: resetCollegeId }, { enabled: Boolean(resetCollegeId && !college) });

  useEffect(() => {
    if (!college && resetCollege.data) selectCollege(resetCollege.data);
  }, [college, resetCollege.data, selectCollege]);

  useEffect(() => {
    if (student && mode === "login") setMode("change");
  }, [student, mode]);

  const utils = trpc.useUtils();
  const login = trpc.studentAuth.login.useMutation({ onSuccess: () => { toast.success("You are signed in as a student."); utils.studentAuth.me.invalidate(); navigate("/help"); }, onError: error => toast.error(error.message) });
  const logout = trpc.studentAuth.logout.useMutation({ onSuccess: () => { toast.success("You have been logged out."); utils.studentAuth.me.invalidate(); setMode("login"); navigate("/help"); }, onError: error => toast.error(error.message) });
  const change = trpc.studentAuth.changePassword.useMutation({ onSuccess: () => { toast.success("Password updated successfully."); setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); }, onError: error => toast.error(error.message) });
  const forgot = trpc.studentAuth.forgotPassword.useMutation({ onSuccess: () => { setForgotSent(true); setShowForgotConfirm(false); toast.success("If the account exists, a reset link will be sent to the registered email."); }, onError: error => toast.error(error.message) });
  const reset = trpc.studentAuth.resetPassword.useMutation({ onSuccess: result => { toast.success("Password reset successfully."); utils.studentAuth.me.invalidate(); if (result.student) navigate("/help"); }, onError: error => toast.error(error.message) });

  const activeCollege = college ?? resetCollege.data;
  const knownName = student?.name ?? lookup.data?.name ?? "";
  const title = mode === "change" ? "Change your password" : mode === "forgot" ? "Forgot your password?" : mode === "reset" ? "Choose a new password" : "Log in to your student account";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!activeCollege && mode !== "reset") return toast.error("Choose your college before signing in.");
    if (mode === "change") {
      if (newPassword !== confirmPassword) return toast.error("New passwords do not match.");
      change.mutate({ currentPassword, password: newPassword });
    }
    if (mode === "login") login.mutate({ collegeId: activeCollege!.id, email, password: loginPassword });
    if (mode === "forgot") forgot.mutate({ collegeId: activeCollege!.id, email: student?.email ?? email });
    if (mode === "reset") {
      if (newPassword !== confirmPassword) return toast.error("New passwords do not match.");
      reset.mutate({ token: resetToken, password: newPassword });
    }
  };

  if (studentLoading) return <PublicLayout><main className="container grid min-h-[60vh] place-items-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-2 border-[#b8891d] border-t-transparent" /></main></PublicLayout>;
  if (!activeCollege && mode !== "reset") return <PublicLayout><main className="container py-20 text-center"><h1 className="font-serif text-4xl font-semibold text-[#102a43]">Choose a college first.</h1><p className="mt-3 text-[#5c7590]">Open your college helpdesk before signing in to a student account.</p><Link href="/"><Button className="mt-7 bg-[#102a43] text-white">Find my college</Button></Link></main></PublicLayout>;

  return <PublicLayout><main className="container py-12 sm:py-16"><div className="mx-auto max-w-lg"><section className="rounded-2xl border border-[#102a43]/10 bg-white p-6 shadow-[0_18px_45px_-35px_rgba(16,42,67,.45)] sm:p-8"><span className="grid h-12 w-12 place-items-center rounded-xl bg-[#102a43] text-[#e8c569]"><LockKeyhole className="h-6 w-6" /></span><p className="mt-6 text-xs font-bold uppercase tracking-[.15em] text-[#b8891d]">{activeCollege?.name ?? "CampAssist student access"}</p><h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#102a43]">{title}</h1><p className="mt-3 text-sm leading-6 text-[#5c7590]">{mode === "login" ? "Use the registered email and the password provided by your college." : mode === "change" ? "Your name and registered email are fixed by your account. Only you can change this password." : mode === "forgot" ? "Confirm below and we will send a reset link to the registered email." : "Set a new password for your student account."}</p>
    {mode === "change" && student ? <>
      <dl className="mt-7 divide-y divide-[#102a43]/8 rounded-xl bg-[#f7f6f2] px-4"><div className="py-4"><dt className="text-xs font-bold uppercase tracking-[.13em] text-[#7e97aa]">Name</dt><dd className="mt-1 flex items-center gap-2 font-semibold text-[#102a43]"><UserRound className="h-4 w-4 text-[#b8891d]" />{student.name}</dd></div><div className="py-4"><dt className="text-xs font-bold uppercase tracking-[.13em] text-[#7e97aa]">Registered email</dt><dd className="mt-1 text-sm font-medium text-[#102a43]">{student.email}</dd></div></dl>
      <form onSubmit={submit} className="mt-7 grid gap-4"><div><Label className="mb-2 block">Previous password</Label><Input type="password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} required autoComplete="current-password" /></div><div><Label className="mb-2 block">New password</Label><Input type="password" value={newPassword} onChange={event => setNewPassword(event.target.value)} required minLength={8} autoComplete="new-password" /><p className="mt-1 text-xs text-[#7e97aa]">Use at least 8 characters including a letter and a number.</p></div><div><Label className="mb-2 block">Confirm new password</Label><Input type="password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required minLength={8} autoComplete="new-password" /></div><Button disabled={change.isPending} className="bg-[#102a43] text-white hover:bg-[#163b5c]"><KeyRound className="mr-2 h-4 w-4" />Change password</Button></form>
      <div className="mt-7 border-t border-[#102a43]/8 pt-5">{forgotSent ? <p className="text-sm leading-6 text-[#4c866c]">If the account is registered, a reset link has been requested for {student.email}.</p> : showForgotConfirm ? <div><p className="text-sm leading-6 text-[#5c7590]">Send a reset link to <strong className="text-[#102a43]">{student.email}</strong>?</p><div className="mt-3 flex gap-2"><Button type="button" onClick={() => forgot.mutate({ collegeId: student.collegeId, email: student.email })} disabled={forgot.isPending} className="bg-[#102a43] text-white">Confirm</Button><Button type="button" variant="ghost" onClick={() => setShowForgotConfirm(false)}>Cancel</Button></div></div> : <button type="button" onClick={() => setShowForgotConfirm(true)} className="text-sm font-semibold text-[#102a43] hover:text-[#b8891d]">Forgot password?</button>}</div>
      <Button type="button" variant="outline" onClick={() => logout.mutate()} className="mt-5 w-full border-[#bf616a]/30 text-[#9e3b45]">Log out</Button>
    </> : mode === "forgot" ? <form onSubmit={submit} className="mt-7 grid gap-4"><div><Label className="mb-2 block">Registered email</Label><Input type="email" value={email} onChange={event => setEmail(event.target.value)} required placeholder="student@college.edu" /></div>{forgotSent && <p className="flex gap-2 text-sm leading-6 text-[#4c866c]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />If the account exists, a reset link has been requested.</p>}<Button disabled={forgot.isPending} className="bg-[#102a43] text-white">Send reset link</Button><Button type="button" variant="ghost" onClick={() => setMode("login")}>Back to log in</Button></form> : mode === "reset" ? <form onSubmit={submit} className="mt-7 grid gap-4"><div><Label className="mb-2 block">New password</Label><Input type="password" value={newPassword} onChange={event => setNewPassword(event.target.value)} required minLength={8} autoComplete="new-password" /></div><div><Label className="mb-2 block">Confirm new password</Label><Input type="password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required minLength={8} autoComplete="new-password" /></div><Button disabled={reset.isPending} className="bg-[#102a43] text-white">Reset password</Button></form> : <form onSubmit={submit} className="mt-7 grid gap-4"><div><Label className="mb-2 block">Name</Label><Input value={knownName} readOnly placeholder="Your registered name appears here" className="bg-[#f7f6f2]" /></div><div><Label className="mb-2 block">Registered email</Label><Input type="email" value={email} onChange={event => setEmail(event.target.value)} required placeholder="student@college.edu" /></div><div><Label className="mb-2 block">Password</Label><Input type="password" value={loginPassword} onChange={event => setLoginPassword(event.target.value)} required autoComplete="current-password" placeholder="Your student password" /></div><p className="text-xs leading-5 text-[#7e97aa]">The name and registered email belong to the account created by your administrator. They cannot be changed from this screen.</p><Button disabled={login.isPending} className="bg-[#102a43] text-white hover:bg-[#163b5c]"><LogIn className="mr-2 h-4 w-4" />Log in</Button><button type="button" onClick={() => setMode("forgot")} className="text-left text-sm font-semibold text-[#102a43] hover:text-[#b8891d]">Forgot password?</button></form>}
    </section></div></main></PublicLayout>;
}
