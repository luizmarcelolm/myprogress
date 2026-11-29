"use client";

import { ErrorScreen } from "@/components/system/error-screen";

export default function AreaError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorScreen {...props} />;
}
