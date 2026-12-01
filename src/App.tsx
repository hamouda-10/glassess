import { useCallback, useEffect, useMemo, useState } from 'react';
import { ShoppingBag, Check } from 'lucide-react';
import { LensCatalogue } from './components/LensCatalogue';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { PRODUCTS, Product, formatEgp } from './data/products';

const CART_STORAGE_KEY = 'lumen_optics_egp_cart_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { id: number; qty: number }[];
    const items: CartItem[] = [];
    for (const entry of parsed) {
      const prod = PRODUCTS.find((p) => p.id === entry.id);
      if (prod && entry.qty > 0) {
        items.push({ product: prod, quantity: entry.qty });
      }
    }
    return items;
  } catch {
    return [];
  }
}

export default function App() {
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [sheetImages, setSheetImages] = useState<(HTMLImageElement | null)[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const compact = cart.map((c) => ({ id: c.product.id, qty: c.quantity }));
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const handleSheetsLoaded = useCallback((imgs: (HTMLImageElement | null)[]) => {
    setSheetImages(imgs);
  }, []);

  const handleAddToCart = useCallback(
    (product: Product, quantity: number, openDrawer = false) => {
      setCart((prev) => {
        const existing = prev.find((item) => item.product.id === product.id);
        if (existing) {
          return prev.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: Math.min(20, item.quantity + quantity) }
              : item
          );
        }
        return [...prev, { product, quantity }];
      });

      if (openDrawer) {
        setCartOpen(true);
      } else {
        setToastMsg(`تمت إضافة ${quantity} × ${product.arabicName}`);
      }
    },
    []
  );

  const handleUpdateQty = useCallback((productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((productId: number) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const totalCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const subtotalEgp = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.priceEgp * item.quantity, 0),
    [cart]
  );

  return (
    <>
      <LensCatalogue
        onAddToCart={handleAddToCart}
        onSheetsLoaded={handleSheetsLoaded}
        cartOpen={cartOpen}
      />

      {/* Top-left floating Shopping Bag trigger */}
      <button
        id="bagTrigger"
        type="button"
        onClick={() => setCartOpen(true)}
        aria-label="فتح سلة المشتريات"
      >
        <ShoppingBag className="w-4 h-4 text-[#334B61] stroke-[1.8]" />
        <span>السلة</span>
        {totalCount > 0 && (
          <>
            <span className="bag-count tabular-nums">{totalCount}</span>
            <span className="font-ui text-xs font-semibold text-[#334B61] tabular-nums hidden sm:inline">
              {formatEgp(subtotalEgp)}
            </span>
          </>
        )}
      </button>

      {/* Subtle add-to-cart toast */}
      {toastMsg && !cartOpen && (
        <div
          role="status"
          dir="rtl"
          className="fixed bottom-6 right-6 z-20 flex items-center gap-3 bg-white/95 border border-[#C2C8CE]/60 rounded-full py-2.5 px-4 shadow-lg"
        >
          <span className="w-6 h-6 rounded-full bg-[#334B61]/10 text-[#334B61] flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5" />
          </span>
          <span className="font-ruqaa text-sm text-[#252B31]">{toastMsg}</span>
          <button
            type="button"
            onClick={() => {
              setToastMsg(null);
              setCartOpen(true);
            }}
            className="font-ui text-xs font-bold text-[#334B61] hover:underline cursor-pointer whitespace-nowrap"
          >
            عرض السلة
          </button>
        </div>
      )}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        sheetImages={sheetImages}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />
    </>
  );
}
