import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { passwordResetUrl } from "@/lib/password-recovery";
import { Tabs,TabsList,TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useErp } from "@/lib/erp-store";
import { pageHead } from "@/lib/page-head";
import logo from "@/assets/horizon-transparent-logo.png.asset.json";
export const Route = createFileRoute("/")({ head: () => pageHead("Sign in"), component: LoginPage });
function LoginPage() {
  const { session,cloudUser,authError,refresh,logout } = useErp(); const navigate = useNavigate();
  const [mode,setMode] = useState("signin"); const [email,setEmail] = useState(""); const [password,setPassword] = useState(""); const [name,setName] = useState(""); const [busy,setBusy] = useState(false); const [message,setMessage] = useState("");
  const [forgot,setForgot] = useState(false);
  const [mustChange,setMustChange] = useState(false); const [tempPw,setTempPw] = useState(""); const [newPw,setNewPw] = useState(""); const [confirmPw,setConfirmPw] = useState("");
  useEffect(() => { if (!cloudUser) { setMustChange(false); return; } void supabase.auth.getUser().then(({ data }) => setMustChange(data.user?.user_metadata?.["must_change_password"] === true)); },[cloudUser]);
  const changePassword = async (event: React.FormEvent) => { event.preventDefault(); if (newPw !== confirmPw) { setMessage("The two passwords are not the same");return; } if (newPw === tempPw) { setMessage("Choose a new password, not the temporary one");return; } setBusy(true); setMessage(""); const { error } = await supabase.auth.updateUser({ password: newPw, current_password: tempPw, data: { must_change_password: false } }); setBusy(false); if (error) setMessage(error.message); else { setMustChange(false); setTempPw(""); setNewPw(""); setConfirmPw(""); toast.success("Your new password is saved"); } };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email,password,options: { data: { full_name: name },emailRedirectTo: window.location.origin } }); if (error) throw error;
        setMessage("We sent a link to your email. Open it to confirm your account, then sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email,password }); if (error) throw error; setTempPw(password); await refresh();
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not sign in"); } finally { setBusy(false); }
  };
  return <main className="flex min-h-dvh items-center justify-center bg-background px-5 py-12"><div className="w-full max-w-md space-y-8"><header className="space-y-3 border-b pb-6"><div className="flex flex-col items-center gap-2"><img src={logo.url} alt="Horizon Supreme Coffee L.T.D" width={240} height={124} className="h-auto w-60" /><span className="sr-only">Horizon Supreme Coffee L.T.D</span></div><h1 className="text-xl font-semibold">{session ? `Welcome, ${session.name}` : "Your company account"}</h1></header>
    {cloudUser && mustChange ? <form onSubmit={changePassword} className="space-y-4"><h2 className="font-semibold">Choose your own password</h2><p className="text-sm text-muted-foreground">This is your first sign in. Replace the temporary password so only you know it.</p><div className="space-y-2"><Label htmlFor="temp-password">Temporary password</Label><PasswordInput id="temp-password" required value={tempPw} onChange={(e) => setTempPw(e.target.value)} autoComplete="current-password" /></div><div className="space-y-2"><Label htmlFor="new-password">New password</Label><PasswordInput id="new-password" minLength={8} required value={newPw} onChange={(e) => setNewPw(e.target.value)} autoComplete="new-password" /></div><div className="space-y-2"><Label htmlFor="confirm-new-password">Confirm new password</Label><PasswordInput id="confirm-new-password" minLength={8} required value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} autoComplete="new-password" /></div><Button className="w-full" disabled={busy}>{busy ? "Please wait…" : "Save new password"}</Button><Button type="button" variant="ghost" className="w-full" onClick={logout}>Sign out</Button>{message ? <p role="status" className="text-sm">{message}</p> : null}</form> : session ? <div className="space-y-4"><p className="text-muted-foreground">{session.role === "super_admin" ? "Super Admin" : session.role === "intake_officer" ? "Receptionist" : session.role === "accountant" ? "Cashier" : session.role === "production_manager" ? "Manager" : "Storekeeper"}</p><Button className="w-full" onClick={() => navigate({ to: session.role === "intake_officer" ? "/app/intake" : session.role === "storekeeper" ? "/app/store" : "/app/dashboard" })}>Open dashboard</Button><Button variant="outline" className="w-full" onClick={logout}>Sign out</Button></div> : forgot ? <form className="space-y-4" onSubmit={async (event) => { event.preventDefault(); setBusy(true); setMessage(""); try { const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: passwordResetUrl(window.location.origin) }); if (error) throw error; setMessage("If this email has an account, a password reset link has been sent. Check your inbox and spam folder."); } catch (error) { setMessage(error instanceof Error ? error.message : "Could not send the reset link. Please try again."); } finally { setBusy(false); } }}><h2 className="text-lg font-semibold">Reset your password</h2><div className="space-y-2"><Label htmlFor="recovery-email">Email</Label><Input id="recovery-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></div><Button className="w-full" disabled={busy}><Mail className="size-4" />{busy ? "Sending…" : "Send reset link"}</Button><Button type="button" variant="ghost" className="w-full" disabled={busy} onClick={() => { setForgot(false); setMessage(""); }}>Back to sign in</Button>{message ? <p role="status" className="text-sm">{message}</p> : null}</form> : <>
      <Tabs value={mode} onValueChange={(v) => { setMode(v);setMessage(""); }}><TabsList className="w-full"><TabsTrigger value="signin" className="flex-1">Sign in</TabsTrigger><TabsTrigger value="signup" className="flex-1">Create account</TabsTrigger></TabsList></Tabs>
      <form onSubmit={submit} className="space-y-4">{mode === "signup" ? <><div className="space-y-2"><Label htmlFor="account-name">Full names</Label><Input id="account-name" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div></> : null}<div className="space-y-2"><Label htmlFor="account-email">Email</Label><Input id="account-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={mode === "signup" ? "isimbiemelyne04@gmail.com" : "you@company.com"} /></div><div className="space-y-2"><Label htmlFor="account-password">Password</Label><PasswordInput id="account-password" minLength={8} required autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} /></div><Button className="w-full" disabled={busy}><Lock className="size-4" />{busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}</Button></form>
      {mode === "signin" ? <Button variant="link" className="h-auto px-0" onClick={() => { setForgot(true); setMessage(""); }}><Mail className="size-4" />Forgot password?</Button> : null}
      <div className="border-t pt-5"><Button variant="outline" className="w-full" onClick={async () => { const result = await lovable.auth.signInWithOAuth("google",{ redirect_uri: window.location.origin }); if (result.error) toast.error(result.error.message); }}>Continue with Google</Button></div>
      {message ? <p role="status" className="text-sm">{message}</p> : null}{cloudUser && authError ? <div className="space-y-3 border-l-2 border-warning pl-3"><p role="alert" className="text-sm">{authError}</p><div className="flex gap-2"><Button variant="outline" size="sm" onClick={refresh}>Check access</Button><Button variant="ghost" size="sm" onClick={logout}>Sign out</Button></div></div> : null}
    </>}
  </div></main>;
}
