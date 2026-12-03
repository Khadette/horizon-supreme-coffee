import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/page-head";
import { PasswordInput } from "@/components/ui/password-input";
import { isPasswordRecoveryLink } from "@/lib/password-recovery";
import logo from "@/assets/horizon-transparent-logo.png.asset.json";
const passwordLink = typeof window !== "undefined" && isPasswordRecoveryLink(window.location.hash);
export const Route = createFileRoute("/reset-password")({ head: () => pageHead("Set your password"),component: ResetPassword });
function ResetPassword() {
 const [password,setPassword] = useState(""); const [confirm,setConfirm] = useState(""); const [ready,setReady] = useState(false); const [checking,setChecking] = useState(true); const [done,setDone] = useState(false); const [message,setMessage] = useState(""); const [busy,setBusy] = useState(false);
 useEffect(() => {
   let active = true;
   let recovery = passwordLink || isPasswordRecoveryLink(window.location.hash);
   const verify = async () => {
     try {
       const { data, error } = await supabase.auth.getUser();
       if (active) { setReady(recovery && !!data.user && !error); setChecking(false); }
     } catch { if (active) { setReady(false); setChecking(false); } }
   };
   const { data: listener } = supabase.auth.onAuthStateChange((event) => {
     if (event === "PASSWORD_RECOVERY") { recovery = true; setTimeout(() => void verify(), 0); }
     if (event === "SIGNED_OUT" && active) setReady(false);
   });
   void verify();
   return () => { active = false; listener.subscription.unsubscribe(); };
 },[]);
 return <main className="flex min-h-dvh items-center justify-center bg-background px-5 py-12"><form className="w-full max-w-md space-y-5" onSubmit={async (event) => {
   event.preventDefault();
   if (!ready || busy) return;
   if (password !== confirm) { setMessage("The two passwords are not the same"); return; }
   setBusy(true); setMessage("");
   try {
     const { error } = await supabase.auth.updateUser({ password, data: { must_change_password: false } });
     if (error) throw error;
     setDone(true); setPassword(""); setConfirm("");
     await supabase.auth.signOut();
   } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save your password. Please try again."); }
   finally { setBusy(false); }
 }}><img src={logo.url} alt="Horizon Supreme Coffee L.T.D" width={240} height={121} className="mx-auto h-auto w-60" /><h1 className="text-2xl font-semibold">Set your password</h1>{checking ? <p role="status">Checking your reset link…</p> : ready && !done ? <><div className="space-y-2"><Label htmlFor="new-password">New password</Label><PasswordInput id="new-password" minLength={8} required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="confirm-password">Confirm password</Label><PasswordInput id="confirm-password" minLength={8} required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div><Button className="w-full" disabled={busy}>{busy ? "Saving…" : "Save password"}</Button></> : <p role="status">{done ? "Your password has been saved. Sign in with your new password." : "This link is missing or has expired. Request a new reset link from the sign-in page."}</p>}{message ? <p role="status" className="text-sm">{message}</p> : null}<Button variant="outline" className="w-full" asChild><Link to="/">Go to sign in</Link></Button></form></main>;
}
