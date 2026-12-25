"use client";
import { useState } from "react";
import { supabase } from "../lib/supabase";

export default function VerifyModal({ user, profile, onClose, onUpdated }: any) {
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [companyName, setCompanyName] = useState(profile?.company_name || "");
  const [country, setCountry] = useState(profile?.country || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!fullName || !country || !phone) {
      return alert("Please fill in your Full Name, Country, and Phone Number.");
    }
    if (!docFile && !profile?.id_document_url) {
      return alert("Please upload your National ID, Passport, or Business Registration Certificate.");
    }

    setSubmitting(true);
    let docPath = profile?.id_document_url || "";

    if (docFile) {
      const ext = docFile.name.split(".").pop();
      const fileName = `${user.id}/kyc-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("kyc-documents")
        .upload(fileName, docFile, { upsert: true });

      if (upErr) {
        setSubmitting(false);
        return alert("Document upload failed: " + upErr.message);
      }
      docPath = fileName;
    }

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName,
        company_name: companyName,
        country,
        phone,
        id_document_url: docPath,
        verification_status: profile?.role === "admin" ? "verified" : "pending",
      })
      .eq("id", user.id);

    setSubmitting(false);
    if (error) {
      alert("Error saving profile: " + error.message);
    } else {
      alert("Verification submitted! Admin will review your documents shortly.");
      onUpdated();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div className="flex justify-between items-center border-b pb-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Online KYC / Business Verification</h2>
            <p className="text-xs text-slate-500">Required to post deals & unlock supplier DM chat</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 font-bold">✕</button>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
          Status: <span className="font-extrabold uppercase">{profile?.verification_status || "UNVERIFIED"}</span>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Full Legal Name *</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Jean Claude Mugabo"
              className="w-full border rounded-lg px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Company / Business Name</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Kigali Agro Exports Ltd"
              className="w-full border rounded-lg px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Country *</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. Rwanda"
                className="w-full border rounded-lg px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Phone / WhatsApp *</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+250 7..."
                className="w-full border rounded-lg px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">National ID, Passport, or RDB Certificate *</label>
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setDocFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:font-bold"
            />
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-lg text-sm transition"
        >
          {submitting ? "Uploading Encrypted Document..." : "Submit for Verification"}
        </button>
      </div>
    </div>
  );
}
