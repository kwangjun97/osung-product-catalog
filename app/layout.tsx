import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "O SUNG RF VINA | Product Catalog",
  description: "O SUNG RF VINA Release Film & Adhesive Film Product Catalog"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}
