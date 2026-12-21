import { notFound } from "next/navigation";
import KhmerTestLoader from "@/components/KhmerTestLoader";

/** Font check for developers. Hidden in production. */
export default function KhmerTestPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <KhmerTestLoader />;
}
