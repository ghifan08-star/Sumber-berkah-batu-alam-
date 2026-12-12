import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, MapPin, Menu, Minus, Plus, Search, ShoppingBag, Trash2, X } from 'lucide-react';
import { productsData, type Product } from './data/products';

const base = import.meta.env.BASE_URL;
const phone = '6285364551484';
const categories = ['Semua', 'Best Seller', 'Wallcladding', 'Batu Dinding', 'Batu Lantai', 'Koral & Taman', 'Marmer Dll'];
const asset = (path: string) => base + encodeURI(path.replace(/^\//, ''));
const price = (p: Product) => typeof p.price === 'number' ? 'Rp ' + p.price.toLocaleString('id-ID') : p.price;
const unit = (p: Product) => p.category === 'Koral & Taman' ? 'kg' : 'm²';
const hasPrice = (p: Product) => typeof p.price === 'number' && Number.isFinite(p.price);
const formatMoney = (n: number) => 'Rp ' + n.toLocaleString('id-ID');
const gallery = [
  ['sumber-berkah-batu-alam-gallery5.jpg', 'Pola batu pada lantai'],
  ['sumber-berkah-batu-alam-home.jpg', 'Batu alam pada dinding'],
  ['sumber-berkah-batu-alam-gallery7.jpg', 'Batu alam pada taman'],
  ['sumber-berkah-batu-alam-gallery9.jpg', 'Batu alam pada fasad'],
  ['sumber-berkah-batu-alam-gallery2.jpg', 'Pilar batu alam'],
  ['sumber-berkah-batu-alam-gallery4.jpg', 'Batu alam pada area luar'],
];
const galleryImage = (file: string) => asset('/logo/produk/gallery/' + file);
const articles = [
  { slug: 'cara-merawat-batu-alam', title: 'Cara Merawat Batu Alam Agar Tetap Berkilau', image: '/logo/produk/Wallcladding/Walcloding press orange td 19 x 40.jpeg', kind: 'Perawatan' },
  { slug: 'jenis-batu-alam-populer', title: '5 Jenis Batu Alam Terpopuler untuk Dinding Luar', image: '/logo/produk/Wallcladding/Walcloding lock dp 20 x 40.jpg', kind: 'Pilihan material' },
  { slug: 'perbedaan-tekstur-andesit-palimanan', title: 'Mengenal Perbedaan Tekstur Batu Andesit dan Palimanan', image: '/logo/produk/gallery/sumber-berkah-batu-alam-home.jpg', kind: 'Panduan' },
];
const locations = [
  { city: 'Biaro', address: 'Jl. Raya Bukittinggi - Payakumbuh No.Km, RW.7, Biaro Gadang, Kec. Ampek Angkek, Kabupaten Agam, Sumatera Barat 26192', map: 'https://maps.app.goo.gl/5xjUKzvLWMgLreXB6?g_st=aw' },
  { city: 'Tanjung Pati', address: 'Jl. Tj. Pati, Koto Tuo, Kec. Harau, Kabupaten Lima Puluh Kota, Sumatera Barat 26271', map: 'https://maps.app.goo.gl/msWYJTS3KNdA9WW56?g_st=aw' },
  { city: 'Padang Tinggi', address: 'Jl. Imam Bonjol, Padang Tinggi, Kec. Payakumbuh Bar., Kota Payakumbuh, Sumatera Barat 26223', map: 'https://maps.app.goo.gl/YpGV4gtERqptMwoWA?g_st=aw' },
  { city: 'Bukittinggi', address: 'Jl. Raya Bukittinggi - Payakumbuh No.KM, RW.6, Biaro Gadang, Kec. Ampek Angkek, Kabupaten Agam, Sumatera Barat 26191', map: 'https://maps.app.goo.gl/gqTHnHxjEN7pvuMy7?g_st=aw' },
];
type Line = { id: number; quantity: number };
function savedCart(): Line[] {
  try {
    const value = JSON.parse(localStorage.getItem('sbba_cart') || '[]');
    if (!Array.isArray(value)) return [];
    return value.map((x: Line) => ({ id: Number(x.id), quantity: Math.max(1, Math.floor(Number(x.quantity) || 1)) }))
      .filter((x: Line) => productsData.some(p => p.id === x.id && hasPrice(p)));
  } catch { return []; }
}
function ProductImage({ product }: { product: Product }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [product.image]);
  const local = product.image.startsWith('/logo/') || product.image.startsWith('logo/');
  return local && !failed
    ? <img src={asset(product.image)} alt={product.name} loading="lazy" onError={() => setFailed(true)} />
    : <div className="image-missing" role="img" aria-label={`Foto ${product.name} belum tersedia`}>Foto belum tersedia</div>;
}
function Price({ product }: { product: Product }) {
  return <>{price(product)}{hasPrice(product) && <small> /{unit(product)}</small>}</>;
}

export default function App() {
  const [cart, setCart] = useState<Line[]>(savedCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [filter, setFilter] = useState('Best Seller');
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(12);
  const [selected, setSelected] = useState<Product | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => { localStorage.setItem('sbba_cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => {
    document.body.classList.toggle('modal-open', cartOpen || selected !== null || lightbox !== null);
    return () => document.body.classList.remove('modal-open');
  }, [cartOpen, selected, lightbox]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setCartOpen(false); setSelected(null); setLightbox(null); setMenuOpen(false); }
      if (lightbox !== null && e.key === 'ArrowRight') setLightbox((lightbox + 1) % gallery.length);
      if (lightbox !== null && e.key === 'ArrowLeft') setLightbox((lightbox - 1 + gallery.length) % gallery.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 2500);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const footer = document.querySelector('.site-footer');
    if (!footer) return;
    const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting));
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  const filtered = useMemo(() => productsData.filter(p => {
    const matchesCategory = filter === 'Semua' || (filter === 'Best Seller' ? p.bestSeller : p.category === filter);
    return matchesCategory && (!search.trim() || `${p.name} ${p.category}`.toLowerCase().includes(search.trim().toLowerCase()));
  }), [filter, search]);
  const visible = filtered.slice(0, limit);
  const cartItems = cart.flatMap(line => {
    const product = productsData.find(p => p.id === line.id);
    return product ? [{ product, quantity: line.quantity }] : [];
  });
  const count = cart.reduce((n, line) => n + line.quantity, 0);
  const total = cartItems.reduce((n, x) => n + Number(x.product.price) * x.quantity, 0);
  const selectCategory = (cat: string) => {
    setFilter(cat); setLimit(12); setMenuOpen(false);
    document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
  };
  const add = (product: Product) => {
    if (!hasPrice(product)) return;
    setCart(old => {
      const found = old.some(x => x.id === product.id);
      return found ? old.map(x => x.id === product.id ? { ...x, quantity: x.quantity + 1 } : x)
        : [...old, { id: product.id, quantity: 1 }];
    });
    setSelected(null); setCartOpen(true); setNotice(`${product.name} masuk keranjang`);
  };
  const changeQty = (id: number, delta: number) => setCart(old => old
    .map(x => x.id === id ? { ...x, quantity: x.quantity + delta } : x).filter(x => x.quantity > 0));
  const checkout = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!cartItems.length) return;
    const data = new FormData(e.currentTarget);
    const lines = cartItems.map((x, i) =>
      `${i + 1}. ${x.product.name} — ${x.quantity} ${unit(x.product)} × ${price(x.product)} = ${formatMoney(Number(x.product.price) * x.quantity)}`);
    const message = [
      '*PESANAN BARU - SUMBER BERKAH BATU ALAM*', '',
      `*Nama:* ${String(data.get('name') || '').trim()}`,
      `*Alamat:* ${String(data.get('address') || '').trim()}`, '',
      '*Daftar Pesanan:*', ...lines, '',
      `*Total Estimasi:* ${formatMoney(total)}`, '',
      '_Ongkir dan ketersediaan produk dikonfirmasi oleh admin._'
    ].join('\n');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    setNotice('WhatsApp dibuka. Keranjang tetap tersimpan.');
  };

  return <div className="site">
    <header className="site-header"><div className="shell header-inner">
      <a href="#beranda" className="brand" aria-label="Sumber Berkah Batu Alam, beranda"><img src={asset('/logo/Logo Sumber Berkah Batu Alam.webp')} alt="" /><span>SUMBER BERKAH<small>BATU ALAM</small></span></a>
      <nav className="desktop-nav" aria-label="Navigasi utama">{['Katalog', 'Tentang', 'Galeri', 'Artikel', 'Lokasi'].map(label => <a key={label} href={`#${label.toLowerCase()}`}>{label}</a>)}</nav>
      <div className="header-actions"><button className="cart-trigger" onClick={() => setCartOpen(true)} aria-label={`Keranjang ${count} item`}><ShoppingBag size={18} /><span>Keranjang</span><b>{count}</b></button><button className="menu-trigger" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'} aria-expanded={menuOpen}>{menuOpen ? <X /> : <Menu />}</button></div>
    </div><AnimatePresence>{menuOpen && <motion.nav className="mobile-menu" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} aria-label="Navigasi HP">{['Katalog', 'Tentang', 'Galeri', 'Artikel', 'Lokasi'].map(label => <a key={label} href={`#${label.toLowerCase()}`} onClick={() => setMenuOpen(false)}>{label}<ArrowUpRight size={16} /></a>)}</motion.nav>}</AnimatePresence></header>

    <main>
      <section className="hero shell" id="beranda"><motion.div className="hero-copy" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .55 }}><span className="eyebrow">INSPIRASI BATU ALAM</span><h1>Tekstur yang membuat ruang terasa berbeda.</h1><p>Mulai dari contoh material sampai hasil pemasangan. Temukan batu alam yang sesuai dengan kebutuhan Anda.</p><a className="button button-clay" href="#katalog">Jelajahi pilihan <ArrowUpRight size={18} /></a><div className="hero-categories">{['Batu Dinding', 'Batu Lantai', 'Koral & Taman'].map(cat => <button key={cat} onClick={() => selectCategory(cat)}>{cat}</button>)}</div></motion.div><motion.div className="hero-visual" initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .7 }}><img className="hero-arch" src={galleryImage(gallery[0][0])} alt="Penerapan batu alam berpola pada lantai" /><img className="hero-inset" src={galleryImage(gallery[2][0])} alt="Batu alam pada taman dan dinding" /></motion.div></section>

      <section className="catalog-section" id="katalog"><div className="shell"><div className="section-heading"><div><span className="eyebrow">JELAJAHI PRODUK</span><h2>Pilih material untuk Anda</h2></div><p>Lihat foto, ukuran, harga, lalu simpan pilihan di keranjang.</p></div><div className="catalog-tools"><div className="filter-scroll" role="group" aria-label="Kategori produk">{categories.map(cat => <button key={cat} className={filter === cat ? 'active' : ''} aria-pressed={filter === cat} onClick={() => { setFilter(cat); setLimit(12); }}>{cat}</button>)}</div><label className="search-field"><Search size={18} /><input type="search" placeholder="Cari nama batu..." value={search} onChange={e => { setSearch(e.target.value); setLimit(12); }} aria-label="Cari produk" /></label></div><div className="catalog-count" aria-live="polite">{filtered.length} produk ditemukan{filter !== 'Semua' ? ` di ${filter}` : ''}</div>
        {visible.length ? <div className="product-grid">{visible.map(p => <article className="product-card" key={p.id}><button className="product-photo" onClick={() => setSelected(p)} aria-label={`Lihat detail ${p.name}`}><ProductImage product={p} />{p.bestSeller && <span className="seller-tag">Pilihan populer</span>}</button><div className="product-copy"><span className="product-category">{p.category}</span><button className="product-title" onClick={() => setSelected(p)}>{p.name}</button><div className="product-price"><Price product={p} /></div><div className="product-actions"><button className="text-link" onClick={() => setSelected(p)}>Lihat detail <ArrowUpRight size={15} /></button>{hasPrice(p) ? <button className="small-add" onClick={() => add(p)} aria-label={`Tambah ${p.name} ke keranjang`}><Plus size={18} /></button> : <a className="text-link" href={`https://wa.me/${phone}?text=${encodeURIComponent('Halo, saya ingin bertanya tentang ' + p.name)}`} target="_blank" rel="noopener noreferrer">Tanya harga</a>}</div></div></article>)}</div> : <div className="empty-results"><h3>Belum ada produk yang cocok.</h3><p>Coba nama batu lain atau lihat semua kategori.</p><button className="button button-dark" onClick={() => { setSearch(''); setFilter('Semua'); }}>Lihat semua produk</button></div>}
        {limit < filtered.length && <div className="more-wrap"><button className="button button-outline" onClick={() => setLimit(limit + 12)}>Tampilkan lebih banyak <ArrowRight size={16} /></button></div>}</div></section>

      <section className="about-section shell" id="tentang"><div className="about-photo"><img src={galleryImage(gallery[1][0])} alt="Contoh pemasangan batu alam pada dinding" loading="lazy" /></div><div className="about-copy"><span className="eyebrow">TENTANG SUMBER BERKAH</span><h2>Batu alam untuk dinding, lantai, dan taman.</h2><p>Di Sumber Berkah Batu Alam, Anda dapat menelusuri pilihan material, membandingkan harga, dan melihat contoh penerapannya sebelum bertanya atau memesan lewat WhatsApp.</p><p>Temukan ukuran dan informasi tiap produk langsung di katalog. Jika masih ragu memilih, kirimkan kebutuhan Anda kepada kami.</p><a className="text-link" href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer">Hubungi Sumber Berkah <ArrowUpRight size={18} /></a></div></section>

      <section className="gallery-section" id="galeri"><div className="shell"><div className="section-heading"><div><span className="eyebrow">FOTO PEMASANGAN</span><h2>Batu alam dalam ruang nyata</h2></div><p>Sentuh foto untuk melihat lebih dekat.</p></div><div className="gallery-grid">{gallery.map(([file, title], index) => <button className={`gallery-tile gallery-${index + 1}`} key={file} onClick={() => setLightbox(index)} aria-label={`Buka foto ${title}`}><img src={galleryImage(file)} alt={title} loading="lazy" /><span>{title} <ArrowUpRight size={17} /></span></button>)}</div></div></section>

      <section className="articles-section shell" id="artikel"><div className="section-heading"><div><span className="eyebrow">BACA & PELAJARI</span><h2>Panduan batu alam</h2></div><p>Artikel yang tersedia untuk membantu memilih dan merawat material.</p></div><div className="article-grid">{articles.map(a => <a className="article-card" key={a.slug} href={asset(`/artikel/${a.slug}.html`)}><img src={asset(a.image)} alt="" loading="lazy" /><div><span className="eyebrow">{a.kind}</span><h3>{a.title}</h3><span className="text-link">Baca artikel <ArrowUpRight size={16} /></span></div></a>)}</div></section>

      <section className="locations-section" id="lokasi"><div className="shell"><div className="section-heading"><div><span className="eyebrow">KUNJUNGI KAMI</span><h2>Lokasi Sumber Berkah</h2></div><p>Temukan alamat dan buka rute di peta.</p></div><div className="location-grid">{locations.map(loc => <a className="location-card" key={loc.city} href={loc.map} target="_blank" rel="noopener noreferrer"><MapPin size={22} strokeWidth={1.6} /><h3>{loc.city}</h3><p>{loc.address}</p><span className="text-link">Buka peta <ArrowUpRight size={16} /></span></a>)}</div></div></section>
    </main>

    <footer className="site-footer"><div className="shell footer-grid"><div><a className="brand footer-brand" href="#beranda"><img src={asset('/logo/Logo Sumber Berkah Batu Alam.webp')} alt="" /><span>SUMBER BERKAH<small>BATU ALAM</small></span></a><p>Pilihan batu alam untuk dinding, lantai, taman, dan kebutuhan dekorasi bangunan.</p></div><div><h3>Jelajahi</h3><a href="#katalog">Katalog</a><a href="#galeri">Galeri</a><a href="#artikel">Artikel</a><a href="#lokasi">Lokasi</a></div><div><h3>Hubungi</h3><a href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer">WhatsApp +62 853-6455-1484</a><a href="#lokasi">Lihat alamat toko</a></div></div><div className="shell footer-bottom"><span>© {new Date().getFullYear()} Sumber Berkah Batu Alam</span><a className="admin-link" href={asset('/admin/')}>Masuk admin</a></div></footer>
    {!footerVisible && <a className="wa-float" href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer" aria-label="Hubungi melalui WhatsApp"><img src={asset('/logo/whatsapp-icon-free-png.webp')} alt="" /></a>}

    <AnimatePresence>{cartOpen && <div className="overlay-root"><motion.button className="overlay-scrim" aria-label="Tutup keranjang" onClick={() => setCartOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} /><motion.aside className="cart-panel" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 280 }} aria-label="Keranjang belanja"><div className="panel-heading"><div><span className="eyebrow">PILIHAN ANDA</span><h2>Keranjang <small>({count})</small></h2></div><button className="icon-button" onClick={() => setCartOpen(false)} aria-label="Tutup keranjang"><X /></button></div><div className="cart-list">{cartItems.length ? cartItems.map(({ product, quantity }) => <div className="cart-row" key={product.id}><ProductImage product={product} /><div><h3>{product.name}</h3><p><Price product={product} /></p><div className="quantity"><button onClick={() => changeQty(product.id, -1)} aria-label={`Kurangi ${product.name}`}><Minus size={15} /></button><span>{quantity}</span><button onClick={() => changeQty(product.id, 1)} aria-label={`Tambah ${product.name}`}><Plus size={15} /></button></div></div><button className="remove" onClick={() => setCart(old => old.filter(x => x.id !== product.id))} aria-label={`Hapus ${product.name}`}><Trash2 size={17} /></button></div>) : <div className="cart-empty"><ShoppingBag size={32} /><h3>Keranjang masih kosong</h3><p>Pilih batu alam dari katalog untuk mulai memesan.</p><button className="button button-dark" onClick={() => setCartOpen(false)}>Lihat katalog</button></div>}</div>{cartItems.length > 0 && <form className="checkout-box" onSubmit={checkout}><div className="cart-total"><span>Total estimasi</span><strong>{formatMoney(total)}</strong></div><p>Ongkir dan ketersediaan dikonfirmasi lewat WhatsApp. Keranjang tetap tersimpan setelah pesan dibuka.</p><label>Nama<input name="name" required autoComplete="name" placeholder="Nama Anda" /></label><label>Alamat pengiriman<textarea name="address" required rows={2} placeholder="Alamat lengkap" /></label><button className="button button-dark checkout-button" type="submit">Lanjut ke WhatsApp <ArrowUpRight size={18} /></button></form>}</motion.aside></div>}</AnimatePresence>

    <AnimatePresence>{selected && <div className="overlay-root detail-root"><motion.button className="overlay-scrim" onClick={() => setSelected(null)} aria-label="Tutup detail" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} /><motion.div className="detail-dialog" role="dialog" aria-modal="true" aria-label={`Detail ${selected.name}`} initial={{ opacity: 0, y: 22, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 22 }}><button className="icon-button detail-close" onClick={() => setSelected(null)} aria-label="Tutup detail"><X /></button><div className="detail-image"><ProductImage product={selected} /></div><div className="detail-copy"><span className="eyebrow">{selected.category}</span><h2>{selected.name}</h2><div className="detail-price"><Price product={selected} /></div><dl><div><dt>Ukuran</dt><dd>{selected.size || 'Tanyakan admin'}</dd></div></dl><p>{selected.description}</p>{hasPrice(selected) ? <button className="button button-dark" onClick={() => add(selected)}>Tambah ke keranjang <ShoppingBag size={18} /></button> : <a className="button button-dark" href={`https://wa.me/${phone}?text=${encodeURIComponent('Halo, saya ingin bertanya tentang ' + selected.name)}`} target="_blank" rel="noopener noreferrer">Tanya harga <ArrowUpRight size={18} /></a>}</div></motion.div></div>}</AnimatePresence>

    <AnimatePresence>{lightbox !== null && <div className="lightbox" role="dialog" aria-modal="true" aria-label={gallery[lightbox][1]}><button className="lightbox-close" onClick={() => setLightbox(null)} aria-label="Tutup foto"><X /></button><button className="lightbox-arrow" onClick={() => setLightbox((lightbox - 1 + gallery.length) % gallery.length)} aria-label="Foto sebelumnya">‹</button><motion.img key={gallery[lightbox][0]} initial={{ opacity: 0, scale: .97 }} animate={{ opacity: 1, scale: 1 }} src={galleryImage(gallery[lightbox][0])} alt={gallery[lightbox][1]} /><button className="lightbox-arrow" onClick={() => setLightbox((lightbox + 1) % gallery.length)} aria-label="Foto berikutnya">›</button><p>{gallery[lightbox][1]}</p></div>}</AnimatePresence>
    <AnimatePresence>{notice && <motion.div className="toast" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>{notice}</motion.div>}</AnimatePresence>
  </div>;
}
