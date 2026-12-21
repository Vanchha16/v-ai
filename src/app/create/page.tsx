import { connection } from "next/server";
import AdMakerLoader from "@/components/AdMakerLoader";
import { aiSetupProblem } from "@/lib/ai/server";

export default async function CreatePage() {
  // Check the server settings on every visit, not once at build time.
  await connection();
  return <AdMakerLoader aiProblem={aiSetupProblem()} />;
}
