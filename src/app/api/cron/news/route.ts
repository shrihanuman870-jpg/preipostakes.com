import { NextResponse } from "next/server";
import { importNews } from "@/lib/news";

/** Runs every morning via Vercel Cron (see vercel.json). Also callable by staff from the admin panel. */
export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await importNews();
  return NextResponse.json(result);
}
