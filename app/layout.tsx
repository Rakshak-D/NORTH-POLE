import "@fontsource-variable/fraunces";
import "@fontsource/kalam/latin-400.css";
import "@fontsource/kalam/latin-700.css";
import "./style.css";
export const metadata = {
  title: "NORTH POLE • The living letter",
  description: "Three elves. One letter. One verdict.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
