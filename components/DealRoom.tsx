"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { BROKER_PAYOUT_INFO, calculateSplit, maskContacts } from "../lib/broker";

export default function DealRoom({ deal, user, profile, isBroker, onClose, onRefresh }: any) {
  const [messages, setMessages] = useState<any[]>([]);
  const [agreements, setAgreements] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [agreeRole, setAgreeRole] = useState("BUYER");
  const [payMethod, setPayMethod] = useState("MTN MoMo");
  const [txRef, setTxRef] = useState(deal.commission_tx_ref || "");
  const [trackNum, setTrackNum] = useState(deal.tracking_number || "");
  const [carrier, setCarrier] = useState(deal.carrier_name || "");
  const [shipStatus, setShipStatus] = useState(deal.shipment_status || "Awaiting Dispatch");
  const [etaDate, setEtaDate] = useState(deal.estimated_arrival || "");
  const [curLoc, setCurLoc] = useState(deal.current_location || "");
  const split = calculateSplit(deal.deal_value_usd || 0);

  const loadRoom = async () => {
    const [{ data: m }, { data: a }] = await Promise.all([
      supabase.from("messages").select("*").eq("listing_id", deal.id).order("created_at", { ascending: true }),
      supabase.from("deal_agreements").select("*").eq("listing_id", deal.id).order("created_at", { ascending: true }),
    ]);
    if (m) setMessages(m);
    if (a) setAgreements(a);
  };

  useEffect(() => { loadRoom(); }, [deal.id]);

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeText = maskContacts(msg, deal.contact_unlocked || isBroker);
    const senderName = isBroker ? "TE Broker Admin" : `${profile?.full_name} (${profile?.company_name})`;
    const { error } = await supabase.from("messages").insert([{ listing_id: deal.id, sender_name: senderName, content: safeText }]);
    if (!error) { setMsg(""); loadRoom(); }
  };

  const signFee = async () => {
    if (!profile) return;
    await supabase.from("deal_agreements").insert([{ listing_id: deal.id, party_role: agreeRole, party_name: profile.full_name, company_name: profile.company_name, agreed_rate: "3%" }]);
    await supabase.from("listings").update({ deal_stage: "2. 3% Fee Signed" }).eq("id", deal.id);
    loadRoom(); onRefresh();
  };

  const submitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    await supabase.from("listings").update({ commission_method: payMethod, commission_tx_ref: txRef, commission_status: "PENDING_CHECK" }).eq("id", deal.id);
    alert("3% Broker Fee receipt submitted!"); onRefresh();
  };

  const saveTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    await supabase.from("listings").update({ tracking_number: trackNum, carrier_name: carrier, shipment_status: shipStatus, estimated_arrival: etaDate || null, current_location: curLoc }).eq("id", deal.id);
    alert("Cargo arrival date & tracking saved!"); onRefresh();
  };

  const updateAdmin = async (updates: any) => { await supabase.from("listings").update(updates).eq("id", deal.id); onRefresh(); };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-2xl w-full p-5 flex flex-col max-h-[92vh] overflow-y-auto space-y-3 text-xs">
        <div className="flex justify-between items-start border-b pb-2">
          <div><span className="font-bold text-emerald-700">{deal.deal_stage || "1. Inquiry Open"}</span><h3 className="font-bold text-base">{deal.title}</h3><p className="text-slate-500">{deal.company} ({deal.country}) • {deal.price}</p></div>
          <button onClick={onClose} className="font-bold text-xl">×</button>
        </div>

        {split.value > 0 && (
          <div className="grid grid-cols-3 gap-2 bg-slate-900 text-white p-2.5 rounded-lg text-center">
            <div><span className="text-slate-400 block">Deal Value</span><strong>${split.value.toLocaleString()}</strong></div>
            <div><span className="text-slate-400 block">Seller Direct (97%)</span><strong className="text-blue-300">${split.sellerNet.toLocaleString()}</strong></div>
            <div><span className="text-slate-400 block">TE Broker Fee (3%)</span><strong className="text-emerald-400">${split.commission.toLocaleString()}</strong></div>
          </div>
        )}

        {isBroker && (
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-2 flex flex-wrap justify-between items-center gap-2">
            <strong>Broker Controls:</strong>
            <select value={deal.deal_stage || "1. Inquiry Open"} onChange={(e) => updateAdmin({ deal_stage: e.target.value })} className="border rounded px-2 py-1 bg-white">
              <option>1. Inquiry Open</option><option>2. 3% Fee Signed</option><option>3. Direct Trade Unlocked</option><option>4. Shipped & In Transit</option><option>5. Delivered</option>
            </select>
            <button onClick={() => updateAdmin({ commission_status: "PAID", contact_unlocked: !deal.contact_unlocked })} className="px-2.5 py-1 bg-slate-900 text-white rounded font-bold">{deal.contact_unlocked ? "Unlocked ✓" : "Confirm 3% Paid & Unlock"}</button>
          </div>
        )}

        <div className="bg-purple-50 border border-purple-200 rounded-lg p-2.5 space-y-1.5">
          <div className="flex justify-between font-bold text-purple-950"><span>💳 Pay 3% Broker Fee to Unlock Direct Trade (97% stays between Buyer & Seller)</span><span>{deal.commission_status || "UNPAID"}</span></div>
          <p className="bg-white p-2 rounded border border-purple-100">{BROKER_PAYOUT_INFO.momo} | {BROKER_PAYOUT_INFO.bank} | {BROKER_PAYOUT_INFO.digital}</p>
          {deal.commission_status !== "PAID" && (
            <form onSubmit={submitProof} className="flex gap-1.5">
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="border rounded px-2 py-1 bg-white"><option>MTN MoMo</option><option>Bank Wire</option><option>Wise / Payoneer</option></select>
              <input required placeholder="Transaction ID / Receipt..." value={txRef} onChange={(e) => setTxRef(e.target.value)} className="flex-1 border rounded px-2 py-1 bg-white" />
              <button type="submit" className="px-3 py-1 bg-purple-700 text-white font-bold rounded">Submit</button>
            </form>
          )}
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-2.5 space-y-1.5">
          <div className="flex justify-between font-bold text-blue-950"><span>🚚 Cargo Tracking & Exact Arrival Date</span>{deal.estimated_arrival && <span className="bg-emerald-600 text-white px-2 py-0.5 rounded">Arrives: {deal.estimated_arrival}</span>}</div>
          <p className="bg-white p-2 rounded border">Status: <strong>{deal.shipment_status || "Pending"}</strong> • Carrier: <strong>{deal.carrier_name || "Pending"}</strong> • Tracking #: <strong>{deal.tracking_number || "Pending"}</strong> • Location: <strong>{deal.current_location || "Origin"}</strong></p>
          {(isBroker || (user && deal.user_id === user.id)) && (
            <form onSubmit={saveTracking} className="grid sm:grid-cols-5 gap-1">
              <select value={shipStatus} onChange={(e) => setShipStatus(e.target.value)} className="border rounded px-1 py-1 bg-white"><option>Awaiting Dispatch</option><option>In Transit</option><option>Customs</option><option>Delivered</option></select>
              <input placeholder="Carrier" value={carrier} onChange={(e) => setCarrier(e.target.value)} className="border rounded px-1.5 py-1 bg-white" />
              <input placeholder="Tracking #" value={trackNum} onChange={(e) => setTrackNum(e.target.value)} className="border rounded px-1.5 py-1 bg-white" />
              <input placeholder="Current City" value={curLoc} onChange={(e) => setCurLoc(e.target.value)} className="border rounded px-1.5 py-1 bg-white" />
              <div className="flex gap-1"><input type="date" value={etaDate} onChange={(e) => setEtaDate(e.target.value)} className="border rounded px-1 py-1 bg-white flex-1" /><button type="submit" className="bg-blue-700 text-white font-bold px-2 rounded">Save</button></div>
            </form>
          )}
        </div>

        <div className="bg-slate-100 border rounded-lg p-2.5 space-y-1.5">
          <div className="flex justify-between font-bold"><span>Mandatory 3% Commission Agreement</span><span className="text-emerald-700">{agreements.length} Signed</span></div>
          {agreements.map((a) => <p key={a.id} className="text-emerald-800">✓ {a.party_role}: {a.party_name} ({a.company_name}) accepted 3% deduction</p>)}
          {profile && <div className="flex gap-1.5"><select value={agreeRole} onChange={(e) => setAgreeRole(e.target.value)} className="border rounded px-2 py-1 bg-white"><option value="BUYER">Buyer</option><option value="SELLER">Seller</option></select><button type="button" onClick={signFee} className="flex-1 bg-slate-900 text-white font-bold py-1 rounded">Sign 3% Agreement ({profile.company_name})</button></div>}
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 bg-slate-50 p-2.5 rounded-lg border min-h-[110px]">
          {messages.length === 0 ? <p className="text-slate-400 text-center py-4">Contacts auto-mask until 3% broker fee is confirmed.</p> : messages.map((m) => <div key={m.id} className="bg-white p-2 rounded border"><strong className="text-emerald-700 block">{m.sender_name}</strong><span>{m.content}</span></div>)}
        </div>

        <form onSubmit={sendChat} className="flex gap-2">
          <input required placeholder="Write message..." value={msg} onChange={(e) => setMsg(e.target.value)} className="flex-1 border rounded-lg px-3 py-2 text-sm" />
          <button type="submit" className="px-4 py-2 bg-emerald-500 font-bold rounded-lg text-sm">Send</button>
        </form>
      </div>
    </div>
  );
}
