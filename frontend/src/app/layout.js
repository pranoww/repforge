import { Archivo, Newsreader } from "next/font/google";
import "./globals.css";

const display = Newsreader({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600"],
  display: "swap",
});

const body = Archivo({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100";
const DESCRIPTION =
  "Log gym sets in seconds with last session numbers pre-filled, track body weight trends, and see personal records and weekly volume.";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "RepForge: workout log and progress tracker",
    template: "%s · RepForge",
  },
  description: DESCRIPTION,
  applicationName: "RepForge",
  keywords: [
    "workout log",
    "gym tracker",
    "strength training",
    "personal records",
    "body measurements",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "RepForge",
    locale: "en_US",
    title: "RepForge: workout log and progress tracker",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "RepForge: workout log and progress tracker",
    description: DESCRIPTION,
  },
};

export const viewport = {
  themeColor: "#0d0f13",
  colorScheme: "dark",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        {children}
      </body>
    </html>
  );
}
