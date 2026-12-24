"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { BROKER_PIN } from "../lib/broker";
import AuthModal from "../components/AuthModal";
import DealRoom from "../components/DealRoom";
import PostModal from "../components/PostModal";

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [listings, setListings] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [authModal, setAuthModal] = useState<any>(null);
  const [isBroker, setIsBroker] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [pin, setPin] = useState("");
  const [showPost, setShowPost] = useState(false);
  const [activeDeal, setActiveDeal] = useState<any>(null);

  const loadProfile = async (uid: string) => { const { data } = await supabase.from("profiles").select("*").eq("id", uid).single(); if (data) setProfile(data); };
  const loadDeals = async () => { const { data } = await supabase.from("listings").select("*").order("created_at", { ascending: false }); if (data) { setListings(data); if (activeDeal) setActiveDeal(data.find((d) => d.id === activeDeal.id) || null); } };

  useEffect(() => {
    loadDeals();
    supabase.auth.getSession().then(({ data: { session } }) => { setUser(session?.user ?? null); if (session?.user) loadProfile(session.user.id); });
    const { data: l } = supabase.auth.onAuthStateChange((ev, s) => { setUser(s?.user ?? null); if (s?.user) loadProfile(s.user.id); else setProfile(null); if (ev === "PASSWORD_RECOVERY") setAuthModal("RESET"); });
    return () => l.subscription.unsubscribe();
  }, []);

  const updateAdmin = async (id: string, updates: any) => { await supabase.from("listings").update(updates).eq("id", id); loadDeals(); };
  const visible = listings.filter((d) => (isBroker || d.status === "APPROVED" || d.user_id === user?.id) && (filter === "MY_DEALS" ? user && d.user_id === user.id : (filter === "ALL" || d.type === filter) && (d.title.toLowerCase().includes(search.toLowerCase()) || d.country.toLowerCase().includes(search.toLowerCase()) || d.company.toLowerCase().includes(search.toLowerCase()))));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-emerald-500 flex items-center justify-center font-extrabold text-slate-950 text-lg">TE</div><div><h1 className="font-bold text-lg">AfriGlobal Trade</h1><p className="text-xs text-slate-400">Direct Buyer-Seller Trade • 3% Broker Protection</p></div></div>
        <div className="flex flex-wrap items-center gap-2">
          {!isBroker ? <button onClick={() => setShowPin(!showPin)} className="px-3 py-1.5 text-xs rounded border border-slate-700 text-slate-300">Broker Admin</button> : <button onClick={() => setIsBroker(false)} className="px-3 py-1.5 text-xs font-bold rounded bg-amber-400 text-slate-950">★ Exit Broker</button>}
          {user ? (<><span className="text-xs text-emerald-400 font-semibold">☁ {profile?.company_name || user.email}</span><button onClick={() => setShowPost(true)} className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-500 text-slate-950">+ Post Deal</button><button onClick={() => supabase.auth.signOut()} className="px-3 py-2 text-xs rounded bg-slate-800">Logout</button></>) : (<><button onClick={() => setAuthModal("LOGIN")} className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-600">Login / Recover</button><button onClick={() => setAuthModal("SIGNUP")} className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-500 text-slate-950">Create Account</button></>)}
        </div>
      </header>

      {showPin && !isBroker && <div className="bg-slate-800 text-white px-6 py-2.5 flex justify-end gap-2 text-sm"><input type="password" placeholder="Broker PIN" value={pin} onChange={(e) => setPin(e.target.value)} className="px-2 py-1 rounded bg-white text-slate-900 w-28" /><button onClick={() => { if (pin === BROKER_PIN) { setIsBroker(true); setShowPin(false); setPin(""); } else alert("Wrong PIN"); }} className="px-3 py-1 bg-emerald-500 text-slate-950 font-bold rounded">Unlock</button></div>}

      <section className="bg-slate-900 text-white py-10 px-6 border-t border-slate-800 text-center">
        <h2 className="text-3xl font-bold mb-2">Verified Global Trade & Cargo Arrival Tracking</h2>
        <p className="text-slate-300 mb-6 text-sm">97% paid directly between Buyer & Seller. 3% TE Broker fee unlocks contacts & escrow tracking.</p>
        <div className="flex flex-col sm:flex-row gap-2 max-w-2xl mx-auto"><input placeholder="Search product, country, or company..." value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 px-4 py-3 rounded-lg bg-white text-slate-900" /><select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-4 py-3 rounded-lg bg-emerald-500 text-slate-950 font-semibold"><option value="ALL">All Deals</option><option value="SELL">Supplier Offers</option><option value="BUY">Buyer Requests</option>{user && <option value="MY_DEALS">My Cloud Deals</option>}</select></div>
      </section>

      <main className="max-w-5xl mx-auto py-8 px-6">
        <h3 className="text-xl font-bold mb-5">Global Trade & Tracking Board ({visible.length})</h3>
        <div className="grid md:grid-cols-2 gap-4">
          {visible.map((d) => (
            <div key={d.id} className="bg-white p-5 rounded-xl border shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex justify-between text-xs mb-2"><div className="flex gap-1.5"><span className={`font-bold px-2 py-0.5 rounded ${d.type === "SELL" ? "bg-blue-100 text-blue-800" : "bg-amber-100 text-amber-800"}`}>{d.type === "SELL" ? "FOR SALE" : "WANT TO BUY"}</span>{d.is_verified && <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">✓ Verified</span>}{d.status !== "APPROVED" && <span className="bg-red-100 text-red-800 font-bold px-2 py-0.5 rounded">{d.status}</span>}</div><span className="text-slate-500">{d.country}</span></div>
                <h4 className="font-bold text-lg">{d.title}</h4>
                <p className="text-emerald-600 font-semibold my-1">{d.price}</p>
                <p className="text-xs text-slate-500 mb-2">Stage: <strong>{d.deal_stage || "1. Inquiry Open"}</strong> • 3% Fee: <strong>{d.commission_status || "UNPAID"}</strong></p>
                {d.estimated_arrival && <p className="text-xs bg-blue-50 text-blue-900 font-semibold px-2.5 py-1 rounded mb-2">🚚 {d.shipment_status} • Arrives: {d.estimated_arrival}</p>}
                {isBroker && <div className="flex gap-1.5 mb-3 p-2 bg-amber-50 border rounded text-xs">{d.status !== "APPROVED" && <button onClick={() => updateAdmin(d.id, { status: "APPROVED" })} className="px-2 py-1 bg-emerald-600 text-white rounded font-bold">Approve</button>}<button onClick={() => updateAdmin(d.id, { is_verified: !d.is_verified })} className="px-2 py-1 bg-blue-600 text-white rounded font-bold">{d.is_verified ? "Unverify" : "Verify"}</button><button onClick={() => updateAdmin(d.id, { commission_status: "PAID", contact_unlocked: true })} className="px-2 py-1 bg-purple-700 text-white rounded font-bold">Confirm 3% Paid</button></div>}
              </div>
              <div className="pt-3 border-t flex justify-between items-center"><span className="text-xs text-slate-600">{d.company}</span><button onClick={() => (user || isBroker ? setActiveDeal(d) : setAuthModal("LOGIN"))} className="text-sm font-semibold bg-slate-100 hover:bg-emerald-500 px-3 py-1.5 rounded-lg">{user || isBroker ? "Deal Room & Tracking →" : "Login →"}</button></div>
            </div>
          ))}
        </div>
      </main>

      {authModal && <AuthModal mode={authModal} setMode={setAuthModal} />}
      {showPost && <PostModal user={user} profile={profile} onClose={() => setShowPost(false)} onSaved={loadDeals} />}
      {activeDeal && <DealRoom deal={activeDeal} user={user} profile={profile} isBroker={isBroker} onClose={() => setActiveDeal(null)} onRefresh={loadDeals} />}
    </div>
  );
}
