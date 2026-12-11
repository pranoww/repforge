import { Archivo, Newsreader } from "next/font/google";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["600"],
  display: "swap",
});

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  display: "swap",
});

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
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${newsreader.variable} ${archivo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
      </body>
    </html>
  );
}
