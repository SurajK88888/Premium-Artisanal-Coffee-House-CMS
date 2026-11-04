import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { TurntableCarousel3D } from './components/TurntableCarousel3D';
import { AboutSection } from './components/AboutSection';
import { WhyChooseUs } from './components/WhyChooseUs';
import { SignatureExperience } from './components/SignatureExperience';
import { MenuSection } from './components/MenuSection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { NewsletterSection } from './components/NewsletterSection';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CustomerProfileModal } from './components/CustomerProfileModal';
import { ToastContainer } from './components/ToastContainer';
import { CustomCursor } from './components/CustomCursor';
import { AdminLogin } from './components/admin/AdminLogin';
import { AdminDashboard } from './components/admin/AdminDashboard';

const MainLayout: React.FC = () => {
  const { currentRoute, currentUser } = useApp();

  // Route 1: Admin Console
  if (currentRoute === 'admin') {
    if (!currentUser) {
      return <AdminLogin />;
    }
    return <AdminDashboard />;
  }

  // Route 2: Admin Login
  if (currentRoute === 'admin-login') {
    return <AdminLogin />;
  }

  // Route 3: Dedicated Menu Catalog
  if (currentRoute === 'menu') {
    return (
      <div className="relative min-h-screen bg-[#180D09]">
        <Navbar />
        <main>
          <MenuSection />
        </main>
        <Footer />
        <CartDrawer />
        <CheckoutModal />
        <ProductDetailModal />
        <CustomerProfileModal />
        <ToastContainer />
        <CustomCursor />
      </div>
    );
  }

  // Default Route: Homepage
  return (
    <div className="relative min-h-screen bg-[#180D09]">
      <Navbar />
      <main>
        <Hero />
        <TurntableCarousel3D />
        <AboutSection />
        <WhyChooseUs />
        <SignatureExperience />
        <TestimonialsSection />
        <NewsletterSection />
      </main>
      <Footer />
      <CartDrawer />
      <CheckoutModal />
      <ProductDetailModal />
      <CustomerProfileModal />
      <ToastContainer />
      <CustomCursor />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
