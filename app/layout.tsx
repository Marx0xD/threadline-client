import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/providers/app-providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Threadline",
    template: "%s · Threadline",
  },
  description: "Runtime debugging and diagnostics without the noise.",
};

const designContract = {
  thesis:
    "Complicated runtime investigations feel calm at first contact without losing technical depth.",
  ownWorld:
    "Warm-neutral developer investigation workspace with evidence hierarchy, precise identifiers, and restrained semantic state.",
  story:
    "Secure identity handoff to owned projects, contextual selection, and detailed investigation on demand.",
  firstViewport:
    "A quiet authentication task or a persistent project shell with list and contextual inspector.",
  form: {
    seedKey: "user-pinned-calm-diagnostics",
    mode: "Operate",
    source: "Supplied Threadline Calm Diagnostics Stitch artifacts",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${jetBrainsMono.variable}`}>
      <body>
        <AppProviders>{children}</AppProviders>
        <script
          id="threadline-design-contract"
          type="application/json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(designContract).replaceAll("<", "\\u003c"),
          }}
        />
      </body>
    </html>
  );
}
