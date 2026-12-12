import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, BarChart3, CreditCard, LogOut, Plus, Search, ShoppingBag, Trash2 } from 'lucide-react';
import { productsData, type Product } from './data/products';

const base = import.meta.env.BASE_URL;
const rupiah = (value: number) => 'Rp ' + value.toLocaleString('id-ID');
const productUnit = (product: Product) => product.category === 'Koral & Taman' ? 'kg' : 'm²';
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const firstDay = today.slice(0, 8) + '01';
type Session = { email: string; csrf: string };
type Sale = { id: number; receipt_no: string; customer_name: string | null; payment_method: string; status: 'paid' | 'void'; paid_at: string; total_amount: number; void_reason: string | null };
type Analytics = {
  summary: { transactions: number; revenue: number; average_sale: number };
  daily: { day: string; transactions: number; revenue: number }[];
  methods: { payment_method: string; transactions: number; revenue: number }[];
  top_products: { product_name: string; unit: string; quantity: number; revenue: number }[];
};
type PosLine = { product: Product; quantity: number; unitPrice: number };

async function api<T>(action: string, method = 'GET', body?: unknown, csrf?: string): Promise<T> {
  const response = await fetch(`${base}api/index.php?action=${action}`, {
    method, credentials: 'same-origin',
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(csrf ? { 'X-CSRF-Token': csrf } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json().catch(() => null);
  if (result === null) throw new Error('Backend admin belum tersedia pada preview GitHub Pages.');
  if (!response.ok) throw new Error(result?.error || (response.status === 404 ? 'Backend admin belum tersedia pada preview GitHub Pages.' : 'Permintaan gagal.'));
  return result as T;
}

export default function AdminApp() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [loginError, setLoginError] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<'dashboard' | 'kasir' | 'transaksi'>('dashboard');
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [from, setFrom] = useState(firstDay);
  const [to, setTo] = useState(today);
  const [search, setSearch] = useState('');
  const [pos, setPos] = useState<PosLine[]>([]);
  const [customer, setCustomer] = useState('');
  const [payment, setPayment] = useState<'cash' | 'transfer' | 'qris'>('cash');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api<Session>('me').then(setSession).catch((e: Error) => {
      if (!e.message.includes('Silakan masuk')) setLoginError(e.message);
    }).finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    if (!session) return;
    Promise.all([
      api<Analytics>(`analytics&from=${from}&to=${to}`),
      api<{ sales: Sale[] }>('sales'),
    ]).then(([a, s]) => { setAnalytics(a); setSales(s.sales); setError(''); }).catch((e: Error) => setError(e.message));
  }, [session, from, to, message]);

  const login = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setLoginError('');
    const data = new FormData(e.currentTarget);
    try {
      setSession(await api<Session>('login', 'POST', { email: data.get('email'), password: data.get('password') }));
    } catch (err) { setLoginError((err as Error).message); }
    finally { setBusy(false); }
  };
  const logout = async () => {
    if (session) await api('logout', 'POST', {}, session.csrf).catch(() => {});
    setSession(null); setAnalytics(null); setSales([]); setPos([]);
  };
  const selectedProducts = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return productsData.filter(p => !needle || `${p.name} ${p.category}`.toLowerCase().includes(needle)).slice(0, 25);
  }, [search]);
  const posTotal = pos.reduce((sum, line) => sum + Math.round(line.quantity * line.unitPrice), 0);
  const addProduct = (product: Product) => setPos(old => {
    if (old.some(line => line.product.id === product.id)) return old;
    return [...old, { product, quantity: 1, unitPrice: typeof product.price === 'number' ? product.price : 0 }];
  });
  const updateLine = (id: number, patch: Partial<PosLine>) =>
    setPos(old => old.map(line => line.product.id === id ? { ...line, ...patch } : line));
  const saveSale = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!session || !pos.length) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await api<{ sale: { receipt_no: string; total_amount: number } }>('sale', 'POST', {
        customer_name: customer, payment_method: payment, notes,
        items: pos.map(line => ({ product_id: line.product.id, quantity: line.quantity, unit_price: line.unitPrice })),
      }, session.csrf);
      setMessage(`Pembayaran tercatat: ${result.sale.receipt_no} · ${rupiah(Number(result.sale.total_amount))}`);
      setPos([]); setCustomer(''); setNotes(''); setTab('transaksi');
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  };
  const voidSale = async (sale: Sale) => {
    if (!session || sale.status !== 'paid') return;
    const reason = window.prompt(`Alasan membatalkan transaksi ${sale.receipt_no} (minimal 5 karakter):`);
    if (reason === null) return;
    try {
      await api('void', 'POST', { id: sale.id, reason }, session.csrf);
      setMessage(`Transaksi ${sale.receipt_no} dibatalkan.`);
    } catch (err) { setError((err as Error).message); }
  };

  if (loading) return <div className="admin-loading">Memeriksa sesi admin…</div>;
  if (!session) return <div className="admin-login-page"><a className="admin-back" href={base}><ArrowLeft size={16} /> Kembali ke website</a><div className="login-card"><div className="admin-badge">SUMBER BERKAH BATU ALAM</div><h1>Masuk admin</h1><p>Dashboard dan kasir hanya untuk petugas yang memiliki akun.</p>{loginError && <div className="admin-alert" role="alert">{loginError}</div>}<form onSubmit={login}><label>Email<input type="email" name="email" required autoComplete="username" placeholder="admin@contoh.com" /></label><label>Kata sandi<input type="password" name="password" required autoComplete="current-password" /></label><button className="admin-primary" disabled={busy}>Masuk</button></form><small>Preview GitHub Pages menampilkan desain pelanggan. Kasir memerlukan backend PHP dan MySQL di Hostinger sebelum dapat digunakan.</small></div></div>;

  const maxDay = Math.max(1, ...(analytics?.daily || []).map(item => Number(item.revenue)));
  return <div className="admin-app">
    <aside className="admin-sidebar"><a className="admin-logo" href={base}><img src={base + 'logo/Logo%20Sumber%20Berkah%20Batu%20Alam.webp'} alt="" /><span>SUMBER BERKAH<small>ADMIN & KASIR</small></span></a><nav>{[
      ['dashboard', BarChart3, 'Dashboard'], ['kasir', ShoppingBag, 'Kasir'], ['transaksi', CreditCard, 'Transaksi'],
    ].map(([id, Icon, label]) => <button key={id as string} className={tab === id ? 'current' : ''} onClick={() => setTab(id as typeof tab)}><Icon size={19} /> {label as string}</button>)}</nav><div className="admin-sidebar-bottom"><span>{session.email}</span><button onClick={logout}><LogOut size={17} /> Keluar</button></div></aside>
    <main className="admin-content"><header className="admin-top"><div><div className="admin-badge">SUMBER BERKAH BATU ALAM</div><h1>{tab === 'dashboard' ? 'Ringkasan penjualan' : tab === 'kasir' ? 'Kasir' : 'Daftar transaksi'}</h1></div><span className="admin-top-note">Pemasukan hanya dari transaksi dibayar</span></header>{message && <div className="admin-success" role="status">{message}</div>}{error && <div className="admin-alert" role="alert">{error}</div>}
      {tab === 'dashboard' && <><div className="admin-filters"><label>Dari <input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label><label>Sampai <input type="date" value={to} onChange={e => setTo(e.target.value)} /></label></div><div className="stat-grid"><div><span>Pemasukan dibayar</span><strong>{rupiah(Number(analytics?.summary.revenue || 0))}</strong></div><div><span>Transaksi dibayar</span><strong>{Number(analytics?.summary.transactions || 0)}</strong></div><div><span>Rata-rata transaksi</span><strong>{rupiah(Number(analytics?.summary.average_sale || 0))}</strong></div></div><div className="analytics-grid"><section className="admin-card"><h2>Penjualan harian</h2>{analytics?.daily.length ? <div className="day-bars">{analytics.daily.map(day => <div key={day.day} title={`${day.day}: ${rupiah(Number(day.revenue))}`}><span style={{ height: `${Math.max(5, Number(day.revenue) / maxDay * 100)}%` }} /><small>{day.day.slice(8)}</small></div>)}</div> : <p className="admin-empty">Belum ada transaksi dibayar pada rentang tanggal ini.</p>}</section><section className="admin-card"><h2>Metode pembayaran</h2>{analytics?.methods.length ? analytics.methods.map(method => <div className="report-row" key={method.payment_method}><span>{method.payment_method === 'cash' ? 'Tunai' : method.payment_method === 'qris' ? 'QRIS' : 'Transfer'}</span><strong>{rupiah(Number(method.revenue))}</strong></div>) : <p className="admin-empty">Belum ada data pembayaran.</p>}</section><section className="admin-card"><h2>Produk terlaris</h2>{analytics?.top_products.length ? analytics.top_products.map(item => <div className="report-row" key={item.product_name}><span>{item.product_name}<small>{Number(item.quantity)} {item.unit}</small></span><strong>{rupiah(Number(item.revenue))}</strong></div>) : <p className="admin-empty">Belum ada produk terjual.</p>}</section></div></>}
      {tab === 'kasir' && <div className="cashier-layout"><section className="admin-card product-picker"><h2>Pilih produk</h2><label className="admin-search"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama produk atau kategori" /></label><div className="picker-list">{selectedProducts.map(product => <button key={product.id} onClick={() => addProduct(product)}><span><strong>{product.name}</strong><small>{product.category} · {typeof product.price === 'number' ? `${rupiah(product.price)}/${productUnit(product)}` : product.price}</small></span><Plus size={17} /></button>)}</div></section><form className="admin-card receipt" onSubmit={saveSale}><h2>Transaksi baru</h2>{pos.length ? <div className="receipt-items">{pos.map(line => <div className="receipt-line" key={line.product.id}><div className="receipt-line-title"><strong>{line.product.name}</strong><button type="button" onClick={() => setPos(old => old.filter(item => item.product.id !== line.product.id))} aria-label={`Hapus ${line.product.name}`}><Trash2 size={16} /></button></div><div className="receipt-line-inputs"><label>Jumlah ({productUnit(line.product)})<input type="number" min=".01" max="10000" step=".01" value={line.quantity} onChange={e => updateLine(line.product.id, { quantity: Number(e.target.value) })} required /></label><label>Harga per {productUnit(line.product)}<input type="number" min="0" max="1000000000" step="1" value={line.unitPrice} onChange={e => updateLine(line.product.id, { unitPrice: Number(e.target.value) })} required /></label></div><span className="line-total">{rupiah(Math.round(line.quantity * line.unitPrice))}</span></div>)}</div> : <p className="admin-empty">Pilih produk di sebelah kiri untuk mulai mencatat penjualan.</p>}<div className="receipt-total"><span>Total diterima</span><strong>{rupiah(posTotal)}</strong></div><label>Nama pelanggan (opsional)<input value={customer} onChange={e => setCustomer(e.target.value)} maxLength={190} /></label><label>Metode pembayaran<select value={payment} onChange={e => setPayment(e.target.value as typeof payment)}><option value="cash">Tunai</option><option value="transfer">Transfer bank</option><option value="qris">QRIS</option></select></label><label>Catatan (opsional)<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} maxLength={2000} /></label><p className="receipt-hint">Tekan tombol ini setelah pembayaran benar-benar diterima. Transaksi akan masuk laporan pemasukan.</p><button className="admin-primary" disabled={busy || !pos.length || pos.some(line => line.quantity <= 0 || line.unitPrice < 0)}>Catat pembayaran</button></form></div>}
      {tab === 'transaksi' && <section className="admin-card"><h2>Transaksi terakhir</h2>{sales.length ? <div className="sales-table-wrap"><table><thead><tr><th>Struk</th><th>Waktu</th><th>Pelanggan</th><th>Metode</th><th>Status</th><th>Total</th><th></th></tr></thead><tbody>{sales.map(sale => <tr key={sale.id}><td>{sale.receipt_no}</td><td>{sale.paid_at}</td><td>{sale.customer_name || '—'}</td><td>{sale.payment_method === 'cash' ? 'Tunai' : sale.payment_method === 'qris' ? 'QRIS' : 'Transfer'}</td><td><span className={sale.status === 'paid' ? 'status-paid' : 'status-void'}>{sale.status === 'paid' ? 'Dibayar' : 'Dibatalkan'}</span></td><td>{rupiah(Number(sale.total_amount))}</td><td>{sale.status === 'paid' && <button className="void-button" onClick={() => voidSale(sale)}>Batalkan</button>}</td></tr>)}</tbody></table></div> : <p className="admin-empty">Belum ada transaksi. Catat pembayaran pertama lewat kasir.</p>}</section>}
    </main>
  </div>;
}
