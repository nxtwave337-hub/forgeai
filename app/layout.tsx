import "./globals.css";

export const metadata = {
title: "ForgeAI",
description: "Free open source AI app builder — build apps with your own API key",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}