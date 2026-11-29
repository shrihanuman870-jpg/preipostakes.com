"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { recordKyc } from "@/app/actions";

const TYPES = [["pan", "PAN card"], ["cml", "Client Master List (CML)"], ["bank_proof", "Cancelled cheque / bank statement"]];

export function KycUpload({ userId }: { userId: string }) {
  const router = useRouter();
  const [docType, setDocType] = useState("pan");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const file = (e.currentTarget.elements.namedItem("file") as HTMLInputElement).files?.[0];
    if (!file) return setMsg("Choose a file.");
    if (file.size > 5 * 1024 * 1024) return setMsg("Files must be under 5 MB.");
    setBusy(true);
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "pdf";
    const path = `${userId}/${docType}-${Date.now()}.${ext}`;
    const { error } = await createClient().storage.from("kyc").upload(path, file, { upsert: false });
    if (error) {
      setBusy(false);
      return setMsg("Upload failed. Please try again.");
    }
    const r = await recordKyc(docType, path);
    setMsg(r.message);
    setBusy(false);
    if (r.ok) router.refresh();
  }

  return (
    <form onSubmit={upload} className="flex flex-wrap items-end gap-3">
      <label className="text-[13.5px] font-medium text-body">
        Document
        <select value={docType} onChange={(e) => setDocType(e.target.value)} className="mt-1 block min-h-11 rounded-xl border border-line-2 px-3">
          {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <label className="text-[13.5px] font-medium text-body">
        File (PDF or image, max 5 MB)
        <input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png" className="mt-1 block min-h-11 text-[14px]" />
      </label>
      <button disabled={busy} className="min-h-11 rounded-xl bg-navy px-5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Uploading…" : "Upload"}</button>
      {msg && <p className="w-full text-[14px] text-body">{msg}</p>}
    </form>
  );
}
