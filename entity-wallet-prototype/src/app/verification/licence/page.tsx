import type { Metadata } from "next";

import { CheckLicenceView } from "@/features/bicma/CheckLicenceView";

export const metadata: Metadata = { title: "Check a licence — NDI Studio" };

export default function Page() {
  return <CheckLicenceView />;
}
