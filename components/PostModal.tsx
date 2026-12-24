"use client";
import { useState } from "react";
import { supabase } from "../lib/supabase";
import { calculateSplit } from "../lib/broker";

export default function PostModal({ user, profile, onClose, onSaved }: any) {
  const [type, setType] = useState<"SELL" | "BUY">("SELL");
  const [title, setTitle] = useState("");
  const [amountUsd, setAmountUsd] = useState("");
  const split = calculateSplit(Number(amountUsd));

  const submitDeal = async () => {
    if (!title || !amountUsd) return alert("Enter product details and deal amount in USD.");
    const { error } = await supabase.from("listings").insert([
      {
        user_id: user.id,
        type,
        title,
        price: `$${split.value.toLocaleString()} USD`,
        deal_value_usd: split.value,
        country: profile?.country || "Global",
        company: profile?.company_name || profile?.full_name || "Trader",
        status: "PENDING",
        commission_rate: 3,
      },
    ]);
    if (!error) {
      alert("Deal submitted for TE Broker verification!");
      onSaved();
      onClose();
    } else alert(error.message);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-3 text-sm">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-lg">Post Global Trade Deal</h3>
          <button onClick={onClose} className="font-bold text-xl">×</button>
        </div>
        <select value={type} onChange={(e) => setType(e.target.value as "SELL" | "BUY")} className="w-full border rounded-lg p-2.5">
          <option value="SELL">I am Selling / Exporting</option>
          <option value="BUY">I am Buying / Looking for Suppliers</option>
        </select>
        <input placeholder="Product, Grade & Quantity" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border rounded-lg p-2.5" />
        <input type="number" min="1" placeholder="Total Deal Value in USD (e.g., 10000)" value={amountUsd} onChange={(e) => setAmountUsd(e.target.value)} className="w-full border rounded-lg p-2.5" />
        {split.value > 0 && (
          <div className="bg-slate-100 p-2.5 rounded-lg text-xs border space-y-1">
            <div>• Direct Buyer-Seller Settlement (97%): <strong>${split.sellerNet.toLocaleString()}</strong></div>
            <div className="text-emerald-700">• Mandatory TE Broker Fee (3%): <strong>${split.commission.toLocaleString()}</strong></div>
          </div>
        )}
        <button type="button" onClick={submitDeal} className="w-full py-2.5 bg-emerald-500 font-bold rounded-lg">
          Submit Deal (Agree to 3% Deduction)
        </button>
      </div>
    </div>
  );
}
