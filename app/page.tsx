"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import AuthModal from "../components/AuthModal";
import DealRoom from "../components/DealRoom";
import PostModal from "../components/PostModal";
import VerifyModal from "../components/VerifyModal";

const CATEGORIES = ["ALL", "Agriculture", "Electronics", "Auto & Parts", "Construction", "Textiles", "Minerals"];

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [listings, setListings] = useState<any[]>([]);
  const [pendingUsers, setPendingUsers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [authModal, setAuthModal] = useState<any>(null);
  const [showPost, setShowPost] = useState(false);
  const [showVerify, setShowVerify] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [activeDeal, setActiveDeal] = useState<any>(null);

  const isAdmin = profile?.role === "admin";
  const isVerified = profile?.verification_status === "verified" || isAdmin;

  const loadProfile = async (uid: string) => {
    const { data } = await supabase.from("profiles").select("*").eq("id", uid).single();
    if (data) {
      setProfile(data);
      if (data.role === "admin") loadPendingUsers();
    }
  };

  const loadPendingUsers = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .in("verification_status", ["pending", "unverified"])
      .order("created_at", { ascending: false });
    if (data) setPendingUsers(data);
  };

  const loadDeals = async () => {
    const { data } = await supabase.from("listings").select("*").order("created_at", { ascending: false });
    if (data) setListings(data);
  };

  useEffect(() => {
    loadDeals();
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) loadProfile(session.user.id);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) loadProfile(session.user.id);
      else setProfile(null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const handleVerifyDecision = async (targetUserId: string, status: "verified" | "rejected") => {
    await supabase.from("profiles").update({ verification_status: status }).eq("id", targetUserId);
    loadPendingUsers();
  };

  const handleViewKycDoc = async (path: string) => {
    if (!path) return alert("No document uploaded yet.");
    const { data } = await supabase.storage.from("kyc-documents").createSignedUrl(path, 300);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  };

  const handleDeleteListing = async (id: string) => {
    if (!confirm("Delete this listing permanently?")) return;
    await supabase.from("listings").delete().eq("id", id);
    loadDeals();
  };

  const handleOpenDeal = (item: any) => {
    if (!user) return setAuthModal("login");
    if (!isVerified) {
      alert("Online Verification Required: Please verify your ID or Business License before entering a Deal Room & DM Chat.");
      return setShowVerify(true);
    }
    setActiveDeal(item);
  };

  const handlePostClick = () => {
    if (!user) return setAuthModal("login");
    if (!isVerified) {
      alert("Online Verification Required: Complete your KYC/Business verification first to post listings.");
      return setShowVerify(true);
    }
    setShowPost(true);
  };

  const filteredListings = listings.filter((item) => {
    const matchesSearch =
      item.title?.toLowerCase().includes(search.toLowerCase()) ||
      item.company?.toLowerCase().includes(search.toLowerCase()) ||
      item.country?.toLowerCase().includes(search.toLowerCase());
    const matchesCat = categoryFilter === "ALL" || item.category === categoryFilter;
    const matchesType = typeFilter === "ALL" || item.type === typeFilter;
    return matchesSearch && matchesCat && matchesType;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="AfriGlobal Trade" className="w-10 h-10 rounded-lg object-cover border border-emerald-500/40" />
            <div>
              <h1 className="font-extrabold text-base sm:text-lg tracking-tight leading-none">AfriGlobal Trade</h1>
              <p className="text-[10px] text-emerald-400 font-bold tracking-wider uppercase mt-0.5">Verified B2B & Escrow Marketplace</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isAdmin && (
              <button onClick={() => setShowAdminPanel(!showAdminPanel)} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-3 py-1.5 rounded-lg text-xs">
                ★ Admin Control ({pendingUsers.length})
              </button>
            )}
            <button onClick={handlePostClick} className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-1.5 rounded-lg text-xs">
              + Post Deal
            </button>
            {user ? (
              <>
                <button onClick={() => setShowVerify(true)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${isVerified ? "border-emerald-500/50 text-emerald-300 bg-emerald-950/50" : "border-amber-500 text-amber-300 bg-amber-950/60"}`}>
                  {isVerified ? "✓ Verified Account" : "⚠ Verify Account"}
                </button>
                <button onClick={() => supabase.auth.signOut()} className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg text-xs font-bold">
                  Logout
                </button>
              </>
            ) : (
              <>
                <button onClick={() => setAuthModal("login")} className="bg-slate-800 hover:bg-slate-700 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold">Login / Recover</button>
                <button onClick={() => setAuthModal("signup")} className="bg-white text-slate-950 hover:bg-slate-200 px-3.5 py-1.5 rounded-lg text-xs font-extrabold">Create Account</button>
              </>
            )}
          </div>
        </div>
      </header>

      {isAdmin && showAdminPanel && (
        <section className="bg-amber-50 border-b border-amber-200 py-5 px-4">
          <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-extrabold text-sm text-amber-950 uppercase">★ Admin Verification Queue</h2>
              <button onClick={() => setShowAdminPanel(false)} className="text-xs font-bold text-amber-800">Close</button>
            </div>
            {pendingUsers.length === 0 ? (
              <p className="text-xs text-amber-800">No pending user verifications right now.</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {pendingUsers.map((u) => (
                  <div key={u.id} className="bg-white border border-amber-200 rounded-xl p-3 shadow-sm text-xs space-y-2">
                    <div className="font-bold text-slate-900">{u.full_name || u.email}</div>
                    <div className="text-slate-600">{u.company_name || "Individual"} • {u.country || "N/A"} • {u.phone || ""}</div>
                    <div className="flex gap-2 pt-1">
                      {u.id_document_url && <button onClick={() => handleViewKycDoc(u.id_document_url)} className="bg-slate-100 text-slate-800 px-2.5 py-1 rounded font-bold">View ID</button>}
                      <button onClick={() => handleVerifyDecision(u.id, "verified")} className="bg-emerald-600 text-white px-2.5 py-1 rounded font-bold">Approve</button>
                      <button onClick={() => handleVerifyDecision(u.id, "rejected")} className="bg-red-600 text-white px-2.5 py-1 rounded font-bold">Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
      <section className="bg-slate-900 text-white py-10 px-4">
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <span className="inline-block bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] font-extrabold px-3 py-1 rounded-full">
            3% ESCROW PROTECTION • VERIFIED EXPORTERS & IMPORTERS
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold">Source & Trade Across Africa & The World</h2>
          <p className="text-slate-300 text-xs sm:text-sm max-w-2xl mx-auto">
            Connect directly with KYC-verified suppliers and buyers. Protected by 3% AfriGlobal Trade Escrow & live cargo tracking.
          </p>
          <div className="bg-white rounded-xl p-1.5 flex flex-col sm:flex-row shadow-xl max-w-3xl mx-auto">
            <input type="text" placeholder="Search coffee, electronics, spare parts, country, or supplier..." value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 px-4 py-2.5 text-slate-900 text-sm outline-none" />
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-2.5 text-slate-700 text-sm font-semibold border-t sm:border-t-0 sm:border-l outline-none">
              <option value="ALL">All Deals</option>
              <option value="SELL">For Sale (Supply)</option>
              <option value="BUY">Buyer Requests</option>
            </select>
            <button onClick={loadDeals} className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-2.5 rounded-lg text-sm">Search</button>
          </div>
        </div>
      </section>

      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-2 overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button key={cat} onClick={() => setCategoryFilter(cat)} className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${categoryFilter === cat ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-8 flex-1 w-full">
        <div className="flex justify-between items-center mb-5">
          <h3 className="font-extrabold text-base sm:text-lg text-slate-900">Global Trade & Tracking Board ({filteredListings.length})</h3>
          {user && !isVerified && (
            <button onClick={() => setShowVerify(true)} className="text-xs font-bold text-amber-800 bg-amber-100 px-3 py-1.5 rounded-lg">
              Complete Verification to Post or Chat →
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredListings.map((item) => (
            <div key={item.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col">
              <div className="h-44 bg-slate-100 relative flex items-center justify-center">
                {item.image_url ? (
                  <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center text-slate-400">
                    <div className="text-3xl">📦</div>
                    <div className="text-[11px] font-bold mt-1">{item.category || "Global Cargo"}</div>
                  </div>
                )}
                <span className={`absolute top-2.5 left-2.5 text-[10px] font-extrabold px-2.5 py-1 rounded ${item.type === "BUY" ? "bg-blue-600 text-white" : "bg-emerald-600 text-white"}`}>
                  {item.type === "BUY" ? "BUYER REQUEST" : "FOR SALE"}
                </span>
                <span className="absolute top-2.5 right-2.5 bg-slate-900/80 text-white text-[10px] font-bold px-2 py-1 rounded">{item.country}</span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-[11px] font-bold text-emerald-700 uppercase">{item.category || "General Trade"}</div>
                  <h4 className="font-extrabold text-sm text-slate-900 line-clamp-2 mt-0.5">{item.title}</h4>
                  <div className="text-base font-extrabold text-slate-950 mt-2">{item.price}</div>
                  <div className="text-xs text-slate-500">MOQ: {item.moq || "1 Unit"}</div>
                </div>

                <div className="pt-2 border-t space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 truncate">✓ {item.company || "Verified Trader"}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">{item.status}</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleOpenDeal(item)} className="flex-1 bg-slate-900 hover:bg-emerald-600 text-white font-bold py-2 rounded-lg text-xs">
                      DM Chat & Deal Room →
                    </button>
                    {(isAdmin || user?.id === item.user_id) && (
                      <button onClick={() => handleDeleteListing(item.id)} className="px-2.5 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-bold">🗑</button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      <footer className="bg-slate-950 text-slate-400 text-xs py-6 px-4 border-t border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="font-bold text-white">AfriGlobal Trade — Kigali, Rwanda & Global</div>
          <div>3% Escrow Protection • Mandatory KYC/KYB Verification • Support: tuyishimeemmanuel2003@gmail.com</div>
        </div>
      </footer>

      {authModal && <AuthModal mode={authModal} onClose={() => setAuthModal(null)} />}
      {showPost && <PostModal user={user} profile={profile} onClose={() => setShowPost(false)} onSaved={loadDeals} />}
      {showVerify && <VerifyModal user={user} profile={profile} onClose={() => setShowVerify(false)} onUpdated={() => user && loadProfile(user.id)} />}
      {activeDeal && <DealRoom deal={activeDeal} user={user} isBroker={isAdmin} onClose={() => setActiveDeal(null)} onRefresh={loadDeals} />}
    </div>
  );
}
