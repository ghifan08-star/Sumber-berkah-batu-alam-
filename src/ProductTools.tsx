import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Product } from './data/products';
const price = (p: Product) => typeof p.price === 'number' ? `Rp ${p.price.toLocaleString('id-ID')} /${p.category === 'Koral & Taman' ? 'kg' : 'm²'}` : p.price;
export function ProductDialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className="shop-dialog" aria-label={title} onCancel={close} onClick={e => { if(e.target === e.currentTarget) close(); }}><div className="shop-dialog-content"><header><h2>{title}</h2><button autoFocus onClick={close} aria-label="Tutup">✕</button></header>{children}</div></dialog>;
}
export function ZoomPhoto({ product, close }: { product: Product; close: () => void }) {
  const [scale, setScale] = useState(1);
  const [failed, setFailed] = useState(false);
  return <ProductDialog title={product.name} close={close}><div className="zoom-controls"><button disabled={scale <= 1} onClick={() => setScale(s => Math.max(1,s-.5))} aria-label="Perkecil foto">−</button><span>{Math.round(scale*100)}%</span><button disabled={scale >= 3} onClick={() => setScale(s => Math.min(3,s+.5))} aria-label="Perbesar foto">+</button><button onClick={() => setScale(1)}>Reset</button></div><p className="zoom-hint">Perbesar lalu geser area foto untuk melihat tekstur.</p><div className="zoom-viewport">{failed ? <p>Foto belum tersedia.</p> : <img src={import.meta.env.BASE_URL + encodeURI(product.image.replace(/^\//,''))} alt={product.name} onError={() => setFailed(true)} style={{ width: `${scale * 100}%`, maxWidth: 'none' }} />}</div></ProductDialog>;
}
function ComparePhoto({ product }: { product: Product }) {
 const [failed, setFailed] = useState(false);
 return failed || product.image.includes('placehold.co') ? <span>Foto belum tersedia</span> : <img src={import.meta.env.BASE_URL + encodeURI(product.image.replace(/^\//,''))} alt={product.name} onError={() => setFailed(true)} style={{ width: '100%', height: 150, objectFit: 'contain' }} />;
}
export function CompareProducts({ products, close, remove, view }: { products: Product[]; close: () => void; remove: (id: number) => void; view: (p: Product) => void }) {
  return <ProductDialog title="Bandingkan produk" close={close}><p className="zoom-hint">Geser tabel ke samping untuk melihat semua pilihan. Perhatikan perbedaan satuan harga.</p><div className="compare-scroll"><table className="compare-table"><thead><tr><th scope="col">Produk</th>{products.map(p => <th scope="col" key={p.id}><strong>{p.name}</strong><button onClick={() => remove(p.id)} aria-label={`Hapus ${p.name} dari perbandingan`}>Hapus</button></th>)}</tr></thead><tbody><tr><th scope="row">Foto</th>{products.map(p => <td key={p.id}><ComparePhoto product={p} /></td>)}</tr>{[['Kategori',(p: Product) => p.category],['Harga',price],['Ukuran',(p: Product) => p.size || 'Tanyakan ukuran'],['Deskripsi',(p: Product) => p.description]] .map(([label,value]) => <tr key={String(label)}><th scope="row">{String(label)}</th>{products.map(p => <td key={p.id}>{(value as (p:Product)=>string)(p)}</td>)}</tr>)}<tr><th scope="row">Lihat foto</th>{products.map(p => <td key={p.id}><button onClick={() => view(p)}>Buka detail</button></td>)}</tr></tbody></table></div></ProductDialog>;
}
