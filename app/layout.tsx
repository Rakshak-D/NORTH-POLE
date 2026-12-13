import localFont from "next/font/local";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource/kalam/latin-400.css";
import "@fontsource/kalam/latin-700.css";
import "./style.css";
const poster = localFont({
  src: "../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2",
  weight: "100 900",
  variable: "--poster",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
export const metadata = {
  title: "NORTH POLE • Gift Post",
  description: "Three AI elves debate your gift ideas. Santa chooses.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={poster.variable}>
      <body>{children}</body>
    </html>
  );
}
