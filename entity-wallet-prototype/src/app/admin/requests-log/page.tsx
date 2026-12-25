import type { Metadata } from "next";

import { RequestsLogView } from "@/features/bicma/RequestsLogView";

export const metadata: Metadata = { title: "Requests log — NDI Studio" };

export default function Page() {
  return <RequestsLogView />;
}
