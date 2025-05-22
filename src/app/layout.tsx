
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Toaster } from "@/components/ui/toaster";
import ApplyFontBodyClass from '@/components/common/ApplyFontBodyClass';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'IntelliFind - AI Tool Directory',
  description: 'Discover, compare, and explore the best AI tools and applications, curated for your needs.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Ensure no whitespace between <html> and <body>
    <html lang="en"><body className="font-sans antialiased flex flex-col min-h-screen bg-background">
        <ApplyFontBodyClass fontVariableClass={inter.variable} />
        <Navbar />
        <main className="flex-grow container mx-auto px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
        <Footer />
        <Toaster />
      </body></html> // Ensure no whitespace between </body> and </html>
  );
}
