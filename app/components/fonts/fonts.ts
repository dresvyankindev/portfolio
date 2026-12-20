import { Google_Sans, IBM_Plex_Mono, Unbounded } from "next/font/google";

// Основной шрифт для текста и интерфейса
export const googleSans = Google_Sans({
  subsets: ["latin", "cyrillic"],
  variable: "--font-google-sans",
  display: "swap",
});

// Дисплейный шрифт для заголовков и акцентов
export const unbounded = Unbounded({
  subsets: ["latin", "cyrillic"],
  variable: "--font-unbounded",
  display: "swap",
});

// Моноширинный шрифт для кода, метаданных и тегов
export const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin", "cyrillic"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const fontVariables = [
  googleSans.variable,
  unbounded.variable,
  ibmPlexMono.variable,
].join(" ");
