import type { Metadata } from "next";
import "@fontsource-variable/inter/index.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "PlanProof | Check what changed",
  description: "Compare plan updates and check the messages behind them.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
import "./confirmed.css";
import "./review.css";
