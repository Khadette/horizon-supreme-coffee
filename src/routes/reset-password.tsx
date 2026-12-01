import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/page-head";
const passwordLink = typeof window !== "undefined" && /(?:^|&)type=(?:recovery|invite)(?:&|$)/.test(window.location.hash.slice(1));
export const Route = createFileRoute("/reset-password")({ head: () => pageHead("Set your password"),component: ResetPassword });
function ResetPassword() {
 const [password,setPassword] = useState(""); const [confirm,setConfirm] = useState(""); const [ready,setReady] = useState(false); const [done,setDone] = useState(false); const [message,setMessage] = useState(""); const [busy,setBusy] = useState(false);
 useEffect(() => { void supabase.auth.getUser().then(({ data }) => setReady(passwordLink && !!data.user)); },[]);
 return <main className="flex min-h-dvh items-center justify-center p-6"><form className="w-full max-w-md space-y-5" onSubmit={async (event) => { event.preventDefault(); if (!ready || password !== confirm) return;setBusy(true); const { error } = await supabase.auth.updateUser({ password }); setBusy(false); if (error) setMessage(error.message);else { setDone(true);setMessage("Password saved. You can now sign in."); } }}><h1 className="text-2xl font-semibold">Set your password</h1>{ready && !done ? <><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" minLength={8} required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /><Label htmlFor="confirm-password">Confirm password</Label><Input id="confirm-password" type="password" minLength={8} required value={confirm} onChange={(e) => setConfirm(e.target.value)} /><Button disabled={busy || password !== confirm}>Save password</Button></> : <p>{done ? "Your password has been saved." : "Open the password reset or invitation link from your email."}</p>}{message ? <p role="status">{message}</p> : null}<Button variant="outline" asChild><Link to="/">Go to sign in</Link></Button></form></main>;
}
