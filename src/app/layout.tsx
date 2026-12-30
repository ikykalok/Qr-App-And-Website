import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QR Code · Turn your QR code into art.",
  description:
    "Scannable QR codes that look like art. Explore a 3D gallery of 222 QR codes, then make or customize your own for free in QR Studio.",
  openGraph: {
    title: "QR Code · Turn your QR code into art.",
    description:
      "Scannable QR codes that look like art. Explore a 3D gallery of 222 QR codes, then make or customize your own for free in QR Studio.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "QR Code · Turn your QR code into art.",
    description:
      "Scannable QR codes that look like art. Explore a 3D gallery of 222 QR codes, then make or customize your own for free in QR Studio.",
  },
  icons: {
    icon: [
      {
        url: "/sites/visualcodes/favicon-light.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/sites/visualcodes/favicon-dark.png",
        media: "(prefers-color-scheme: dark)",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          rel="preload"
          href="/sites/visualcodes/fonts/GeneralSans-Variable.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
