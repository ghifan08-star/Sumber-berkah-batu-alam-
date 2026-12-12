import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { productsData, type Product } from "./data/products";

type CartItem = Product & { quantity: number };
const categories = [
  "Best Seller",
  "Wallcladding",
  "Batu Dinding",
  "Batu Lantai",
  "Koral & Taman",
  "Marmer Dll",
];
const phone = "6285364551484";
const galleryRoot = "/logo/produk/gallery/sumber-berkah-batu-alam-";
const fallbackImage = "/logo/produk/gallery/sumber-berkah-batu-alam.jpg";
const galleries = [
  { image: `${galleryRoot}gallery1.jpg`, title: "Batu alam pada fasad rumah" },
  { image: `${galleryRoot}gallery2.jpg`, title: "Detail batu pada hunian" },
  { image: `${galleryRoot}gallery5.jpg`, title: "Motif batu pada lantai luar" },
  { image: `${galleryRoot}gallery7.jpg`, title: "Batu alam pada area taman" },
  { image: `${galleryRoot}home.jpg`, title: "Tekstur batu pada dinding" },
  {
    image: `${galleryRoot}gallery9.jpg`,
    title: "Batu alam pada rumah dan jalan setapak",
  },
];
const articles = [
  {
    title: "Cara Merawat Batu Alam Agar Tetap Berkilau",
    image: "/logo/produk/Wallcladding/Walcloding press orange td 19 x 40.jpeg",
    slug: "cara-merawat-batu-alam",
  },
  {
    title: "5 Jenis Batu Alam Terpopuler untuk Dinding Luar",
    image: "/logo/produk/Wallcladding/Walcloding lock dp 20 x 40.jpg",
    slug: "jenis-batu-alam-populer",
  },
  {
    title: "Mengenal Perbedaan Tekstur Batu Andesit dan Palimanan",
    image: `${galleryRoot}home.jpg`,
    slug: "perbedaan-tekstur-andesit-palimanan",
  },
];
const locations = [
  {
    city: "Biaro",
    address:
      "Jl. Raya Bukittinggi - Payakumbuh No.Km, RW.7, Biaro Gadang, Kec. Ampek Angkek, Kabupaten Agam, Sumatera Barat 26192",
    url: "https://maps.app.goo.gl/5xjUKzvLWMgLreXB6?g_st=aw",
  },
  {
    city: "Tanjung Pati",
    address:
      "Jl. Tj. Pati, Koto Tuo, Kec. Harau, Kabupaten Lima Puluh Kota, Sumatera Barat 26271",
    url: "https://maps.app.goo.gl/msWYJTS3KNdA9WW56?g_st=aw",
  },
  {
    city: "Padang Tinggi",
    address:
      "Jl. Imam Bonjol, Padang Tinggi, Kec. Payakumbuh Bar., Kota Payakumbuh, Sumatera Barat 26223",
    url: "https://maps.app.goo.gl/YpGV4gtERqptMwoWA?g_st=aw",
  },
  {
    city: "Bukittinggi",
    address:
      "Jl. Raya Bukittinggi - Payakumbuh No.KM, RW.6, Biaro Gadang, Kec. Ampek Angkek, Kabupaten Agam, Sumatera Barat 26191",
    url: "https://maps.app.goo.gl/gqTHnHxjEN7pvuMy7?g_st=aw",
  },
];
const isPriced = (product: Product) => typeof product.price === "number";
const money = (amount: number) => `Rp ${amount.toLocaleString("id-ID")}`;
const productPrice = (product: Product) =>
  isPriced(product) ? money(product.price as number) : product.price;
function ProductImage({ product }: { product: Product }) {
  return (
    <img
      src={product.image}
      alt={product.name}
      loading="lazy"
      onError={(event) => {
        event.currentTarget.onerror = null;
        event.currentTarget.src = fallbackImage;
      }}
    />
  );
}

export default function App() {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("sbba_cart") || "[]");
      if (!Array.isArray(saved)) return [];
      return saved
        .filter(
          (item): item is CartItem =>
            item &&
            typeof item.id === "number" &&
            Number.isFinite(item.quantity) &&
            item.quantity > 0,
        )
        .map((item) => ({
          ...productsData.find((product) => product.id === item.id)!,
          quantity: item.quantity,
        }))
        .filter((item) => item.id !== undefined);
    } catch {
      return [];
    }
  });
  const [category, setCategory] = useState("Best Seller");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(12);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [detail, setDetail] = useState<Product | null>(null);
  const [photo, setPhoto] = useState<(typeof galleries)[number] | null>(null);
  useEffect(() => {
    localStorage.setItem("sbba_cart", JSON.stringify(cart));
  }, [cart]);
  useEffect(() => {
    document.body.style.overflow = cartOpen || detail || photo ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [cartOpen, detail, photo]);
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCartOpen(false);
        setDetail(null);
        setPhoto(null);
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  const filtered = useMemo(
    () =>
      productsData.filter(
        (product) =>
          (category === "Best Seller"
            ? product.bestSeller
            : product.category === category) &&
          product.name
            .toLocaleLowerCase("id-ID")
            .includes(query.trim().toLocaleLowerCase("id-ID")),
      ),
    [category, query],
  );
  const count = cart.reduce((total, item) => total + item.quantity, 0);
  const total = cart.reduce(
    (sum, item) =>
      sum + (isPriced(item) ? (item.price as number) * item.quantity : 0),
    0,
  );
  const hasQuotedPrice = cart.some((item) => !isPriced(item));
  const estimatedTotal =
    total > 0
      ? `${money(total)}${hasQuotedPrice ? " + harga konfirmasi" : ""}`
      : hasQuotedPrice
        ? "Menunggu konfirmasi harga"
        : money(0);
  const addToCart = (product: Product) => {
    setCart((previous) => {
      const existing = previous.find((item) => item.id === product.id);
      return existing
        ? previous.map((item) =>
            item.id === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          )
        : [...previous, { ...product, quantity: 1 }];
    });
    setDetail(null);
    setCartOpen(true);
  };
  const changeQuantity = (id: number, delta: number) =>
    setCart((previous) =>
      previous
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  const selectCategory = (name: string) => {
    setCategory(name);
    setLimit(12);
    setQuery("");
    setMenuOpen(false);
  };
  const checkout = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (cart.length === 0) return;
    const form = new FormData(event.currentTarget);
    const lines = cart.map(
      (item, index) =>
        `${index + 1}. ${item.name} (${item.quantity} m²) - ${isPriced(item) ? money((item.price as number) * item.quantity) : item.price}`,
    );
    const message = `*PESANAN BARU - SUMBER BERKAH BATU ALAM*\n\n*Nama:* ${form.get("name")}\n*Alamat:* ${form.get("address")}\n\n*Daftar Pesanan:*\n${lines.join("\n")}\n\n*Total Estimasi:* ${estimatedTotal}\n\n_Catatan: Admin akan menghitungkan ongkir berdasarkan berat total._`;
    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };
  return (
    <>
      <header className="site-header">
        <div className="header-inner wrap">
          <a
            className="brand"
            href="#beranda"
            aria-label="Sumber Berkah Batu Alam, kembali ke beranda"
            onClick={() => setMenuOpen(false)}
          >
            <img src="/logo/Logo Sumber Berkah Batu Alam.webp" alt="" />
            <span>
              SUMBER BERKAH<small>BATU ALAM</small>
            </span>
          </a>
          <nav
            className={menuOpen ? "main-nav open" : "main-nav"}
            aria-label="Navigasi utama"
          >
            {[
              "Beranda",
              "Katalog",
              "Galeri",
              "Tentang",
              "Artikel",
              "Lokasi",
            ].map((name) => (
              <a
                key={name}
                href={`#${name.toLowerCase()}`}
                onClick={() => setMenuOpen(false)}
              >
                {name}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <button
              className="cart-trigger"
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Buka keranjang, ${count} item`}
            >
              <ShoppingBag size={21} />
              <span>Keranjang</span>
              {count > 0 && <b>{count}</b>}
            </button>
            <button
              className="menu-trigger"
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main>
        <section id="beranda" className="hero">
          <div className="hero-copy">
            <div className="hero-copy-inner">
              <p className="eyebrow">SUMBER BERKAH BATU ALAM</p>
              <h1>
                Batu alam untuk ruang yang terasa lebih dekat dengan alam.
              </h1>
              <p className="hero-intro">
                Jelajahi pilihan batu dinding, lantai, taman, dan dekorasi.
                Temukan tekstur yang sesuai, lihat harganya, lalu pesan langsung
                melalui WhatsApp.
              </p>
              <div className="hero-actions">
                <a className="button button-dark" href="#katalog">
                  Lihat katalog <ArrowRight size={17} />
                </a>
                <a
                  className="text-link"
                  href={`https://wa.me/${phone}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Tanya kebutuhan Anda <ArrowRight size={16} />
                </a>
              </div>
            </div>
          </div>
          <div className="hero-media">
            <img
              src={`${galleryRoot}gallery1.jpg`}
              alt="Penerapan batu alam pada fasad rumah"
            />
            <span>INSPIRASI PEMASANGAN</span>
          </div>
        </section>
        <section
          className="category-intro wrap"
          aria-label="Jelajahi pilihan batu alam"
        >
          <p>PILIH MATERIAL</p>
          <div>
            <a href="#katalog" onClick={() => selectCategory("Batu Dinding")}>
              Batu dinding <ArrowRight size={18} />
            </a>
            <a href="#katalog" onClick={() => selectCategory("Batu Lantai")}>
              Batu lantai <ArrowRight size={18} />
            </a>
            <a href="#katalog" onClick={() => selectCategory("Koral & Taman")}>
              Koral & taman <ArrowRight size={18} />
            </a>
          </div>
        </section>
        <section id="katalog" className="section catalog-section">
          <div className="wrap">
            <div className="section-heading catalog-heading">
              <div>
                <p className="eyebrow">KOLEKSI PRODUK</p>
                <h2>Temukan batu yang tepat.</h2>
              </div>
              <p>
                Foto, ukuran, dan harga dalam satu tempat. Pilih kategori atau
                cari nama produk yang Anda butuhkan.
              </p>
            </div>
            <div className="catalog-controls">
              <div
                className="category-tabs"
                role="group"
                aria-label="Kategori produk"
              >
                {categories.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className={category === name ? "active" : ""}
                    aria-pressed={category === name}
                    onClick={() => selectCategory(name)}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <label className="search-box">
                <Search size={20} />
                <span className="sr-only">Cari produk</span>
                <input
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setLimit(12);
                  }}
                  type="search"
                  placeholder="Cari nama produk"
                />
              </label>
            </div>
            <div className="result-line">
              <span>
                {filtered.length} produk di {category}
              </span>
              {query && <span>Hasil untuk “{query}”</span>}
            </div>
            {filtered.length === 0 ? (
              <div className="empty-results">
                <h3>Produk belum ditemukan</h3>
                <p>Coba kata lain atau pilih kategori berbeda.</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setCategory("Best Seller");
                  }}
                >
                  Lihat Best Seller
                </button>
              </div>
            ) : (
              <div className="product-grid">
                {filtered.slice(0, limit).map((product) => (
                  <article className="product-card" key={product.id}>
                    <button
                      className="product-image"
                      type="button"
                      onClick={() => setDetail(product)}
                      aria-label={`Lihat detail ${product.name}`}
                    >
                      <ProductImage product={product} />
                    </button>
                    <div className="product-body">
                      <span className="product-category">
                        {product.category}
                      </span>
                      <button
                        className="product-name"
                        type="button"
                        onClick={() => setDetail(product)}
                      >
                        {product.name}
                      </button>
                      <div className="product-bottom">
                        <span className="price">
                          {productPrice(product)}
                          {isPriced(product) && <small> /m²</small>}
                        </span>
                        <button
                          type="button"
                          aria-label={`Tambah ${product.name} ke keranjang`}
                          onClick={() => addToCart(product)}
                        >
                          <Plus size={19} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
            {limit < filtered.length && (
              <button
                className="more-button"
                type="button"
                onClick={() => setLimit(limit + 12)}
              >
                Lihat lebih banyak produk <ArrowRight size={17} />
              </button>
            )}
          </div>
        </section>
        <section id="tentang" className="section about-section">
          <div className="wrap about-grid">
            <div className="about-images">
              <img
                src={`${galleryRoot}home.jpg`}
                alt="Detail pemasangan batu alam pada dinding"
              />
              <img
                src={`${galleryRoot}gallery7.jpg`}
                alt="Penerapan batu alam di area taman"
              />
            </div>
            <div className="about-copy">
              <p className="eyebrow">TENTANG KAMI</p>
              <h2>Material alami untuk berbagai sudut hunian.</h2>
              <p>
                Sumber Berkah Batu Alam menyediakan pilihan batu untuk dinding,
                lantai, taman, dan dekorasi bangunan. Di katalog, Anda dapat
                membandingkan jenis, ukuran, dan harga sebelum menghubungi kami.
              </p>
              <p>
                Kami memiliki lokasi di Biaro, Tanjung Pati, Padang Tinggi, dan
                Bukittinggi. Kunjungi lokasi atau kirim daftar kebutuhan Anda
                melalui WhatsApp.
              </p>
              <a className="text-link" href="#lokasi">
                Lihat lokasi kami <ArrowRight size={17} />
              </a>
            </div>
          </div>
        </section>
        <section id="galeri" className="section gallery-section">
          <div className="wrap">
            <div className="section-heading">
              <div>
                <p className="eyebrow">GALERI</p>
                <h2>Material dalam ruang nyata.</h2>
              </div>
              <p>Contoh penerapan batu alam dari foto Sumber Berkah.</p>
            </div>
            <div className="gallery-grid">
              {galleries.map((item, index) => (
                <button
                  key={item.image}
                  type="button"
                  className={
                    index === 0 || index === 3
                      ? "gallery-item wide"
                      : "gallery-item"
                  }
                  onClick={() => setPhoto(item)}
                  aria-label={`Perbesar ${item.title}`}
                >
                  <img src={item.image} alt={item.title} loading="lazy" />
                  <span>{item.title}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
        <section id="artikel" className="section articles-section">
          <div className="wrap">
            <div className="section-heading">
              <div>
                <p className="eyebrow">BACA & PELAJARI</p>
                <h2>Seputar batu alam.</h2>
              </div>
            </div>
            <div className="article-grid">
              {articles.map((article) => (
                <a
                  className="article-card"
                  href={`/artikel/${article.slug}.html`}
                  key={article.slug}
                >
                  <img src={article.image} alt="" loading="lazy" />
                  <div>
                    <h3>{article.title}</h3>
                    <span>
                      Baca artikel <ArrowRight size={16} />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
        <section id="lokasi" className="section locations-section">
          <div className="wrap">
            <div className="section-heading">
              <div>
                <p className="eyebrow">KUNJUNGI KAMI</p>
                <h2>Temukan lokasi terdekat.</h2>
              </div>
            </div>
            <div className="location-grid">
              {locations.map((location) => (
                <a
                  href={location.url}
                  target="_blank"
                  rel="noreferrer"
                  key={location.city}
                >
                  <h3>{location.city}</h3>
                  <p>{location.address}</p>
                  <span>
                    Buka peta <ArrowRight size={16} />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="footer">
        <div className="wrap footer-grid">
          <div>
            <a className="footer-brand" href="#beranda">
              <img src="/logo/Logo Sumber Berkah Batu Alam.webp" alt="" />
              Sumber Berkah Batu Alam
            </a>
            <p>
              Batu alam untuk dinding, lantai, taman, dan dekorasi bangunan.
            </p>
          </div>
          <div>
            <h3>Jelajahi</h3>
            <a href="#katalog">Katalog produk</a>
            <a href="#galeri">Galeri</a>
            <a href="#artikel">Artikel</a>
            <a href="#lokasi">Lokasi</a>
          </div>
          <div>
            <h3>Hubungi</h3>
            <a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">
              +62 853-6455-1484
            </a>
            <a href="mailto:info@sumberberkah.com">info@sumberberkah.com</a>
            <p>Sumatera Barat, Indonesia</p>
          </div>
        </div>
        <div className="wrap footer-base">© 2026 Sumber Berkah Batu Alam</div>
      </footer>
      {detail && (
        <div className="modal-backdrop" onMouseDown={() => setDetail(null)}>
          <section
            className="detail-panel"
            role="dialog"
            aria-modal="true"
            aria-label={`Detail ${detail.name}`}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="close-button"
              aria-label="Tutup detail"
              onClick={() => setDetail(null)}
            >
              <X />
            </button>
            <div className="detail-image">
              <ProductImage product={detail} />
            </div>
            <div className="detail-copy">
              <p className="eyebrow">{detail.category}</p>
              <h2>{detail.name}</h2>
              <div className="detail-price">
                {productPrice(detail)}
                {isPriced(detail) && <small> /m²</small>}
              </div>
              <dl>
                <dt>Ukuran</dt>
                <dd>{detail.size}</dd>
              </dl>
              <p>{detail.description}</p>
              <button
                className="button button-dark"
                onClick={() => addToCart(detail)}
              >
                Tambah ke keranjang <Plus size={18} />
              </button>
              <a
                className="text-link"
                href={`https://wa.me/${phone}?text=${encodeURIComponent(`Halo Admin, saya ingin bertanya tentang produk: ${detail.name}`)}`}
                target="_blank"
                rel="noreferrer"
              >
                Tanya produk lewat WhatsApp <ArrowRight size={16} />
              </a>
            </div>
          </section>
        </div>
      )}
      {cartOpen && (
        <div
          className="modal-backdrop cart-backdrop"
          onMouseDown={() => setCartOpen(false)}
        >
          <aside
            className="cart-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Keranjang belanja"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="cart-head">
              <div>
                <p className="eyebrow">PESANAN ANDA</p>
                <h2>
                  Keranjang <span>({count})</span>
                </h2>
              </div>
              <button
                aria-label="Tutup keranjang"
                onClick={() => setCartOpen(false)}
              >
                <X />
              </button>
            </div>
            <div className="cart-items">
              {cart.length === 0 ? (
                <div className="cart-empty">
                  <h3>Keranjang masih kosong.</h3>
                  <p>Pilih batu alam dari katalog untuk memulai pesanan.</p>
                  <button onClick={() => setCartOpen(false)}>
                    Lanjut melihat katalog
                  </button>
                </div>
              ) : (
                cart.map((item) => (
                  <div className="cart-item" key={item.id}>
                    <ProductImage product={item} />
                    <div>
                      <h3>{item.name}</h3>
                      <p>
                        {productPrice(item)}
                        {isPriced(item) && " /m²"}
                      </p>
                      <div className="quantity">
                        <button
                          aria-label={`Kurangi ${item.name}`}
                          onClick={() => changeQuantity(item.id, -1)}
                        >
                          <Minus size={16} />
                        </button>
                        <span>{item.quantity} m²</span>
                        <button
                          aria-label={`Tambah ${item.name}`}
                          onClick={() => changeQuantity(item.id, 1)}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    </div>
                    <button
                      className="remove-item"
                      aria-label={`Hapus ${item.name}`}
                      onClick={() =>
                        setCart((previous) =>
                          previous.filter((product) => product.id !== item.id),
                        )
                      }
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="checkout">
              <div className="cart-total">
                <span>Total estimasi</span>
                <strong>{estimatedTotal}</strong>
              </div>
              {hasQuotedPrice && (
                <p className="quote-note">
                  Harga produk bertanda “Hubungi Admin” akan dikonfirmasi
                  melalui WhatsApp.
                </p>
              )}
              <form onSubmit={checkout}>
                <label>
                  Nama lengkap
                  <input
                    name="name"
                    required
                    autoComplete="name"
                    placeholder="Nama Anda"
                  />
                </label>
                <label>
                  Alamat pengiriman
                  <textarea
                    name="address"
                    required
                    rows={2}
                    autoComplete="street-address"
                    placeholder="Alamat tujuan"
                  />
                </label>
                <p>Ongkir akan dihitung oleh admin berdasarkan berat total.</p>
                <button
                  className="button button-dark"
                  disabled={cart.length === 0}
                >
                  Lanjut ke WhatsApp <ArrowRight size={17} />
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
      {photo && (
        <div
          className="photo-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={photo.title}
          onClick={() => setPhoto(null)}
        >
          <button aria-label="Tutup foto">
            <X />
          </button>
          <img src={photo.image} alt={photo.title} />
          <p>{photo.title}</p>
        </div>
      )}
    </>
  );
}
