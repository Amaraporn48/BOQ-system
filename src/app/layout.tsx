import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { Sidebar } from '@/components/Sidebar';

export const metadata: Metadata = {
  title: 'ระบบจัดทำใบเสนอราคาและ BOQ (Quotation & BOQ Management)',
  description: 'ระบบจัดทำใบเสนอราคาและ Bill of Quantities ศูนย์กลางสำหรับองค์กรวิศวกรรมและรับเหมาก่อสร้าง',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body className="min-h-screen bg-slate-50 antialiased flex flex-col lg:flex-row text-slate-800 lg:h-screen lg:overflow-hidden overflow-x-hidden">
        <AuthProvider>
          <Sidebar />
          <main className="flex-1 flex flex-col min-w-0 min-h-screen lg:min-h-0 lg:h-screen lg:overflow-y-auto">
            {children}
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}
