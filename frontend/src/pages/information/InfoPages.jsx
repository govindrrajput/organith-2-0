import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Mail, MapPin, Phone, Tag, Truck } from 'lucide-react';
import { api, extractErrorMessage } from '../../api/client';
import { useAppStore } from '../../store/useAppStore';
import { toTitleCaseInput } from '../../utils/format';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 space-y-6">
      <div className="glass-panel rounded-[2rem] p-8 sm:p-12 space-y-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">Our Story</p>
        <h1 className="font-display text-5xl font-bold text-forest">About Organith</h1>
        <p className="text-base leading-relaxed text-charcoal-muted">
          Organith promotes healthy, conscious living by offering traditional, farm-fresh, eco-friendly, and chemical-free Indian kitchen staples, herbal teas, natural wellness powders, and sacred ritual essentials.
        </p>
        <p className="text-base leading-relaxed text-charcoal-muted">
          Rooted in <strong>Budhakhera, Uttar Pradesh, India</strong>, every staple — from our slow-churned Vedic Bilona Desi Cow Ghee to organic jaggery (gud), shakkar, Aprajita Blue Tea, Multani Mitti, Neem Powder, and Hawan Samagri — is prepared with respect for tradition and transparency.
        </p>
      </div>
    </div>
  );
}

export function ContactPage() {
  const showToast = useAppStore((s) => s.showToast);
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/content/contact/', form);
      showToast('Message sent! We will respond shortly.');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <div className="md:col-span-5 glass-panel rounded-3xl p-8 space-y-5">
          <h1 className="font-display text-4xl font-bold text-forest">Contact Us</h1>
          <p className="text-sm text-charcoal-muted">Reach our team for product inquiries, order support, or bulk orders.</p>
          <div className="space-y-3 text-sm text-forest">
            <div className="flex items-center gap-3"><Mail className="h-4 w-4 text-champagne-dark" /> info@organith.store</div>
            <div className="flex items-center gap-3"><Phone className="h-4 w-4 text-champagne-dark" /> +91 92581 67128</div>
            <div className="flex items-center gap-3"><MapPin className="h-4 w-4 text-champagne-dark" /> Budhakhera, Uttar Pradesh, India</div>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="md:col-span-7 glass-panel rounded-3xl p-8 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: toTitleCaseInput(e.target.value) })} className="input-glass" autoCapitalize="words" />
            <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-glass" />
          </div>
          <input placeholder="Phone / WhatsApp (optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-glass" />
          <input placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input-glass" />
          <textarea required rows={4} placeholder="How can we help?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input-glass" />
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function DeliveryPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="glass-panel rounded-[2rem] p-8 sm:p-12 space-y-6">
        <div className="flex items-center gap-3 text-forest">
          <Truck className="h-7 w-7 text-champagne-dark" />
          <h1 className="font-display text-4xl font-bold">Delivery & Shipping</h1>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: 'Metro Cities', time: '2–4 business days' },
            { label: 'Tier-2 / Tier-3', time: '4–6 business days' },
            { label: 'Rural / Remote', time: '5–8 business days' },
          ].map((d) => (
            <div key={d.label} className="rounded-2xl bg-white/70 border border-forest/10 p-5 text-center">
              <p className="text-xs uppercase tracking-wider text-charcoal-soft">{d.label}</p>
              <p className="mt-1 font-display text-2xl font-bold text-forest">{d.time}</p>
            </div>
          ))}
        </div>
        <p className="text-sm leading-relaxed text-charcoal-muted">
          Orders are dispatched within 1–2 business days (excluding Sundays and public holidays) from Budhakhera, Uttar Pradesh. Shipping is <strong>₹59</strong> on orders below ₹499 and <strong>FREE</strong> on all orders of ₹499 and above. Tracking details are sent via email/SMS once dispatched.
        </p>
      </div>
    </div>
  );
}

export function OffersPage() {
  const { data } = useQuery({
    queryKey: ['offers'],
    queryFn: async () => (await api.get('/promotions/offers/')).data,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 space-y-6">
      <h1 className="font-display text-5xl font-bold text-forest">Offers & Coupons</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="glass-panel rounded-3xl p-6 space-y-2">
          <span className="badge-champagne"><Truck className="h-3.5 w-3.5" /> Automatic</span>
          <h2 className="font-display text-3xl font-bold text-forest">Free Shipping ₹499+</h2>
          <p className="text-sm text-charcoal-muted">Automatically applied at checkout across India on orders of ₹499 or more.</p>
        </div>
        {(data?.offers || []).map((offer) => (
          <div key={offer.code} className="glass-panel rounded-3xl p-6 space-y-2">
            <span className="badge-champagne"><Tag className="h-3.5 w-3.5" /> Code: {offer.code}</span>
            <h2 className="font-display text-3xl font-bold text-forest">
              {offer.discount_type === 'PERCENT' ? `${Number(offer.discount_value)}% Off` : `₹${offer.discount_value} Off`}
            </h2>
            <p className="text-sm text-charcoal-muted">{offer.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PolicyPage({ slug }) {
  const { data, isLoading } = useQuery({
    queryKey: ['policy', slug],
    queryFn: async () => (await api.get(`/content/policies/${slug}/`)).data,
  });

  if (isLoading) return <div className="mx-auto max-w-4xl px-4 py-12"><div className="skeleton h-64 rounded-3xl" /></div>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="glass-panel rounded-[2rem] p-8 sm:p-12 space-y-4">
        {data?.is_placeholder && (
          <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
            Admin-Editable Placeholder
          </span>
        )}
        <h1 className="font-display text-4xl font-bold text-forest">{data?.title}</h1>
        <p className="whitespace-pre-line text-sm leading-relaxed text-charcoal-muted sm:text-base">
          {data?.content}
        </p>
      </div>
    </div>
  );
}
