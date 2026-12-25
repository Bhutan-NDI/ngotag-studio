import type { Metadata } from "next";

import { LicenceRequestsView } from "@/features/bicma/LicenceRequestsView";

export const metadata: Metadata = { title: "Requests to share — NDI Studio" };

export default function Page() {
  return <LicenceRequestsView />;
}
