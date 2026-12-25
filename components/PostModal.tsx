"use client";
import { useState } from "react";
import { supabase } from "../lib/supabase";
import { calculateSplit } from "../lib/broker";

const CATEGORIES = ["Agriculture", "Electronics", "Auto & Parts", "Construction", "Textiles", "Minerals", "General"];

export default function PostModal({ user, profile, onClose, onSaved }: any) {
  const [type, setType] = useState<"SELL" | "BUY">("SELL");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Agriculture");
  const [moq, setMoq] = useState("1 Ton");
  const [amountUsd, setAmountUsd] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const split = calculateSplit(Number(amountUsd));

  const submitDeal = async () => {
    if (profile?.verification_status !== "verified" && profile?.role !== "admin") {
      return alert("You must complete Online Verification before posting deals.");
    }
    if (!title || !amountUsd) return alert("Enter product details and deal amount in USD.");
    setUploading(true);

    let imageUrl = "";
    if (imageFile) {
      const fileExt = imageFile.name.split(".").pop();
      const fileName = `${user.id}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(fileName, imageFile);

      if (!uploadError) {
        const { data: pubData } = supabase.storage.from("product-images").getPublicUrl(fileName);
        imageUrl = pubData.publicUrl;
      }
    }

    const { error } = await supabase.from("listings").insert([
      {
        user_id: user.id,
        type,
        title,
        category,
        moq,
        image_url: imageUrl,
        price: `$${split.value.toLocaleString()} USD`,
        deal_value_usd: split.value,
        country: profile?.country || "Global",
        company: profile?.company_name || profile?.full_name || "Verified Trader",
        status: "PENDING",
        commission_rate: 3,
      },
    ]);

    setUploading(false);
    if (error) {
      alert("Error posting listing: " + error.message);
    } else {
      onSaved();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div className="flex justify-between items-center border-b pb-3">
          <h2 className="text-lg font-extrabold text-slate-900">Post Global Trade Deal</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 font-bold">✕</button>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setType("SELL")}
            className={`flex-1 py-2 rounded-lg text-xs font-bold ${type === "SELL" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700"}`}
          >
            FOR SALE (SUPPLY)
          </button>
          <button
            onClick={() => setType("BUY")}
            className={`flex-1 py-2 rounded-lg text-xs font-bold ${type === "BUY" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"}`}
          >
            BUYER REQUEST (RFQ)
          </button>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Product / Cargo Title</label>
          <input
            type="text"
            placeholder="e.g. Rwandan Specialty Arabica Coffee Grade A"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm text-slate-900"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Minimum Order (MOQ)</label>
            <input
              type="text"
              placeholder="e.g. 1 Ton / 50 pcs"
              value={moq}
              onChange={(e) => setMoq(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm text-slate-900"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Total Deal Value (USD)</label>
          <input
            type="number"
            placeholder="e.g. 4200"
            value={amountUsd}
            onChange={(e) => setAmountUsd(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm text-slate-900"
          />
          {split.value > 0 && (
            <p className="text-xs text-slate-500 mt-1">
              3% Escrow Fee: <span className="font-bold text-emerald-700">${split.commission}</span> • Seller Net: <span className="font-bold">${split.sellerNet}</span>
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Product Photo (Alibaba / Kikuu Style)</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:font-bold"
          />
        </div>

        <button
          onClick={submitDeal}
          disabled={uploading}
          className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-bold py-2.5 rounded-lg text-sm transition"
        >
          {uploading ? "Uploading & Publishing..." : "Publish Verified Listing"}
        </button>
      </div>
    </div>
  );
}
