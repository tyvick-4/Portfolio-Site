import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';

/* Shared page shell. Lives in its own module so the server entry can render
   case studies without pulling in every page (and its browser-only deps). */
const Layout: React.FC = () => {
  return (
    <div className="bg-bg text-muted min-h-screen font-sans">
      <Header />
      <main className="pt-20">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default Layout;
