import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ThirdMan — Beyond the 90 Minutes',
  description:
    'Interactive football tactics library and 2.5D tactical studio. Explore modern possession, pressing traps, and set-piece routines frame by frame.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-obsidian text-slate-100 selection:bg-cyanAccent/30 selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
