"use client";

import dynamic from "next/dynamic";

const KhmerTest = dynamic(() => import("./KhmerTest"), { ssr: false });
export default function KhmerTestLoader() {
  return <KhmerTest />;
}
