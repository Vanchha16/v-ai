import { connection } from "next/server";
import AdMakerLoader from "@/components/AdMakerLoader";
import { SHOP_TYPES, type ShopType } from "@/lib/ad";
import { aiSetupProblem } from "@/lib/ai/server";
import { langFrom } from "@/lib/i18n";

export default async function CreatePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Check the server settings on every visit, not once at build time.
  await connection();
  const query = await searchParams;
  const shop = SHOP_TYPES.find((s) => s === query.shop) as ShopType | undefined;
  return <AdMakerLoader aiProblem={aiSetupProblem()} shop={shop ?? "food"} lang={langFrom(query.lang)} />;
}
