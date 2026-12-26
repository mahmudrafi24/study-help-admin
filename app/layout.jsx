import "./globals.css";

export const metadata = {
  title: "StudyHelp • Administration",
  referrer: "no-referrer",
  icons: { icon: "/assets/dashboard.svg" },
};

export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
