"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Listing = { id: string; type: "SELL" | "BUY"; title: string; price: string; country: string; company: string; created_at: string };
type Message = { id: string; listing_id: string; sender_name: string; content: string; created_at: string };

export default function Home() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [showPost, setShowPost] = useState(false);
  const [type, setType] = useState<"SELL" | "BUY">("SELL");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [country, setCountry] = useState("");
  const [company, setCompany] = useState("");
  const [activeDeal, setActiveDeal] = useState<Listing | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sender, setSender] = useState("");
  const [msg, setMsg] = useState("");

  const loadDeals = async () => {
    setLoading(true);
    const { data } = await supabase.from("listings").select("*").order("created_at", { ascending: false });
    if (data) setListings(data);
    setLoading(false);
  };

  useEffect(() => { loadDeals(); }, []);

  const createDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("listings").insert([{ type, title, price, country, company }]);
    if (!error) {
      setTitle(""); setPrice(""); setCountry(""); setCompany(""); setShowPost(false); loadDeals();
    } else alert(error.message);
  };

  const openChat = async (deal: Listing) => {
    setActiveDeal(deal);
    const { data } = await supabase.from("messages").select("*").eq("listing_id", deal.id).order("created_at", { ascending: true });
    if (data) setMessages(data);
  };

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDeal) return;
    const { error } = await supabase.from("messages").insert([{ listing_id: activeDeal.id, sender_name: sender, content: msg }]);
    if (!error) { setMsg(""); openChat(activeDeal); }
  };

  const filtered = listings.filter((d) =>
    (filter === "ALL" || d.type === filter) &&
    (d.title.toLowerCase().includes(search.toLowerCase()) || d.country.toLowerCase().includes(search.toLowerCase()) || d.company.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500 flex items-center justify-center font-extrabold text-slate-950 text-lg">TE</div>
          <div>
            <h1 className="font-bold text-lg">AfriGlobal Trade</h1>
            <p className="text-xs text-slate-400">Worldwide B2B Trade & Brokerage Hub</p>
          </div>
        </div>
        <button onClick={() => setShowPost(true)} className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400">
          + Post Offer / Request
        </button>
      </header>

      <section className="bg-slate-900 text-white py-12 px-6 border-t border-slate-800 text-center">
        <h2 className="text-3xl font-bold mb-2">Connect With Buyers & Sellers Worldwide</h2>
        <p className="text-slate-300 mb-6">Source products, post buying requests, and negotiate in protected broker deal rooms.</p>
        <div className="flex flex-col sm:flex-row gap-2 max-w-2xl mx-auto">
          <input type="text" placeholder="Search product, company, or country..." value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 px-4 py-3 rounded-lg bg-white text-slate-900" />
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-4 py-3 rounded-lg bg-emerald-500 text-slate-950 font-semibold">
            <option value="ALL">All Global Deals</option>
            <option value="SELL">Supplier Offers</option>
            <option value="BUY">Buyer Requests</option>
          </select>
        </div>
      </section>

      <main className="max-w-5xl mx-auto py-10 px-6">
        <h3 className="text-xl font-bold mb-6">Live Global Trade Board ({filtered.length})</h3>
        {loading ? <p>Loading deals...</p> : filtered.length === 0 ? (
          <div className="bg-white border rounded-xl p-10 text-center">
            <p className="mb-4 text-slate-600">No deals posted yet. Post the first global offer or request!</p>
            <button onClick={() => setShowPost(true)} className="px-5 py-2.5 bg-emerald-500 text-slate-950 font-semibold rounded-lg">+ Post First Deal</button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {filtered.map((d) => (
              <div key={d.id} className="bg-white p-5 rounded-xl border shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex justify-between text-xs mb-2">
                    <span className={`font-bold px-2 py-0.5 rounded ${d.type === "SELL" ? "bg-blue-100 text-blue-800" : "bg-amber-100 text-amber-800"}`}>{d.type === "SELL" ? "FOR SALE" : "WANT TO BUY"}</span>
                    <span className="text-slate-500">{d.country}</span>
                  </div>
                  <h4 className="font-bold text-lg">{d.title}</h4>
                  <p className="text-emerald-600 font-semibold my-2">{d.price}</p>
                </div>
                <div className="pt-3 border-t flex justify-between items-center">
                  <span className="text-xs text-slate-600">{d.company}</span>
                  <button onClick={() => openChat(d)} className="text-sm font-semibold bg-slate-100 hover:bg-emerald-500 px-3 py-1.5 rounded-lg">Open Deal Room →</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {showPost && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <div className="flex justify-between mb-4"><h3 className="font-bold text-lg">Post Global Deal</h3><button onClick={() => setShowPost(false)} className="font-bold text-xl">×</button></div>
            <form onSubmit={createDeal} className="space-y-3">
              <select value={type} onChange={(e) => setType(e.target.value as "SELL" | "BUY")} className="w-full border rounded-lg p-2.5">
                <option value="SELL">I am Selling / Exporting</option>
                <option value="BUY">I am Buying / Looking for Suppliers</option>
              </select>
              <input required placeholder="Product & Quantity (e.g., 5 Tons Coffee)" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border rounded-lg p-2.5" />
              <input required placeholder="Price or Target Budget (e.g., $4,200/Ton)" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full border rounded-lg p-2.5" />
              <input required placeholder="Country (e.g., Rwanda, China, UAE)" value={country} onChange={(e) => setCountry(e.target.value)} className="w-full border rounded-lg p-2.5" />
              <input required placeholder="Company Name" value={company} onChange={(e) => setCompany(e.target.value)} className="w-full border rounded-lg p-2.5" />
              <button type="submit" className="w-full py-2.5 bg-emerald-500 font-bold rounded-lg">Publish Deal</button>
            </form>
          </div>
        </div>
      )}

      {activeDeal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 flex flex-col max-h-[80vh]">
            <div className="flex justify-between border-b pb-3 mb-3">
              <div><h3 className="font-bold">{activeDeal.title}</h3><p className="text-xs text-slate-500">{activeDeal.company} ({activeDeal.country}) • {activeDeal.price}</p></div>
              <button onClick={() => setActiveDeal(null)} className="font-bold text-xl">×</button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 mb-4 bg-slate-50 p-3 rounded-lg">
              {messages.length === 0 ? <p className="text-xs text-slate-400 text-center py-6">No messages yet. Start negotiating below.</p> : messages.map((m) => (
                <div key={m.id} className="bg-white p-2.5 rounded border text-sm"><strong className="text-xs text-emerald-700 block">{m.sender_name}</strong>{m.content}</div>
              ))}
            </div>
            <form onSubmit={sendChat} className="space-y-2">
              <input required placeholder="Your Name / Company (or TE Broker)" value={sender} onChange={(e) => setSender(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
              <div className="flex gap-2">
                <input required placeholder="Type message..." value={msg} onChange={(e) => setMsg(e.target.value)} className="flex-1 border rounded-lg px-3 py-2 text-sm" />
                <button type="submit" className="px-4 py-2 bg-emerald-500 font-bold rounded-lg text-sm">Send</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
