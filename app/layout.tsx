
import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "O SUNG RF VINA | PRODUCT CATALOG",

  description:
    "고객의 더 나은 선택을 위해, 제품 정보부터 더 정확하게. O SUNG RF VINA의 이형필름 및 점착필름 제품 정보를 확인하세요.",

  openGraph: {
    title: "O SUNG RF VINA | PRODUCT CATALOG",
    description:
      "고객의 더 나은 선택을 위해, 제품 정보부터 더 정확하게.",
    type: "website",
    images: [
      {
        url: "/share-image.jpg",
        width: 1200,
        height: 630,
        alt: "O SUNG RF VINA Product Catalog",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "O SUNG RF VINA | PRODUCT CATALOG",
    description:
      "고객의 더 나은 선택을 위해, 제품 정보부터 더 정확하게.",
    images: ["/share-image.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
