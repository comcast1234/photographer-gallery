import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Gather — thoughtful photo delivery',
  description: 'A beautiful, simple way to share photographs with your clients.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
