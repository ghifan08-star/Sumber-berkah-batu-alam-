import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShoppingCart,
  Menu,
  X,
  Search,
  CheckCircle2,
  MapPin,
  Phone,
  ArrowRight,
  ArrowLeftRight,
  ChevronRight,
  Plus,
  Minus,
  Trash2,
  Home,
  Grid2X2,
  Images,
  MessageCircle
} from 'lucide-react';
import { productsData, Product } from './data/products';
import AOS from 'aos';
import { CompareProducts, ZoomPhoto } from './ProductTools';
import 'aos/dist/aos.css';

interface CartItem extends Product {
  quantity: number;
}

const asset = (path: string) => import.meta.env.BASE_URL + encodeURI(path.replace(/^\//, ''));
const unit = (product: Product) => product.category === 'Koral & Taman' ? 'kg' : 'm²';
const numericPrice = (product: Product) => typeof product.price === 'number' && Number.isFinite(product.price);
const displayPrice = (product: Product) => numericPrice(product)
  ? `Rp ${(product.price as number).toLocaleString('id-ID')}` : String(product.price);
const heroCategories = [
  { label: 'Untuk dinding', category: 'Batu Dinding' },
  { label: 'Untuk lantai', category: 'Batu Lantai' },
  { label: 'Untuk taman', category: 'Koral & Taman' },
];
const catalogCategories = ['Semua', 'Best Seller', 'Wallcladding', 'Batu Dinding', 'Batu Lantai', 'Koral & Taman', 'Marmer Dll'];

function ProductPhoto({ product, className }: { product: Product; className: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [product.image]);
  const local = product.image.startsWith('/logo/') || product.image.startsWith('logo/');
  return local && !failed
    ? <img src={asset(product.image)} alt={product.name} className={className} loading="lazy" onError={() => setFailed(true)} />
    : <div role="img" aria-label={`Foto ${product.name} belum tersedia`} className="product-photo-placeholder w-full h-full" data-category={product.category}>
        <span className="product-photo-placeholder-code">SB / {String(product.id).padStart(3, '0')}</span>
        <span className="product-photo-placeholder-name">{product.name}</span>
        <span className="product-photo-placeholder-note">Foto produk menyusul</span>
      </div>;
}

function readCart(): CartItem[] {
  try {
    const saved = JSON.parse(localStorage.getItem('sbba_cart') || '[]');
    if (!Array.isArray(saved)) return [];
    return saved.flatMap((line: { id: number; name?: string; category?: string; quantity: number }) => {
      const product = productsData.find(item => item.id === Number(line.id) && item.name === line.name)
        || productsData.find(item => item.name === line.name && item.category === line.category)
        || productsData.find(item => item.id === Number(line.id));
      const quantity = Math.floor(Number(line.quantity));
      return product && numericPrice(product) && quantity > 0 && quantity <= 10000
        ? [{ ...product, quantity }] : [];
    });
  } catch { return []; }
}

export default function App() {
  const [cart, setCart] = useState<CartItem[]>(readCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentFilter, setCurrentFilter] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get('kategori');
    return requested && catalogCategories.includes(requested) ? requested : 'Best Seller';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [displayCount, setDisplayCount] = useState(16);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(() => productsData.find(p => String(p.id) === new URLSearchParams(window.location.search).get('produk')) ?? null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [notification, setNotification] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ image: string; title: string; desc: string } | null>(null);
  const [footerVisible, setFooterVisible] = useState(false);
  const [heroCategory, setHeroCategory] = useState(0);
  const [activeSection, setActiveSection] = useState('beranda');

  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [zoomProduct, setZoomProduct] = useState<Product | null>(null);
  const [shareFallback, setShareFallback] = useState('');
  const comparedProducts = compareIds.map(id => productsData.find(p => p.id === id)!).filter(Boolean);
  const toggleCompare = (id: number) => {
    if (compareIds.includes(id)) { setCompareIds(old => old.filter(value => value !== id)); return; }
    if (compareIds.length >= 3) { showToast('Maksimal 3 produk. Hapus salah satu pilihan dahulu.'); return; }
    setCompareIds(old => [...old, id]);
  };
  const productLink = (p: Product) => {
    const url = new URL(window.location.href); url.search = ''; url.searchParams.set('produk', String(p.id)); url.hash = 'katalog'; return url.href;
  };
  const shareProduct = async (p: Product) => {
    try { await navigator.clipboard.writeText(productLink(p)); showToast('Tautan produk disalin.'); }
    catch { setShareFallback(productLink(p)); }
  };
  useEffect(() => {
    const url = new URL(window.location.href);
    if (selectedProduct) url.searchParams.set('produk', String(selectedProduct.id)); else url.searchParams.delete('produk');
    window.history.replaceState(null, '', url);
    setShareFallback('');
  }, [selectedProduct]);
  useEffect(() => {
    const sync = () => setSelectedProduct(productsData.find(p => String(p.id) === new URLSearchParams(window.location.search).get('produk')) ?? null);
    window.addEventListener('popstate', sync); return () => window.removeEventListener('popstate', sync);
  }, []);

  // Persistence
  useEffect(() => {
    localStorage.setItem('sbba_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    document.body.classList.toggle('sbba-modal-open', isCartOpen || selectedProduct !== null || lightbox !== null || compareOpen || zoomProduct !== null);
    return () => document.body.classList.remove('sbba-modal-open');
  }, [isCartOpen, selectedProduct, lightbox, compareOpen, zoomProduct]);

  useEffect(() => {
    const footer = document.querySelector('footer');
    if (!footer) return;
    const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting));
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setHeroCategory(current => (current + 1) % heroCategories.length), 3800);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>('main section[id]')];
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const line = window.innerHeight * .44;
        const current = sections.find(section => {
          const box = section.getBoundingClientRect();
          return box.top <= line && box.bottom > line;
        });
        if (current) setActiveSection(current.id);
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, []);

  // Scroll effects
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 80);

      const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const scrolled = (winScroll / height) * 100;
      setScrollProgress(scrolled);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // AOS Initialization
  useEffect(() => {
    AOS.init({
      duration: 1000,
      once: false,
      mirror: true,
    });
  }, []);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return productsData
      .filter(p => {
        const matchesFilter = currentFilter === 'Semua' ? true : currentFilter === 'Best Seller'
          ? p.bestSeller === true
          : p.category === currentFilter;
        const matchesSearch = `${p.name} ${p.category}`.toLowerCase().includes(searchQuery.trim().toLowerCase());
        return matchesFilter && matchesSearch;
      })
      .sort((a, b) => (b.bestSeller ? 1 : 0) - (a.bestSeller ? 1 : 0));
  }, [currentFilter, searchQuery]);

  const displayedProducts = useMemo(() => {
    return filteredProducts.slice(0, displayCount);
  }, [filteredProducts, displayCount]);

  const jumpToCategory = (index: number) => {
    setHeroCategory(index);
    setCurrentFilter(heroCategories[index].category);
    setDisplayCount(16);
    setIsMobileMenuOpen(false);
    document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Cart Actions
  const addToCart = (product: Product) => {
    if (!numericPrice(product)) return;
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    showToast(`${product.name} ditambahkan!`);
    setIsCartOpen(true);
  };

  const removeFromCart = (id: number) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const updateQuantity = (id: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : item;
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const cartTotal = cart.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const showToast = (text: string) => {
    setNotification(text);
    setTimeout(() => setNotification(null), 2000);
  };

  const handleCheckout = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (cart.length === 0) return alert('Keranjang kosong!');

    const formData = new FormData(e.currentTarget);
    const name = formData.get('name');
    const address = formData.get('address');

    let message = `*PESANAN BARU - SUMBER BERKAH BATU ALAM*\n\n`;
    message += `*Nama:* ${name}\n`;
    message += `*Alamat:* ${address}\n\n`;
    message += `*Daftar Pesanan:*\n`;

    cart.forEach((item, index) => {
      const subtotal = Number(item.price) * item.quantity;
      message += `${index + 1}. ${item.name} (${item.quantity} ${unit(item)} × ${displayPrice(item)}) - Rp ${subtotal.toLocaleString('id-ID')}\n`;
    });

    message += `\n*Total Estimasi:* Rp ${cartTotal.toLocaleString('id-ID')}\n`;
    message += `\n_Catatan: Admin akan menghitungkan ongkir berdasarkan berat total._`;

    const waUrl = `https://wa.me/6285364551484?text=${encodeURIComponent(message)}`;

    window.open(waUrl, '_blank', 'noopener,noreferrer');
    showToast('WhatsApp dibuka. Keranjang tetap tersimpan.');
  };

  return (
    <div className="bg-[#F9F9F9] text-[#1A1A1A] font-sans selection:bg-[#D4AF37] selection:text-white">
      {/* Scroll Progress */}
      <div
        className="fixed top-0 left-0 h-1 bg-[#D4AF37] z-[60] transition-all duration-100"
        style={{ width: `${scrollProgress}%` }}
      />

      {/* Navbar */}
      <nav aria-label="Navigasi utama" className={`site-top-nav fixed z-50 transition-all duration-300 ${isScrolled ? 'is-scrolled' : ''}`}>
        <div className="max-w-7xl mx-auto px-6 sm:px-6 lg:px-8 w-full">
          <div className={`flex justify-between items-center transition-all duration-300 transform-gpu ${isScrolled ? 'h-12 md:h-14' : 'h-20 md:h-24'}`}>
            <div className="flex items-center">
              <a href="#beranda" className="flex items-center gap-2 md:gap-3 group">
                <div className={`${isScrolled ? 'w-9 h-9 md:w-10 md:h-10' : 'w-10 h-10 md:w-12 md:h-12'} flex items-center justify-center transition-all group-hover:scale-110`}>
                  <img
                    src={asset('/logo/Logo Sumber Berkah Batu Alam.webp')}
                    alt="Logo Sumber Berkah Batu Alam"
                    className="w-full h-full object-cover rounded-full shadow-lg border-2 border-[#D4AF37]/20"
                  />
                </div>
                <span className={`text-sm md:text-xl font-serif font-black tracking-tighter transition-colors ${isScrolled ? 'text-[#1A1A1A]' : 'text-white'}`}>
                  SUMBER <span className="text-[#D4AF37]">BERKAH</span>
                </span>
              </a>
            </div>

            <div className={`desktop-nav hidden md:flex items-center gap-1 font-bold text-xs uppercase tracking-[0.2em] transition-colors ${isScrolled ? 'text-[#1A1A1A]' : 'text-white'}`}>
              {['Beranda', 'Tentang', 'Katalog', 'Galeri', 'Artikel', 'Lokasi'].map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase()}`}
                  className="nav-link"
                >
                  <span>{item}</span>
                </a>
              ))}
            </div>

            <div className="flex items-center gap-2 md:gap-4">
              <button
                onClick={() => setIsCartOpen(true)}
                aria-label={`Buka keranjang, ${cartCount} item`}
                className={`top-cart-button relative p-3 rounded-xl backdrop-blur-md border transition-all group flex items-center justify-center ${isScrolled
                  ? 'bg-black/5 border-black/5 text-[#1A1A1A] hover:bg-[#D4AF37] hover:text-white'
                  : 'bg-white/10 border-white/20 text-white hover:bg-[#D4AF37] hover:border-[#D4AF37]'
                  }`}
              >
                <ShoppingCart size={20} />
                <AnimatePresence>
                  {cartCount > 0 && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      className="absolute -top-2 -right-2 bg-[#D4AF37] text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-lg"
                    >
                      {cartCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
              <button
                className={`top-menu-trigger md:hidden p-2 transition-colors ${isScrolled ? 'text-[#1A1A1A]' : 'text-white'}`}
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label={isMobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mobile-top-menu absolute top-full right-6 w-48 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden md:hidden"
            >
              {['Beranda', 'Tentang', 'Katalog', 'Galeri', 'Artikel', 'Lokasi'].map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase()}`}
                  className="block px-6 py-4 text-xs font-bold uppercase tracking-widest text-[#1A1A1A] hover:bg-[#D4AF37]/10 hover:text-[#D4AF37] border-b border-gray-50 last:border-none text-center"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item}
                </a>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <main>
      {/* Hero Section */}
      <section id="beranda" className="hero-revised relative flex items-center justify-center px-4 overflow-hidden">
        <div className="hero-revised-image absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${asset('/logo/sumber-berkah-batu-alam.webp')})` }} />
        <div className="hero-revised-shade absolute inset-0" />
        <div className="hero-revised-content relative z-10 max-w-4xl text-center text-white">
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="hero-eyebrow">PILIHAN BATU ALAM</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .12 }} className="hero-title">
            Keindahan <span>batu alam</span> untuk ruang Anda.
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .22 }} className="hero-summary">
            Jelajahi batu untuk dinding, lantai, dan taman. Lihat foto, ukuran, dan harga sebelum memilih.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .32 }} className="hero-actions">
            <a href="#katalog" className="hero-primary">Jelajahi katalog <ArrowRight size={18} /></a>
            <a href="https://wa.me/6285364551484" target="_blank" rel="noopener noreferrer" className="hero-secondary">Tanya lewat WhatsApp</a>
          </motion.div>
          <div className="hero-discover" aria-label="Jelajahi menurut penggunaan">
            <div className="hero-discover-label"><span>JELAJAHI MATERIAL</span><AnimatePresence mode="wait"><motion.button key={heroCategory} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -7 }} transition={{ duration: .28 }} onClick={() => jumpToCategory(heroCategory)}>{heroCategories[heroCategory].label} <ArrowRight size={14} /></motion.button></AnimatePresence></div>
            <div className="hero-category-options">{heroCategories.map((item, index) => <button key={item.category} className={heroCategory === index ? 'is-active' : ''} aria-pressed={heroCategory === index} onClick={() => jumpToCategory(index)}>{item.category}</button>)}</div>
          </div>
        </div>
      </section>

      {/* Tentang Kami */}
      <section id="tentang" className="about-bridge py-24 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="about-layout grid md:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="about-bridge-photo relative"
            >
              <div className="absolute -top-10 -left-10 w-64 h-64 bg-[#D4AF37]/10 rounded-full blur-3xl"></div>
              <img src={asset('/logo/produk/gallery/sumber-berkah-batu-alam-gallery6.jpg')} alt="Tentang Kami" className="rounded-2xl shadow-2xl relative z-10" />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h4 className="text-[#D4AF37] uppercase tracking-widest font-bold mb-4">Tentang Kami</h4>
              <h2 className="text-4xl md:text-5xl font-bold mb-8 leading-tight">Pilihan Batu Alam untuk <br /> Beragam Kebutuhan</h2>
              <p className="text-gray-500 leading-relaxed mb-6">Sumber Berkah Batu Alam menyediakan pilihan batu untuk dinding, lantai, taman, dan dekorasi bangunan. Lihat tekstur, ukuran, dan harga di katalog untuk menemukan material yang sesuai.</p>
              <p className="text-gray-500 leading-relaxed mb-8">Anda dapat menyimpan pilihan di keranjang, lalu mengirim rincian pesanan melalui WhatsApp. Ketersediaan dan ongkir dikonfirmasi bersama penjual.</p>
              <ul className="space-y-4 mb-10">
                {[
                  'Pilihan untuk dinding, lantai, dan taman',
                  'Harga dan ukuran tersedia di katalog',
                  'Tanya dan pesan melalui WhatsApp'
                ].map((item) => (
                  <li key={item} className="flex items-center gap-3">
                    <span className="w-6 h-6 bg-[#D4AF37]/20 rounded-full flex items-center justify-center text-[#D4AF37]">
                      <CheckCircle2 size={14} />
                    </span>
                    <span className="font-semibold">{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Katalog Produk */}
      <section id="katalog" data-aos="fade-left" className="py-24 bg-[#F9F9F9] px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <motion.h4
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-[#D4AF37] uppercase tracking-widest font-bold mb-4"
            >
              Koleksi Produk
            </motion.h4>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-4xl md:text-5xl font-bold mb-8"
            >
              Katalog Batu Alam
            </motion.h2>
            <p className="text-gray-500 text-sm"><a href={asset('/koleksi/')} className="underline underline-offset-4 hover:text-[#9b771b]">Kenali pilihan batu menurut kategori</a></p>

            {/* Filter & Search */}
            <div className="flex flex-col md:flex-row gap-6 justify-center items-center mt-12">
              <div className="original-filter-scroll bg-white p-1.5 rounded-3xl border border-gray-100 shadow-sm gap-1" role="group" aria-label="Kategori produk">
                {catalogCategories.map((cat) => (
                  <button
                    key={cat}
                    aria-pressed={currentFilter === cat}
                    onClick={() => {
                      setCurrentFilter(cat);
                      setDisplayCount(16);
                    }}
                    className={`px-6 py-2.5 rounded-full text-xs font-bold transition-all ${currentFilter === cat
                      ? 'bg-[#D4AF37] text-white shadow-lg shadow-[#D4AF37]/20'
                      : 'text-gray-500 hover:bg-gray-100'
                      }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="relative w-full max-w-md">
                <input
                  type="search"
                  aria-label="Cari produk"
                  placeholder="Cari produk..."
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setDisplayCount(16); if (e.target.value.trim()) setCurrentFilter('Semua'); }}
                  className="w-full pl-12 pr-6 py-3.5 rounded-full bg-white border border-gray-100 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/20 transition-all"
                />
                <Search className="h-5 w-5 absolute left-5 top-1/2 transform -translate-y-1/2 text-gray-400" />
              </div>
            </div>
          </div>

          <p className="catalog-result-count text-center text-sm text-gray-500 mb-8" aria-live="polite">{filteredProducts.length} produk ditemukan{currentFilter !== 'Semua' ? ` di ${currentFilter}` : ''}</p>
          <p className="mobile-compare-guide"><ArrowLeftRight size={15} aria-hidden="true" /> Ketuk ikon ini untuk membandingkan hingga 3 produk.</p>
          {filteredProducts.length === 0 && <div className="text-center bg-white rounded-3xl px-6 py-12 mb-8"><h3 className="text-xl font-bold mb-2">Belum ada produk yang cocok</h3><p className="text-gray-500 mb-5">Coba kata lain atau lihat semua kategori.</p><button className="text-[#B8962E] font-bold" onClick={() => { setCurrentFilter('Semua'); setSearchQuery(''); }}>Lihat semua produk</button></div>}
          <motion.div
            layout
            className="shop-product-grid"
          >
            <AnimatePresence mode="popLayout">
              {displayedProducts.map((p) => (
                <motion.div
                  key={p.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="shop-product-card bg-white rounded-2xl overflow-hidden transition-all group border border-gray-100"
                  onClick={() => setSelectedProduct(p)}
                >
                  <div className="shop-card-photo relative overflow-hidden">
                    <ProductPhoto product={p} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                    {p.bestSeller && (
                      <span className="absolute top-4 left-4 bg-[#D4AF37] text-white text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-wider shadow-lg">
                        Best Seller
                      </span>
                    )}

                  </div>
                  <div className="shop-card-info">
                    <p className="text-[10px] text-[#D4AF37] font-black uppercase tracking-widest mb-2">{p.category}</p>
                    <h3 className="shop-card-name"><a href={productLink(p)} onClick={e => { e.preventDefault(); e.stopPropagation(); setSelectedProduct(p); }}>{p.name}</a></h3>
                    <p className="text-xl font-serif font-bold text-[#1A1A1A]">
                      {displayPrice(p)}
                      {numericPrice(p) && <span className="text-xs font-sans text-gray-400 font-normal ml-1">/{unit(p)}</span>}
                    </p>
                    <div className="shop-card-actions">
                    <button className="card-cart-button" aria-label={numericPrice(p) ? `Tambah ${p.name} ke keranjang` : `Tanya harga ${p.name}`} onClick={e => { e.stopPropagation(); if (numericPrice(p)) addToCart(p); else setSelectedProduct(p); }}>
                      <ShoppingCart size={16} aria-hidden="true" /><span className="cart-label-desktop">{numericPrice(p) ? 'Tambah ke keranjang' : 'Tanya harga'}</span><span className="cart-label-mobile">{numericPrice(p) ? 'Tambah' : 'Harga'}</span>
                    </button>
                    <button className="compare-pick" aria-label={`${compareIds.includes(p.id) ? 'Hapus' : 'Pilih'} ${p.name} untuk perbandingan`} title="Bandingkan produk" aria-pressed={compareIds.includes(p.id)} onClick={e => { e.stopPropagation(); toggleCompare(p.id); }}><ArrowLeftRight className="compare-mobile-icon" size={18} aria-hidden="true" /><span className="compare-label">{compareIds.includes(p.id) ? '✓ Dipilih' : '+ Bandingkan'}</span></button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>


          {displayCount < filteredProducts.length && (
            <div className="text-center mt-16">
              <button
                onClick={() => setDisplayCount(prev => prev + 16)}
                className="border-2 border-[#D4AF37] text-[#D4AF37] hover:bg-[#D4AF37] hover:text-white px-12 py-4 rounded-full font-bold transition-all transform hover:scale-105"
              >
                Lihat Selengkapnya
              </button>
            </div>
          )}
        </div>
      </section >

      {/* Galeri Proyek */}
      < section id="galeri" className="py-32 px-4 bg-white" >
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <motion.h4
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-[#D4AF37] uppercase tracking-widest font-black mb-4"
            >
              Inspirasi Desain
            </motion.h4>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-4xl md:text-5xl font-black mb-6 tracking-tight"
            >
              Galeri Proyek Pilihan
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="text-gray-500 max-w-2xl mx-auto"
            >
              Kumpulan hasil pemasangan batu alam kami yang memberikan karakter kuat pada setiap hunian.
            </motion.p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 auto-rows-[200px] md:auto-rows-[250px]">
            {[
              { id: 1, title: 'Luxury Terrace', desc: 'Palimanan & Candi', span: 'col-span-2', img: '/logo/produk/gallery/sumber-berkah-batu-alam-gallery2.jpg' },
              { id: 2, title: 'Modern Minimalist', desc: 'Palimanan & Candi', span: 'col-span-2', img: '/logo/produk/gallery/sumber-berkah-batu-alam-gallery1.jpg' },
              { id: 3, title: 'Elegant Wall', desc: 'Walcloding Pacito', span: '', img: '/logo/produk/gallery/sumber-berkah-batu-alam-gallery3.jpg' },
              { id: 4, title: 'Rustic Terrace', desc: 'Palimanan RTA', span: '', img: '/logo/produk/gallery/sumber-berkah-batu-alam-gallery6.jpg' },
              { id: 5, title: 'Contemporary Facade', desc: 'Walcloding 006', span: 'col-span-2 row-span-2', img: '/logo/produk/gallery/sumber-berkah-batu-alam-gallery4.jpg' },
              { id: 6, title: 'Natural Garden', desc: 'Andesit Bakar', span: '', img: '/logo/produk/gallery/sumber-berkah-batu-alam-gallery7.jpg' },
              { id: 7, title: 'Modern Exterior', desc: 'Batu Alam Mix', span: 'row-span-2', img: '/logo/produk/gallery/sumber-berkah-batu-alam-gallery8.jpg' },
              { id: 8, title: 'Minimalist Path', desc: 'Andesit 3030', span: '', img: '/logo/produk/gallery/sumber-berkah-batu-alam-gallery5.jpg' },
              { id: 9, title: 'Luxury Entrance', desc: 'Marmer Statuario', span: 'col-span-2', img: '/logo/produk/gallery/sumber-berkah-batu-alam-gallery9.jpg' },
            ].map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                className={`relative group overflow-hidden rounded-2xl cursor-pointer ${item.span}`}
                onClick={() => setLightbox({ image: asset(item.img), title: item.title, desc: item.desc })}
              >
                <img src={asset(item.img)} alt={item.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="text-center text-white p-6 transform translate-y-4 group-hover:translate-y-0 transition-transform">
                    <h4 className="font-bold text-xl mb-1">{item.title}</h4>
                    <p className="text-sm opacity-80">{item.desc}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section >

      {/* Artikel Terbaru */}
      < section id="artikel" className="py-24 bg-[#F9F9F9] px-4" >
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h4 className="text-[#D4AF37] uppercase tracking-widest font-bold mb-4">Blog & Tips</h4>
            <h2 className="text-4xl font-bold">Artikel Terbaru</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-10">
            {[
              { cat: 'Panduan', title: 'Memilih Batu Alam untuk Dinding Rumah', desc: 'Mulai dari lokasi pemasangan, tekstur, hingga ukuran material.', img: '/logo/produk/gallery/sumber-berkah-batu-alam-gallery3.jpg', slug: 'memilih-batu-alam-untuk-dinding-rumah' },
              { cat: 'Wallcladding', title: 'Panduan Wallcladding: Motif dan Ukuran', desc: 'Bandingkan motif, warna, dan ukuran sebelum memilih.', img: '/logo/produk/Wallcladding/Walcloding lock dp 20 x 40.jpg', slug: 'panduan-wallcladding-motif-ukuran' },
              { cat: 'Taman', title: 'Memilih Koral Taman dan Harga per Kg', desc: 'Pahami warna, kebutuhan, dan satuan harga koral.', img: '/logo/produk/gallery/sumber-berkah-batu-alam-gallery7.jpg', slug: 'memilih-koral-taman-harga-per-kg' },
              { cat: 'Tips Interior', title: 'Cara Merawat Batu Alam di Rumah', desc: 'Langkah dasar membersihkan dan merawat sesuai jenis material.', img: '/logo/produk/Wallcladding/Walcloding press orange td 19 x 40.jpeg', slug: 'cara-merawat-batu-alam' },
              { cat: 'Tren Desain', title: '5 Pilihan Batu Alam untuk Dinding Luar Rumah', desc: 'Bandingkan tampilan, ukuran, dan pilihan batu untuk fasad.', img: '/logo/produk/Wallcladding/Walcloding lock dp 20 x 40.jpg', slug: 'jenis-batu-alam-populer' },
              { cat: 'Panduan', title: 'Membandingkan Tekstur Batu Andesit dan Palimanan', desc: 'Bandingkan warna dan tekstur sebelum memilih produk.', img: '/logo/produk/gallery/sumber-berkah-batu-alam-home.jpg', slug: 'perbedaan-tekstur-andesit-palimanan' },
            ].map((art, idx) => (
              <a
                key={idx}
                href={asset(`/artikel/${art.slug}.html`)}
                target="_blank"
                rel="noopener noreferrer"
                className="block active:scale-[0.98] transition-all"
              >
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  className="group cursor-pointer bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all h-full"
                >
                  <div className="overflow-hidden h-64">
                    <img src={asset(art.img)} alt={art.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                  </div>
                  <div className="p-8">
                    <p className="text-[#D4AF37] text-[10px] font-black uppercase tracking-widest mb-4">{art.cat}</p>
                    <h3 className="text-2xl font-black mb-4 group-hover:text-[#D4AF37] transition-colors leading-tight">{art.title}</h3>
                    <p className="text-gray-500 text-sm mb-8 leading-relaxed">{art.desc}</p>
                    <span className="inline-flex items-center gap-2 font-black text-sm text-[#D4AF37] border-b-2 border-[#D4AF37] pb-1 group-hover:gap-4 transition-all">
                      Baca Selengkapnya
                    </span>
                  </div>
                </motion.div>
              </a>
            ))}
          </div>
          <div className="text-center mt-10"><a href={asset('/artikel/')} className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37] px-7 py-3 font-bold text-[#6e5411] hover:bg-[#D4AF37] hover:text-[#1A1A1A] transition-colors">Lihat semua 11 artikel <ArrowRight size={18} /></a></div>
        </div>
      </section >

      {/* Lokasi Cabang */}
      <section id="lokasi" data-aos="zoom-in" className="py-24 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h4 className="text-[#D4AF37] uppercase tracking-widest font-bold mb-4">Kunjungi Kami</h4>
            <h2 className="text-4xl font-bold">Lokasi Cabang</h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                city: 'Biaro',
                address: 'Jl. Raya Bukittinggi - Payakumbuh No.Km, RW.7, Biaro Gadang, Kec. Ampek Angkek, Kabupaten Agam, Sumatera Barat 26192',
                mapUrl: 'https://maps.app.goo.gl/5xjUKzvLWMgLreXB6?g_st=aw'
              },
              {
                city: 'Tanjung Pati',
                address: 'Jl. Tj. Pati, Koto Tuo, Kec. Harau, Kabupaten Lima Puluh Kota, Sumatera Barat 26271',
                mapUrl: 'https://maps.app.goo.gl/msWYJTS3KNdA9WW56?g_st=aw'
              },
              {
                city: 'Padang Tinggi',
                address: 'Jl. Imam Bonjol, Padang Tinggi, Kec. Payakumbuh Bar., Kota Payakumbuh, Sumatera Barat 26223',
                mapUrl: 'https://maps.app.goo.gl/YpGV4gtERqptMwoWA?g_st=aw'
              },
              {
                city: 'Bukittinggi',
                address: 'Jl. Raya Bukittinggi - Payakumbuh No.KM, RW.6, Biaro Gadang, Kec. Ampek Angkek, Kabupaten Agam, Sumatera Barat 26191',
                mapUrl: 'https://maps.app.goo.gl/gqTHnHxjEN7pvuMy7?g_st=aw'
              },
            ].map((loc, idx) => (
              <a
                key={idx}
                href={loc.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block group"
              >
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  className="bg-[#F9F9F9] p-8 rounded-2xl border border-gray-100 hover:shadow-xl transition-all h-full flex flex-col"
                >
                  <div className="w-12 h-12 bg-[#D4AF37]/10 rounded-full flex items-center justify-center text-[#D4AF37] mb-6 group-hover:bg-[#D4AF37] group-hover:text-white transition-colors">
                    <MapPin size={24} />
                  </div>
                  <h3 className="text-xl font-bold mb-4 text-gray-900">{loc.city}</h3>
                  <p className="text-gray-500 text-sm mb-6 leading-relaxed flex-grow">
                    {loc.address}
                  </p>
                  <div className="text-[#D4AF37] font-bold text-sm flex items-center gap-2 group-hover:gap-4 transition-all mt-auto">
                    Buka Google Maps <ArrowRight size={16} />
                  </div>
                </motion.div>
              </a>
            ))}
          </div>
        </div>
      </section>

      </main>
      {compareIds.length > 0 && !isCartOpen && !selectedProduct && !lightbox && !compareOpen && !zoomProduct && <div className="compare-tray" role="region" aria-label="Pilihan perbandingan">
        <span aria-live="polite">{compareIds.length}/3 produk<span className="compare-tray-hint">{compareIds.length < 2 ? 'Pilih 1 lagi' : 'Siap dibandingkan'}</span></span>
        <button disabled={compareIds.length < 2} onClick={() => setCompareOpen(true)}>Bandingkan</button>
        <button className="compare-reset" aria-label="Hapus semua pilihan perbandingan" onClick={() => setCompareIds([])}>Reset</button>
      </div>}


      {/* Footer */}
      < footer className="bg-[#1A1A1A] text-white pt-24 pb-12 px-4" >
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-12 mb-16">
            <div className="col-span-1 md:col-span-1">
              <a href="#beranda" className="flex items-center gap-2 mb-6 group">
                <img src={asset('/logo/Logo Sumber Berkah Batu Alam.webp')} alt="Logo" className="w-8 h-8 object-cover rounded-full" />
                <span className="text-xl font-serif font-bold tracking-tighter">
                  SUMBER <span className="text-[#D4AF37]">BERKAH</span>
                </span>
              </a>
              <p className="text-gray-400 text-sm leading-relaxed mb-8">Pilihan batu alam untuk dinding, lantai, taman, dan dekorasi hunian.</p>
            </div>
            <div>
              <h4 className="font-bold mb-6 uppercase tracking-widest text-xs">Navigasi</h4>
              <ul className="space-y-4 text-gray-400 text-sm">
                {['Beranda', 'Tentang Kami', 'Katalog Produk', 'Galeri Proyek'].map(item => (
                  <li key={item}><a href={`#${item.toLowerCase().split(' ')[0]}`} className="hover:text-[#D4AF37] transition-colors">{item}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-6 uppercase tracking-widest text-xs">Kategori</h4>
              <ul className="space-y-4 text-gray-400 text-sm">
                {['Best Seller', 'Wallcladding', 'Batu Dinding', 'Batu Lantai', 'Koral & Taman', 'Marmer Dll'].map(item => (
                  <li key={item}>
                    <button
                      onClick={() => {
                        setCurrentFilter(item);
                        document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="hover:text-[#D4AF37] transition-colors cursor-pointer text-left w-full"
                    >
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-6 uppercase tracking-widest text-xs">Kontak</h4>
              <ul className="space-y-4 text-gray-400 text-sm">
                <li className="flex items-start gap-3">
                  <Phone size={18} className="text-[#D4AF37] shrink-0" />
                  +62 853-6455-1484
                </li>
                <li className="flex items-start gap-3">
                  <MapPin size={18} className="text-[#D4AF37] shrink-0" />
                  <a href="#lokasi" className="hover:text-[#D4AF37] transition-colors">Lihat lokasi toko</a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-white/5 pt-12 flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-gray-500 text-[10px] uppercase tracking-widest text-center md:text-left">© 2026 Sumber Berkah Batu Alam. All Rights Reserved.</p>
          </div>
        </div>
      </footer >

      <nav className="mobile-bottom-nav" aria-label="Navigasi bawah HP">
        <a href="#beranda" className={activeSection === 'beranda' ? 'is-active' : ''} aria-current={activeSection === 'beranda' ? 'location' : undefined} onClick={() => setIsMobileMenuOpen(false)}><Home size={20} /><span>Beranda</span></a>
        <a href="#katalog" className={activeSection === 'katalog' ? 'is-active' : ''} aria-current={activeSection === 'katalog' ? 'location' : undefined} onClick={() => setIsMobileMenuOpen(false)}><Grid2X2 size={20} /><span>Katalog</span></a>
        <a href="#galeri" className={activeSection === 'galeri' ? 'is-active' : ''} aria-current={activeSection === 'galeri' ? 'location' : undefined} onClick={() => setIsMobileMenuOpen(false)}><Images size={20} /><span>Galeri</span></a>
        <a href="https://wa.me/6285364551484" target="_blank" rel="noopener noreferrer" aria-label="Hubungi lewat WhatsApp"><MessageCircle size={20} /><span>Chat</span></a>
        <button onClick={() => { setIsMobileMenuOpen(false); setIsCartOpen(true); }} aria-label={`Buka keranjang, ${cartCount} item`}><span className="mobile-cart-icon"><ShoppingCart size={20} />{cartCount > 0 && <b>{cartCount}</b>}</span><span>Keranjang</span></button>
      </nav>

      {/* Cart Sidebar */}
      <AnimatePresence>
        {
          isCartOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsCartOpen(false)}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]"
              />
              <motion.aside
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className={`fixed top-0 right-0 w-full max-w-md h-full bg-white z-[70] shadow-2xl flex flex-col cart-panel ${cart.length === 0 ? 'is-empty' : ''}`}
                role="dialog"
                aria-modal="true"
                aria-label="Keranjang Belanja"
              >
                <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                  <h2 className="text-xl font-bold">Keranjang Belanja</h2>
                  <button
                    onClick={() => setIsCartOpen(false)}
                    aria-label="Tutup keranjang"
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <X size={24} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {cart.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                      <ShoppingCart size={64} strokeWidth={1} className="mb-4 opacity-20" />
                      <p className="font-medium">Keranjang Anda masih kosong</p>
                    </div>
                  ) : (
                    cart.map(item => (
                      <div key={item.id} className="flex items-center gap-4 group">
                        <div className="w-20 h-20 shrink-0 overflow-hidden rounded-xl border border-gray-100">
                          <ProductPhoto product={item} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-sm truncate">{item.name}</h4>
                          <p className="text-[#D4AF37] text-sm font-serif font-bold">{displayPrice(item)} /{unit(item)}</p>
                          <div className="flex items-center gap-3 mt-3">
                            <button
                              onClick={() => updateQuantity(item.id, -1)}
                              className="w-7 h-7 border border-gray-200 rounded-lg flex items-center justify-center hover:bg-gray-50 transition-colors"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="text-sm font-black w-6 text-center">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.id, 1)}
                              className="w-7 h-7 border border-gray-200 rounded-lg flex items-center justify-center hover:bg-gray-50 transition-colors"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="p-2 text-gray-300 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-6 border-t border-gray-100 bg-[#F9F9F9]">
                  <div className="flex justify-between items-center mb-6">
                    <span className="text-gray-500 font-medium">Total Estimasi</span>
                    <span className="text-2xl font-serif font-bold text-[#D4AF37]">Rp {cartTotal.toLocaleString('id-ID')}</span>
                  </div>

                  <form onSubmit={handleCheckout} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-2">Nama Lengkap</label>
                      <input
                        name="name"
                        type="text"
                        required
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/20 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-2">Alamat Pengiriman</label>
                      <textarea
                        name="address"
                        required
                        rows={3}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/20 transition-all"
                      ></textarea>
                    </div>
                    <p className="text-[10px] text-gray-400 italic">Ongkir dan ketersediaan dikonfirmasi lewat WhatsApp. Keranjang tetap tersimpan.</p>
                    <button
                      type="submit"
                      disabled={cart.length === 0}
                      className="w-full bg-[#D4AF37] hover:bg-[#B8962E] disabled:bg-gray-300 text-white py-4 rounded-xl font-bold transition-all shadow-lg shadow-[#D4AF37]/20"
                    >
                      Checkout via WhatsApp
                    </button>
                  </form>
                </div>
              </motion.aside>
            </>
          )
        }
      </AnimatePresence >

      {zoomProduct && <ZoomPhoto product={zoomProduct} close={() => setZoomProduct(null)} />}
      {compareOpen && <CompareProducts products={comparedProducts} close={() => setCompareOpen(false)} remove={id => { const remaining = compareIds.filter(value => value !== id); setCompareIds(remaining); if (!remaining.length) setCompareOpen(false); }} view={p => { setCompareOpen(false); setSelectedProduct(p); }} />}
      {/* Product Modal */}
      <AnimatePresence>
        {
          selectedProduct && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedProduct(null)}
                className="fixed inset-0 bg-black/80 backdrop-blur-md z-[80]"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="fixed inset-0 z-[90] flex items-center justify-center p-4 pointer-events-none"
              >
                <div className="product-modal bg-white w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl relative pointer-events-auto">
                  <button
                    onClick={() => setSelectedProduct(null)}
                    className="absolute top-6 right-6 p-2 bg-white/80 backdrop-blur-md rounded-full text-[#1A1A1A] hover:bg-[#D4AF37] hover:text-white transition-all z-10 shadow-lg"
                  >
                    <X size={20} />
                  </button>
                  <div className="product-modal-inner p-8 md:p-12">
                    <div className="product-modal-grid grid md:grid-cols-2 gap-12">
                      <div className="product-media">
                      <div className="product-modal-photo relative h-80 min-h-[350px] rounded-2xl overflow-hidden shadow-inner">
                        <ProductPhoto product={selectedProduct} className="absolute inset-0 w-full h-full object-contain" />

                        {selectedProduct.bestSeller && (
                          <span className="absolute top-4 left-4 bg-[#D4AF37] text-white text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-wider shadow-lg">
                            Best Seller
                          </span>
                        )}
                      </div>
                      {!selectedProduct.image.includes('placehold.co') && <button className="zoom-launch" onClick={() => setZoomProduct(selectedProduct)} aria-label={`Perbesar foto ${selectedProduct.name}`}><Search size={15} aria-hidden="true" /> Lihat lebih dekat</button>}
                      </div>
                      <div className="flex flex-col justify-center">
                        <p className="text-[10px] text-[#D4AF37] font-black uppercase tracking-[0.3em] mb-4">{selectedProduct.category}</p>
                        <h2 className="text-3xl md:text-4xl font-bold mb-4 leading-tight">{selectedProduct.name}</h2>
                        <p className="product-modal-price text-3xl font-serif font-bold text-[#1A1A1A] mb-8">
                          {displayPrice(selectedProduct)}
                          {numericPrice(selectedProduct) && <span className="text-sm font-sans text-gray-400 font-normal ml-1">/{unit(selectedProduct)}</span>}
                        </p>
                        <p className="text-sm text-gray-500 mb-4">Ukuran: <strong className="text-gray-800">{selectedProduct.size}</strong></p>
                        <div className="product-modal-description prose prose-sm text-gray-500 mb-10 leading-relaxed">
                          <p>{selectedProduct.description}</p>
                        </div>
                        <div className="product-tools"><button onClick={() => shareProduct(selectedProduct)}>Salin tautan produk</button><button aria-pressed={compareIds.includes(selectedProduct.id)} onClick={() => toggleCompare(selectedProduct.id)}>{compareIds.includes(selectedProduct.id) ? '✓ Dipilih untuk dibandingkan' : '+ Bandingkan'}</button></div>
                        {shareFallback && <label className="share-fallback">Salin alamat ini<input readOnly value={shareFallback} onFocus={e => e.target.select()} /></label>}
                        <div className="flex flex-col sm:flex-row gap-4">
                          {numericPrice(selectedProduct) && <button
                            onClick={() => {
                              addToCart(selectedProduct);
                              setSelectedProduct(null);
                            }}
                            className="flex-1 bg-[#D4AF37] hover:bg-[#B8962E] text-white py-4 rounded-xl font-bold transition-all shadow-xl shadow-[#D4AF37]/20 flex items-center justify-center gap-2"
                          >
                            <ShoppingCart size={18} className="relative left-0 md:left-4" /> Tambah ke Keranjang
                          </button>}
                          <a
                            href={`https://wa.me/6285364551484?text=${encodeURIComponent('Halo Admin, saya ingin bertanya tentang produk: ' + selectedProduct.name)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 border-2 border-gray-100 hover:border-[#D4AF37] hover:text-[#D4AF37] py-4 rounded-xl font-bold text-center transition-all"
                          >
                            Tanya Admin
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </>
          )
        }
      </AnimatePresence >

      {/* Lightbox Modal */}
      <AnimatePresence>
        {
          lightbox && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4"
            >
              <div className="absolute inset-0 bg-black/95 backdrop-blur-xl" onClick={() => setLightbox(null)}></div>
              <div className="relative max-w-5xl w-full max-h-[90vh] flex flex-col items-center">
                <button
                  onClick={() => setLightbox(null)}
                  className="absolute -top-16 right-0 text-white hover:text-[#D4AF37] transition-colors"
                >
                  <X size={40} />
                </button>
                <motion.img
                  initial={{ scale: 0.9 }}
                  animate={{ scale: 1 }}
                  src={lightbox.image}
                  className="max-w-full max-h-[70vh] object-contain rounded-2xl shadow-2xl"
                />
                <div className="mt-8 text-center text-white">
                  <h4 className="text-2xl font-black mb-2">{lightbox.title}</h4>
                  <p className="text-gray-400">{lightbox.desc}</p>
                </div>
              </div>
            </motion.div>
          )
        }
      </AnimatePresence >

      {/* Notification Toast */}
      <AnimatePresence>
        {
          notification && (
            <motion.div
              initial={{ opacity: 0, y: 50, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: 50, x: '-50%' }}
              className="fixed bottom-24 left-1/2 bg-[#1A1A1A] text-white px-6 py-3 rounded-full shadow-2xl z-[200] flex items-center gap-3"
            >
              <CheckCircle2 size={20} className="text-[#D4AF37]" />
              <span className="text-sm font-bold">{notification}</span>
            </motion.div>
          )
        }
      </AnimatePresence >

      {/* Floating WA */}
      <motion.a
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1, rotate: 10 }}
        href="https://wa.me/6285364551484"
        target="_blank"
        rel="noopener noreferrer"
        /* flex, items-center, dan justify-center memastikan gambar di tengah */
        className={`wa-float fixed bottom-8 right-8 bg-[#25D366] text-white w-14 h-14 md:w-16 md:h-16 rounded-full flex items-center justify-center shadow-2xl z-50 hover:bg-[#128C7E] transition-colors ${footerVisible ? 'wa-footer-hidden' : ''}`}
        title="Hubungi Kami via WhatsApp"
      >
        {/* Mengganti SVG dengan IMG */}
        <img
          src={asset('/logo/whatsapp-icon-free-png.webp')}
          alt="WhatsApp"
          className="w-8 h-8 md:w-10 md:h-10 object-contain"
        />
      </motion.a>
    </div >
  );
}
