"use client";
import { useState } from "react";
import { supabase } from "../lib/supabase";

export default function AuthModal({ mode, setMode }: any) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState("");
  const [country, setCountry] = useState("");
  const [phone, setPhone] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [msg, setMsg] = useState("");

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) return setMsg("Please accept the 3% Broker Commission Agreement.");
    const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
    if (error) return setMsg(error.message);
    if (data.user) {
      await supabase.from("profiles").upsert([{ id: data.user.id, full_name: fullName, company_name: company, country, phone, email, agreed_terms: true }]);
      setMsg("Verification email sent! Check your inbox (or Spam) and click the link to verify your account.");
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return setMsg(error.message);
    if (data.user && !data.user.email_confirmed_at) { await supabase.auth.signOut(); return setMsg("Verify your email first!"); }
    setMode(null);
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    setMsg(error ? error.message : "Recovery link sent! Open your email on any new phone or PC to reset your password.");
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) setMsg(error.message); else { alert("Password updated!"); setMode(null); }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl space-y-3 text-sm">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-lg">{mode === "LOGIN" ? "Cloud Account Login" : mode === "SIGNUP" ? "Create Verified Account" : mode === "FORGOT" ? "Recover Account / Password" : "Set New Password"}</h3>
          <button onClick={() => setMode(null)} className="font-bold text-xl">×</button>
        </div>
        <p className="text-xs text-slate-500">☁ Lost your phone? Log in from any new phone or PC with your email to restore all deals, chats, and shipments.</p>
        {msg && <p className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">{msg}</p>}

        {mode === "SIGNUP" && (
          <form onSubmit={handleSignUp} className="space-y-2">
            <input required placeholder="Full Legal Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full border rounded-lg p-2" />
            <input required placeholder="Company Name" value={company} onChange={(e) => setCompany(e.target.value)} className="w-full border rounded-lg p-2" />
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="Country" value={country} onChange={(e) => setCountry(e.target.value)} className="w-full border rounded-lg p-2" />
              <input required placeholder="Phone / WhatsApp" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border rounded-lg p-2" />
            </div>
            <input required type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border rounded-lg p-2" />
            <input required type="password" minLength={6} placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border rounded-lg p-2" />
            <div className="flex items-start gap-2 text-xs bg-slate-50 p-2 rounded border">
              <input type="checkbox" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5" />
              <span>I agree to the mandatory <strong>3% Broker Commission deduction</strong> on every deal (97% paid directly between Buyer & Seller).</span>
            </div>
            <button type="submit" className="w-full py-2.5 bg-emerald-500 font-bold rounded-lg">Register & Verify Email</button>
            <p className="text-xs text-center">Have an account? <button type="button" onClick={() => setMode("LOGIN")} className="text-emerald-700 font-bold underline">Login</button></p>
          </form>
        )}

        {mode === "LOGIN" && (
          <form onSubmit={handleLogin} className="space-y-2.5">
            <input required type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border rounded-lg p-2.5" />
            <input required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border rounded-lg p-2.5" />
            <div className="text-right"><button type="button" onClick={() => setMode("FORGOT")} className="text-xs text-emerald-700 font-semibold underline">Forgot Password / Lost Phone?</button></div>
            <button type="submit" className="w-full py-2.5 bg-emerald-500 font-bold rounded-lg">Login</button>
            <p className="text-xs text-center">New user? <button type="button" onClick={() => setMode("SIGNUP")} className="text-emerald-700 font-bold underline">Create Account</button></p>
          </form>
        )}

        {mode === "FORGOT" && (
          <form onSubmit={handleForgot} className="space-y-2.5">
            <input required type="email" placeholder="Registered Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border rounded-lg p-2.5" />
            <button type="submit" className="w-full py-2.5 bg-emerald-500 font-bold rounded-lg">Send Recovery Link</button>
            <p className="text-xs text-center"><button type="button" onClick={() => setMode("LOGIN")} className="text-emerald-700 font-bold underline">← Back to Login</button></p>
          </form>
        )}

        {mode === "RESET" && (
          <form onSubmit={handleReset} className="space-y-2.5">
            <input required type="password" minLength={6} placeholder="Enter New Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border rounded-lg p-2.5" />
            <button type="submit" className="w-full py-2.5 bg-emerald-500 font-bold rounded-lg">Save New Password</button>
          </form>
        )}
      </div>
    </div>
  );
}
