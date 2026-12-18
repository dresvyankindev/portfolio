import type { Metadata } from "next";
import { fontVariables } from "./components/fonts/fonts";
import "./styles/globals.css";
import Header from "./components/header";
import Providers from "./components/providers/providers";

export const metadata: Metadata = {
  title: 'Denver - главная',
  description: 'Сайт-портфолио'
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ru"
      className={`${fontVariables} h-full antialiased`}
    >
      <body className="min-h-screen flex flex-col px-4">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
