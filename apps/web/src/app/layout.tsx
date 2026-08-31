import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Collab Whiteboard — Real-Time Collaborative Canvas',
  description:
    'Real-time collaborative whiteboard and diagram tool built with Next.js, Konva, Zustand, and Socket.IO.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
