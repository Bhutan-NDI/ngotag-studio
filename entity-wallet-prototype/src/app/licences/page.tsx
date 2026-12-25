import type { Metadata } from "next";

import { LicencesView } from "@/features/bicma/LicencesView";

export const metadata: Metadata = { title: "Licences — NDI Studio" };

export default function Page() {
  return <LicencesView />;
}
