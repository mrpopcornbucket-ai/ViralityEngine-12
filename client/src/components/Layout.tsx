import { ReactNode, useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <Sidebar />
      </div>
      
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
          {/* Sliding Sidebar */}
          <div className="fixed left-0 top-0 h-full z-50 md:hidden animate-in slide-in-from-left duration-300">
            <Sidebar onClose={() => setMobileMenuOpen(false)} />
          </div>
        </>
      )}
      
      <main className="flex-1 flex flex-col min-w-0">
        <Header 
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
        />
        <div className="p-3 sm:p-6 flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}