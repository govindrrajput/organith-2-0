import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  Leaf,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { api } from '../../api/client';
import { useAppStore } from '../../store/useAppStore';
import ProductCard from '../../components/product/ProductCard';
import { ProductCardSkeleton } from '../../components/common/Skeletons';

const HOME_FAQS = [
  {
    q: 'How long does shipping take across India?',
    a: 'Orders are processed within 1–2 business days from Budhakhera, Uttar Pradesh. Delivery takes 2–4 business days in metro cities, 4–6 in Tier-2/3 cities, and 5–8 in remote areas.',
  },
  {
    q: 'What are the shipping charges?',
    a: 'Shipping is ₹59 for orders below ₹499, and FREE on all orders of ₹499 and above across India.',
  },
  {
    q: 'How is your Desi Cow Ghee prepared?',
    a: 'We follow the traditional Vedic Bilona method: boiled desi cow milk is set into curd overnight, hand-churned with a wooden mathani to extract makkhan, and slow-simmered on a low flame for a rich, danedar texture.',
  },
  {
    q: 'Which payment methods do you accept?',
    a: 'We support Cash on Delivery (COD) and online payments (UPI, cards, and net banking when gateway credentials are configured).',
  },
];

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [heroIdx, setHeroIdx] = useState(0);
  const showToast = useAppStore((s) => s.showToast);

  const heroCards = [
    {
      slug: 'desi-cow-ghee-bilona-method',
      badge: 'Vedic Bilona • Curd Churned',
      title: 'Pure Danedar Desi Cow Ghee prepared the slow, traditional way.',
      image: '/images/prod-ghee.png',
    },
    {
      slug: 'aprajita-butterfly-pea-flower-tea',
      badge: 'Natural Sapphire Infusion',
      title: 'Vibrant Aprajita Butterfly Pea Flower Tea for calm daily rituals.',
      image: '/images/prod-blue-tea.png',
    },
    {
      slug: 'desi-gud-organic-jaggery',
      badge: 'Unrefined Kitchen Staple',
      title: 'Wholesome organic Desi Gud blocks crafted in Budhakhera, UP.',
      image: '/images/prod-gud.png',
    },
  ];
  const activeHero = heroCards[heroIdx];
  const nextHero = () => setHeroIdx((i) => (i + 1) % heroCards.length);

  const { data: categories = [], isLoading: catLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async ({ signal }) => (await api.get('/categories/', { signal })).data,
    staleTime: 120_000,
  });

  const { data: productsData, isLoading: prodLoading } = useQuery({
    queryKey: ['products', 'home'],
    queryFn: async ({ signal }) => (await api.get('/products/?page_size=24', { signal })).data,
    staleTime: 60_000,
  });

  const products = productsData?.results || [];
  const bestSellers = products.filter((p) => p.is_best_seller).slice(0, 4);
  const weeklyDeals = products.filter((p) => p.is_weekly_deal).slice(0, 4);

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmitting(true);
    try {
      await api.post('/content/newsletter/subscribe/', { email: newsletterEmail.trim() });
      showToast('Thank you for joining the Organith journal!');
      setNewsletterEmail('');
    } catch {
      showToast('Please enter a valid email address.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-20 pb-8">
      {/* 1. Liquid-Glass Full-Bleed Atmospheric Hero */}
      <section className="relative overflow-hidden -mt-2 py-8 sm:py-12 lg:py-16">
        {/* Scenic moody botanical backdrop peeking around the glass slab */}
        <div
          className="absolute inset-0 bg-cover bg-center scale-105"
          style={{ backgroundImage: `url('/images/cat-wellness.png')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ivory/55 via-forest-900/25 to-forest-900/75 dark:from-forest-900/80 dark:via-forest-900/65 dark:to-[#0b1410]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Giant Ultra-Frosted Translucent Glass Slab */}
          <div className="relative overflow-hidden rounded-[2.25rem] border border-white/55 bg-white/30 p-7 shadow-[0_32px_90px_rgba(9,23,18,0.38),inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-2xl sm:p-12 lg:p-14 dark:border-white/15 dark:bg-[#0f1d17]/55">
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#F4DA3B]/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-28 -left-16 h-80 w-80 rounded-full bg-forest-400/25 blur-3xl" />

            <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              {/* Left Editorial Copy */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="lg:col-span-7 space-y-6"
              >
                {/* Frosted Trust Pill */}
                <div className="inline-flex items-center gap-2.5 rounded-full border border-white/55 bg-white/35 px-3.5 py-1.5 text-xs font-medium text-charcoal shadow-sm backdrop-blur-xl dark:border-white/15 dark:bg-white/10 dark:text-ivory">
                  <span className="flex -space-x-1.5">
                    <span className="h-5 w-5 rounded-full border border-white bg-forest-500 flex items-center justify-center text-[9px] text-ivory font-bold">G</span>
                    <span className="h-5 w-5 rounded-full border border-white bg-champagne flex items-center justify-center text-[9px] text-forest font-bold">O</span>
                    <span className="h-5 w-5 rounded-full border border-white bg-sage flex items-center justify-center text-[9px] text-ivory font-bold">✓</span>
                  </span>
                  <span>Farm-fresh essentials from Budhakhera, Uttar Pradesh.</span>
                </div>

                <h1 className="font-display text-5xl font-bold leading-[1.03] tracking-tight text-[#0E1813] sm:text-6xl lg:text-7xl dark:text-ivory">
                  Nature Doesn&apos;t Rush. <br />
                  Neither Do We.
                </h1>

                <p className="max-w-lg text-sm leading-relaxed text-[#1E2B24] sm:text-base dark:text-ivory/80">
                  Pure Bilona Desi Cow Ghee, organic jaggery, vibrant Aprajita Blue Tea, botanical wellness powders, and sacred Hawan Samagri — crafted without preservatives or shortcuts.
                </p>

                {/* Frosted Inline Newsletter / Shop CTA */}
                <form
                  onSubmit={handleNewsletter}
                  className="flex max-w-md items-center gap-2 rounded-full border border-white/55 bg-white/35 p-1.5 shadow-sm backdrop-blur-xl dark:border-white/15 dark:bg-white/10"
                >
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Enter your email for offers"
                    className="flex-1 bg-transparent px-4 py-2 text-sm text-[#0E1813] placeholder:text-[#2D3C34]/75 focus:outline-none dark:text-ivory dark:placeholder:text-ivory/60"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F4DA3B] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#111E17] shadow-md transition hover:bg-[#fae45c] active:scale-95 whitespace-nowrap"
                  >
                    <span>{submitting ? 'Joining...' : 'Join Now'}</span>
                    <Leaf className="h-3.5 w-3.5" />
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-5 pt-1 text-xs font-medium text-[#18261F] dark:text-ivory/75">
                  <span className="flex items-center gap-1.5">
                    <Truck className="h-4 w-4 text-forest dark:text-[#F4DA3B]" /> Free shipping ₹499+
                  </span>
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-forest dark:text-[#F4DA3B]" /> Verified Orders & COD
                  </span>
                </div>
              </motion.div>

              {/* Right Interactive Stacked Glass Card Deck */}
              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <div className="relative h-[400px] w-full max-w-[330px] sm:h-[430px]">
                  {/* Back stack card 2 */}
                  <div className="pointer-events-none absolute inset-y-4 -right-6 left-10 overflow-hidden rounded-[1.75rem] border border-white/40 bg-forest-800/40 shadow-xl backdrop-blur-md">
                    <img
                      src={heroCards[(heroIdx + 2) % heroCards.length].image}
                      alt=""
                      className="h-full w-full object-cover opacity-70"
                    />
                  </div>
                  {/* Back stack card 1 */}
                  <div className="pointer-events-none absolute inset-y-2 -right-3 left-5 overflow-hidden rounded-[1.75rem] border border-white/55 bg-white/40 shadow-xl backdrop-blur-md">
                    <img
                      src={heroCards[(heroIdx + 1) % heroCards.length].image}
                      alt=""
                      className="h-full w-full object-cover opacity-85"
                    />
                  </div>

                  {/* Active Front Card */}
                  <motion.div
                    key={activeHero.slug}
                    initial={{ opacity: 0.5, scale: 0.96, x: 16 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="relative h-full w-full overflow-hidden rounded-[1.75rem] border border-white/60 shadow-2xl"
                  >
                    <Link to={`/product/${activeHero.slug}`} className="block h-full w-full">
                      <img
                        src={activeHero.image}
                        alt={activeHero.title}
                        className="h-full w-full object-cover transition duration-700 hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/30" />
                    </Link>

                    {/* Top mini glass pill */}
                    <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/35 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                      <Sparkles className="h-3 w-3 text-[#F4DA3B]" />
                      <span>{activeHero.badge}</span>
                    </div>

                    {/* Bottom caption + vibrant yellow arrow button */}
                    <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
                      <p className="text-xs font-medium leading-snug text-white/95 line-clamp-3">
                        {activeHero.title}
                      </p>
                      <button
                        type="button"
                        onClick={nextHero}
                        aria-label="Next featured product"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F4DA3B] text-[#111E17] shadow-lg transition hover:scale-105 hover:bg-[#fae45c] active:scale-95"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </motion.div>
                </div>
              </div>
            </div>
          </div>

          {/* Subtle bottom bar inside atmospheric hero */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-white/80 px-2">
            <div className="flex items-center gap-5">
              <Link to="/shop" className="hover:text-white transition">Shop All</Link>
              <Link to="/about" className="hover:text-white transition">Our Story</Link>
              <Link to="/contact" className="hover:text-white transition">Contact</Link>
            </div>
            <span>organith.store • Pure Traditional Living</span>
          </div>
        </div>
      </section>

      {/* 2. Featured Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">Curated Isles</p>
            <h2 className="mt-1 font-display text-4xl font-bold text-forest">Shop by Category</h2>
          </div>
          <Link to="/shop" className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {catLoading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-40 rounded-3xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/categories/${cat.slug}`}
                className="group relative overflow-hidden rounded-3xl border border-white/60 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
              >
                <img
                  src={cat.resolved_banner || '/images/cat-bestseller.svg'}
                  alt={cat.name}
                  className="h-44 w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-900/80 via-forest-900/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-ivory">
                  <p className="font-display text-xl font-semibold leading-tight">{cat.name}</p>
                  <p className="mt-0.5 text-[11px] text-ivory/80">{cat.product_count} products</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 3. Best Sellers */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">Most Loved</p>
            <h2 className="mt-1 font-display text-4xl font-bold text-forest">Best Sellers</h2>
          </div>
          <Link to="/categories/best-seller" className="text-sm font-semibold text-forest hover:underline flex items-center gap-1">
            See all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {prodLoading
            ? [0, 1, 2, 3].map((i) => <ProductCardSkeleton key={i} />)
            : bestSellers.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* 4. Promotional Glass Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-forest p-8 sm:p-12 text-ivory shadow-glass-lg">
          <div className="pointer-events-none absolute -right-20 -bottom-20 h-72 w-72 rounded-full bg-champagne/25 blur-3xl" />
          <div className="relative grid grid-cols-1 items-center gap-8 md:grid-cols-12">
            <div className="md:col-span-8 space-y-4">
              <span className="inline-block rounded-full border border-champagne/40 bg-champagne/15 px-3 py-1 text-xs font-semibold text-champagne-light">
                Verified Store Offer
              </span>
              <h2 className="font-display text-4xl font-bold sm:text-5xl">
                Free Pan-India Shipping on Orders ₹499+
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-ivory/80 sm:text-base">
                Apply code <strong className="text-champagne-light">PURE10</strong> at checkout for 10% off orders above ₹499 (up to ₹250). Standard shipping is just ₹59 below ₹499.
              </p>
              <Link
                to="/offers"
                className="inline-flex items-center gap-2 rounded-full bg-ivory px-6 py-3 text-sm font-semibold text-forest transition hover:bg-champagne-light"
              >
                View Current Offers <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="hidden md:flex md:col-span-4 justify-end">
              <img
                src="/images/prod-blue-tea.png"
                alt="Aprajita Blue Tea"
                className="h-48 w-48 rounded-2xl border border-white/20 object-cover shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 5. Weekly Discounts / Full Lineup */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">Seasonal Savings</p>
            <h2 className="mt-1 font-display text-4xl font-bold text-forest">Weekly Highlights</h2>
          </div>
          <Link to="/shop" className="text-sm font-semibold text-forest hover:underline flex items-center gap-1">
            Shop all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {prodLoading
            ? [0, 1, 2, 3].map((i) => <ProductCardSkeleton key={i} />)
            : (weeklyDeals.length ? weeklyDeals : products.slice(0, 4)).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
        </div>
      </section>

      {/* 6. Brand Story & Benefits */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">Why Organith</p>
            <h2 className="font-display text-4xl font-bold text-forest sm:text-5xl">
              Honest Preparation, Rooted in Tradition.
            </h2>
            <p className="text-sm leading-relaxed text-charcoal-muted sm:text-base">
              Based in Budhakhera, Uttar Pradesh, Organith brings traditional Indian pantry, wellness, and ritual staples directly to your home — without unnecessary chemicals, artificial colors, or industrial shortcuts.
            </p>
            <Link to="/about" className="btn-secondary">
              Read Our Story
            </Link>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              { icon: Leaf, title: 'Pure & Chemical-Free', desc: 'No preservatives, artificial colors, or synthetic fillers across our catalog.' },
              { icon: Sparkles, title: 'Traditional Bilona Craft', desc: 'Hand-churned curd-to-makkhan ghee prepared in small batches for danedar richness.' },
              { icon: Truck, title: 'Fast Pan-India Delivery', desc: 'Processed within 1–2 business days with tracking sent right to your inbox.' },
              { icon: ShieldCheck, title: 'Transparent Pricing', desc: 'Every pack size carries clear MRP, savings, and server-verified checkout totals.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="glass-panel rounded-3xl p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest/10 text-forest">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-2xl font-semibold text-forest">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-charcoal-muted">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FAQ Accordion */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">Helpful Answers</p>
          <h2 className="mt-1 font-display text-4xl font-bold text-forest">Frequently Asked Questions</h2>
        </div>
        <div className="space-y-3">
          {HOME_FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q} className="glass-panel overflow-hidden rounded-2xl">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-forest"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-forest/10 px-6 pb-5 pt-3 text-sm leading-relaxed text-charcoal-muted">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. Newsletter */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="glass-panel rounded-[2rem] p-8 sm:p-12 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">The Journal</p>
          <h2 className="mt-2 font-display text-4xl font-bold text-forest">
            Seasonal Harvests & Offers
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-charcoal-muted">
            Subscribe for new batch updates, traditional recipes, and exclusive subscriber savings.
          </p>
          <form onSubmit={handleNewsletter} className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-glass flex-1"
            />
            <button type="submit" disabled={submitting} className="btn-primary whitespace-nowrap">
              {submitting ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
