"use client";

import { kycLink } from "@/app/admin/actions";

export function KycViewButton({ path }: { path: string }) {
  return (
    <button
      type="button"
      onClick={async () => {
        const url = await kycLink(path);
        if (url) window.open(url, "_blank", "noopener");
      }}
      className="min-h-10 rounded-lg border border-line-2 px-3 text-sm font-semibold"
    >
      View file
    </button>
  );
}
