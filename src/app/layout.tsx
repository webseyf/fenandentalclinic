import type { Metadata } from "next";
import {
  Inter,
  JetBrains_Mono,
  Noto_Sans_Ethiopic,
} from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n/context";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const notoEthiopic = Noto_Sans_Ethiopic({
  variable: "--font-ethiopic",
  subsets: ["ethiopic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://fenandentalclinic.com"),
  title: {
    default: "Fenan Dental Clinic (ፌናን የጥርስ ክሊኒክ) | Addis Ababa",
    template: "%s | Fenan Dental Clinic — Addis Ababa",
  },
  description:
    "Fenan Dental Clinic (ፌናን የጥርስ ክሊኒክ) in Goro Adebabay, Addis Ababa, Ethiopia. Founded by Dr. Natinael Emito. Dental implants, braces & orthodontics, teeth cleaning, extractions, crowns, bridges, and ceramic/zirconia restorations.",
  keywords: [
    "Dentist in Addis Ababa",
    "Dental clinic in Addis Ababa",
    "Fenan Dental Clinic",
    "Goro Adebabay dental clinic",
    "Dental implants Addis Ababa",
    "Braces Addis Ababa",
    "Teeth cleaning Addis Ababa",
    "Zirconia crowns Ethiopia",
    "Dr. Natinael Emito",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Fenan Dental Clinic",
    title: "Fenan Dental Clinic | Patient-Centered Dental Care in Addis Ababa",
    description:
      "Patient-centered dental care in Goro Adebabay, Addis Ababa. Book a dental assessment for implants, braces, teeth cleaning, and ceramic/zirconia restorations.",
  },
  alternates: {
    canonical: "/",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const dentistSchema = {
    "@context": "https://schema.org",
    "@type": "Dentist",
    name: "Fenan Dental Clinic",
    url: "https://fenandentalclinic.com",
    telephone: "+251912819999",
    email: "support@fenandentalclinic.com",
    founder: {
      "@type": "Person",
      name: "Dr. Natinael Emito",
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: "Goro Adebabay / Goro Square (Mesgid)",
      addressLocality: "Addis Ababa",
      addressCountry: "ET",
    },
    hasMap: "https://maps.app.goo.gl/eKKNJjabcgWTXhjv6",
    sameAs: [
      "https://www.instagram.com/fenandentalclinic/",
      "https://t.me/fenandentalclinic",
      "https://www.facebook.com/share/1E7hKxmQAh/",
    ],
  };

  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} ${notoEthiopic.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-[#F8F4EC] text-[#191F1C]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(dentistSchema) }}
        />
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
