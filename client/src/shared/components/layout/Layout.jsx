import { motion } from 'framer-motion';
import { Outlet } from 'react-router-dom';

import Navbar from '@/shared/components/layout/Navbar';
import Footer from '@/shared/components/layout/Footer';

const Layout = () => {
  return (
    <div className="flex flex-col min-h-screen bg-base-100 text-neutral">
      {/* Top Navigation */}
      <Navbar />

      {/* Page Content */}
      <motion.main
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="flex-grow w-full bg-base-100 px-4 py-4 sm:px-8 sm:py-6 lg:px-12 xl:px-16"
      >
        <div className="mx-auto w-full max-w-none">
          <Outlet />
        </div>
      </motion.main>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Layout;
