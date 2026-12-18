import type { Metadata } from "next";
import { fontVariables } from "./components/fonts/fonts";
import "./styles/globals.css";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ru"
      className={`${fontVariables} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}
