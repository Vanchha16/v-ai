import { redirect } from "next/navigation";

/** The real home page is step 6 of the plan. Until then, open the ad maker. */
export default function Home() {
  redirect("/create");
}
