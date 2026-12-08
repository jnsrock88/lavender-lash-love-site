import type { Metadata } from "next";
import { Cormorant_Garamond, Montserrat } from "next/font/google";
import { MobileBooking, SiteFooter, SiteHeader } from "./components/SiteChrome";
import { business } from "./content";
import { media } from "./media";
import "./globals.css";

const display = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const sans = Montserrat({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export function generateMetadata(): Metadata {
  const title = "Lavender Lash Love | Luxury Lash Artistry by Jen Shedrock";
  const description =
    "A refined, personalized lash experience in Studio City and Thousand Oaks.";

  return {
    metadataBase: new URL(business.siteUrl),
    title,
    description,
    icons: { icon: media.brand.logo },
    openGraph: {
      title,
      description,
      images: [
        {
          url: media.brand.socialSharing,
          width: 1200,
          height: 630,
          alt: "Lavender Lash Love luxury lash artistry in Studio City and Thousand Oaks",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [media.brand.socialSharing],
    },
  };
}

const localBusinessStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${business.siteUrl}/#organization`,
      name: business.name,
      url: business.siteUrl,
      logo: `${business.siteUrl}${media.brand.logo}`,
      image: `${business.siteUrl}${media.brand.socialSharing}`,
      foundingDate: String(business.foundedYear),
      telephone: business.contact.phoneHref.replace("tel:", ""),
      email: business.contact.emailDisplay,
      sameAs: [business.social.instagram, business.social.facebook],
    },
    {
      "@type": "BeautySalon",
      "@id": `${business.siteUrl}/#studio-city`,
      name: `${business.name} – Studio City`,
      url: `${business.siteUrl}/locations`,
      image: `${business.siteUrl}${media.brand.socialSharing}`,
      parentOrganization: { "@id": `${business.siteUrl}/#organization` },
      telephone: business.contact.phoneHref.replace("tel:", ""),
      email: business.contact.emailDisplay,
      address: {
        "@type": "PostalAddress",
        ...business.locations.studioCity.postalAddress,
      },
      openingHoursSpecification: business.locations.studioCity.openingHours.map(
        (hours) => ({
          "@type": "OpeningHoursSpecification",
          ...hours,
        }),
      ),
    },
    {
      "@type": "BeautySalon",
      "@id": `${business.siteUrl}/#thousand-oaks`,
      name: `${business.name} – Thousand Oaks`,
      url: `${business.siteUrl}/locations`,
      image: `${business.siteUrl}${media.brand.socialSharing}`,
      parentOrganization: { "@id": `${business.siteUrl}/#organization` },
      telephone: business.contact.phoneHref.replace("tel:", ""),
      email: business.contact.emailDisplay,
      address: {
        "@type": "PostalAddress",
        ...business.locations.thousandOaks.postalAddress,
      },
      openingHoursSpecification: business.locations.thousandOaks.openingHours.map(
        (hours) => ({
          "@type": "OpeningHoursSpecification",
          ...hours,
        }),
      ),
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${sans.variable} ${sans.className}`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(localBusinessStructuredData).replaceAll("<", "\\u003c"),
          }}
        />
        <a className="skip-link" href="#main">Skip to content</a>
        <SiteHeader />
        {children}
        <SiteFooter />
        <MobileBooking />
      </body>
    </html>
  );
}
