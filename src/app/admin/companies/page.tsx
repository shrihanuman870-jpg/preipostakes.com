import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { inr, shortDate } from "@/lib/format";
import { CompanyMark } from "@/components/ui";
import { Card } from "@/components/admin-ui";

export default async function AdminCompanies() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("companies")
    .select("id, slug, name, short_name, brand_color, logo_url, sector, indicative_price, price_updated_at, is_published, is_featured")
    .order("name");
  return (
    <Card title={`Companies (${data?.length ?? 0})`} action={<Link href="/admin/companies/new" className="rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white">+ Add company</Link>}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-[14.5px]">
          <thead className="text-[13px] text-muted">
            <tr><th className="py-2 font-medium">Company</th><th className="font-medium">Sector</th><th className="font-medium">Indicative price</th><th className="font-medium">Updated</th><th className="font-medium">Status</th><th /></tr>
          </thead>
          <tbody>
            {(data ?? []).map((c) => (
              <tr key={c.id} className="border-t border-line">
                <td className="py-3">
                  <span className="flex items-center gap-3">
                    <CompanyMark company={c} size={36} />
                    <span className="font-semibold">{c.name}{c.is_featured && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-[11px] text-navy">Featured</span>}</span>
                  </span>
                </td>
                <td>{c.sector}</td>
                <td className="font-semibold">{inr(c.indicative_price) ?? "—"}</td>
                <td className="text-muted">{shortDate(c.price_updated_at)}</td>
                <td>{c.is_published ? "Live" : "Hidden"}</td>
                <td className="text-right"><Link href={`/admin/companies/${c.id}`} className="font-semibold text-gold-deep">Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
