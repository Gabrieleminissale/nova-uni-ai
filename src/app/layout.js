import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata = {
  title: "NOVA UNI AI — Il tutor del Polo Universitario",
  description:
    "Il tutor AI del Polo Nova Uni: risponde a domande su esami, burocrazia, pagamenti, didattica, tesi e project work per Pegaso, Mercatorum e San Raffaele.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="it" className={`${spaceGrotesk.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
