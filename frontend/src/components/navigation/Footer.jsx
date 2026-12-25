import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export default function Footer() {
  const theme = useAppStore((s) => s.theme);

  return (
    <footer className="mt-24 border-t border-forest/10 bg-white/60 text-charcoal backdrop-blur-2xl transition-colors duration-300 dark:border-white/10 dark:bg-[#0d1914]/90 dark:text-ivory/85">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link to="/" className="inline-block">
              <img
                src={theme === 'dark' ? '/images/organith-logo-dark.png' : '/images/organith-logo.png'}
                alt="Organith"
                className="h-12 w-auto object-contain"
              />
            </Link>
            <p className="text-sm leading-relaxed text-charcoal-muted dark:text-ivory/70">
              Traditional, farm-fresh, and conscious Indian essentials crafted with honest preparation — from Bilona Desi Cow Ghee to sacred herbal blends.
            </p>
            <div className="space-y-2 text-xs text-charcoal-muted dark:text-ivory/75">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-forest dark:text-champagne" />
                <span>Budhakhera, Uttar Pradesh, India</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-forest dark:text-champagne" />
                <a href="mailto:info@organith.store" className="hover:text-forest dark:hover:text-ivory">info@organith.store</a>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-forest dark:text-champagne" />
                <a href="tel:+919258167128" className="hover:text-forest dark:hover:text-ivory">+91 92581 67128</a>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-forest dark:text-champagne-light mb-4">
              Shop Categories
            </h3>
            <ul className="space-y-2.5 text-sm text-charcoal-muted dark:text-ivory/75">
              <li><Link to="/categories/best-seller" className="hover:text-forest dark:hover:text-ivory transition">Best Sellers</Link></li>
              <li><Link to="/categories/kitchen-essentials" className="hover:text-forest dark:hover:text-ivory transition">Kitchen Essentials</Link></li>
              <li><Link to="/categories/natural-wellness" className="hover:text-forest dark:hover:text-ivory transition">Natural Wellness</Link></li>
              <li><Link to="/categories/beverages-health-tonics" className="hover:text-forest dark:hover:text-ivory transition">Beverages & Health Tonics</Link></li>
              <li><Link to="/categories/ritual-pooja-items" className="hover:text-forest dark:hover:text-ivory transition">Ritual & Pooja Items</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-forest dark:text-champagne-light mb-4">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm text-charcoal-muted dark:text-ivory/75">
              <li><Link to="/about" className="hover:text-forest dark:hover:text-ivory transition">About Us</Link></li>
              <li><Link to="/delivery" className="hover:text-forest dark:hover:text-ivory transition">Delivery Information</Link></li>
              <li><Link to="/store-location" className="hover:text-forest dark:hover:text-ivory transition">Store Origin & Location</Link></li>
              <li><Link to="/offers" className="hover:text-forest dark:hover:text-ivory transition">Offers & Coupons</Link></li>
              <li><Link to="/contact" className="hover:text-forest dark:hover:text-ivory transition">Contact Support</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-forest dark:text-champagne-light mb-4">
              Policies
            </h3>
            <ul className="space-y-2.5 text-sm text-charcoal-muted dark:text-ivory/75">
              <li><Link to="/shipping-policy" className="hover:text-forest dark:hover:text-ivory transition">Shipping Policy</Link></li>
              <li><Link to="/refund-policy" className="hover:text-forest dark:hover:text-ivory transition">Refund & Returns Policy</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-forest dark:hover:text-ivory transition">Privacy Policy</Link></li>
              <li><Link to="/terms-and-conditions" className="hover:text-forest dark:hover:text-ivory transition">Terms & Conditions</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-forest/10 pt-8 text-xs text-charcoal-soft dark:border-white/10 dark:text-ivory/60 sm:flex-row">
          <p>© {new Date().getFullYear()} Organith. All rights reserved.</p>
          <p>Free shipping ₹499+ • COD & Online Payments Supported</p>
        </div>
      </div>
    </footer>
  );
}
