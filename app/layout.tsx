import type { Metadata } from "next";
import { fontVariables } from "./components/fonts/fonts";
import "./styles/globals.css";
import Header from "./components/header";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ru"
      className={`${fontVariables} h-full antialiased`}
    >
      <Header />
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}
