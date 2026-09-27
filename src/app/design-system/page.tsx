import type { Metadata } from "next";
import { DesignSystemShowcase } from "./showcase";

export const metadata: Metadata = {
  title: "Design System",
  robots: { index: false, follow: false },
};

export default function DesignSystemPage() {
  return (
    <div className="theme-ft flex flex-1 flex-col">
      <DesignSystemShowcase />
    </div>
  );
}
