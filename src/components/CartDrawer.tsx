import React, { useMemo, useState } from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  CreditCard,
  Smartphone,
  Banknote,
  CalendarClock,
  ArrowRight,
  CheckCircle2,
  Truck,
} from 'lucide-react';
import { Product, formatEgp } from '../data/products';
import { SpriteThumb } from './SpriteThumb';

export interface CartItem {
  product: Product;
  quantity: number;
}

export type PaymentMethod = 'wallet' | 'instapay' | 'card' | 'cod' | 'valu';

interface Governorate {
  id: string;
  name: string;
  shipping: number;
}

const GOVERNORATES: Governorate[] = [
  { id: 'cairo', name: 'القاهرة', shipping: 60 },
  { id: 'giza', name: 'الجيزة', shipping: 60 },
  { id: 'alex', name: 'الإسكندرية', shipping: 75 },
  { id: 'qalyubia', name: 'القليوبية', shipping: 75 },
  { id: 'dakahlia', name: 'الدقهلية', shipping: 85 },
  { id: 'sharqia', name: 'الشرقية', shipping: 85 },
  { id: 'gharbia', name: 'الغربية', shipping: 85 },
  { id: 'redsea', name: 'البحر الأحمر وشرم الشيخ', shipping: 110 },
  { id: 'upper', name: 'صعيد مصر (أسيوط / سوهاج / أسوان)', shipping: 110 },
];

const FREE_SHIPPING_THRESHOLD = 5000;

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  sheetImages: (HTMLImageElement | null)[];
  onUpdateQty: (productId: number, delta: number) => void;
  onRemoveItem: (productId: number) => void;
  onClearCart: () => void;
}

interface OrderReceipt {
  orderNumber: string;
  customerName: string;
  phone: string;
  governorate: string;
  address: string;
  paymentMethod: PaymentMethod;
  totalEgp: number;
  itemCount: number;
  itemsSnapshot: CartItem[];
}

export function CartDrawer({
  open,
  onClose,
  items,
  sheetImages,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wallet');
  const [installmentMonths, setInstallmentMonths] = useState<6 | 12>(6);

  // Customer & payment inputs
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorateId, setGovernorateId] = useState('cairo');
  const [address, setAddress] = useState('');
  const [walletNumber, setWalletNumber] = useState('');
  const [instaPayHandle, setInstaPayHandle] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [valuPhone, setValuPhone] = useState('');
  const [formError, setFormError] = useState('');
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);

  const totalUnits = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.product.priceEgp * item.quantity, 0),
    [items]
  );

  // Automatic 10% bundle discount when buying 2+ sunglasses (same or mixed models)
  const bundleDiscount = totalUnits >= 2 ? Math.round(subtotal * 0.1) : 0;
  const afterDiscount = subtotal - bundleDiscount;

  const selectedGov = GOVERNORATES.find((g) => g.id === governorateId) || GOVERNORATES[0];
  const shippingFee =
    afterDiscount >= FREE_SHIPPING_THRESHOLD || items.length === 0 ? 0 : selectedGov.shipping;
  const grandTotal = afterDiscount + shippingFee;

  const handleClose = () => {
    if (step === 'success') {
      setStep('cart');
      setReceipt(null);
    }
    onClose();
  };

  const formatCardDisplay = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const formatExpiryDisplay = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (fullName.trim().length < 3) {
      setFormError('يرجى إدخال الاسم بالكامل لإتمام الطلب.');
      return;
    }
    if (!/^01[0125]\d{8}$/.test(phone.trim())) {
      setFormError('يرجى إدخال رقم هاتف مصري صحيح مكون من ١١ رقماً يبدأ بـ 01.');
      return;
    }
    if (address.trim().length < 6) {
      setFormError('يرجى كتابة عنوان التوصيل بالتفصيل (الشارع، المبنى، الشقة).');
      return;
    }

    if (paymentMethod === 'wallet' && !/^01[0125]\d{8}$/.test(walletNumber.trim())) {
      setFormError('يرجى إدخال رقم المحفظة الإلكترونية الصحيح (فودافون كاش / أورنج / اتصالات).');
      return;
    }
    if (paymentMethod === 'instapay' && instaPayHandle.trim().length < 4) {
      setFormError('يرجى إدخال عنوان إنستا باي (@instapay) أو رقم الهاتف المرتبط.');
      return;
    }
    if (paymentMethod === 'card') {
      const cleanCard = cardNumber.replace(/\s/g, '');
      if (cleanCard.length < 16 || cardExpiry.length < 5 || cardCvv.length < 3) {
        setFormError('يرجى التحقق من بيانات البطاقة البنكية (١٦ رقماً، تاريخ الانتهاء، رمز الأمان).');
        return;
      }
    }
    if (paymentMethod === 'valu' && !/^01[0125]\d{8}$/.test(valuPhone.trim())) {
      setFormError('يرجى إدخال رقم الهاتف المسجل في فاليو / سهولة.');
      return;
    }

    const orderNum = `LMN-${Math.floor(1000 + Math.random() * 9000)}`;
    setReceipt({
      orderNumber: orderNum,
      customerName: fullName.trim(),
      phone: phone.trim(),
      governorate: selectedGov.name,
      address: address.trim(),
      paymentMethod,
      totalEgp: grandTotal,
      itemCount: totalUnits,
      itemsSnapshot: items.map((i) => ({ ...i })),
    });

    onClearCart();
    setStep('success');
  };

  if (!open) return null;

  const paymentLabel = (m: PaymentMethod) => {
    switch (m) {
      case 'wallet':
        return 'محفظة إلكترونية (فودافون كاش / أورنج / اتصالات)';
      case 'instapay':
        return 'تحويل فوري عبر إنستا باي (InstaPay)';
      case 'card':
        return 'بطاقة بنكية (فيزا / ماستركارد / ميزة)';
      case 'cod':
        return 'الدفع نقداً عند الاستلام';
      case 'valu':
        return `تقسيط فاليو / سهولة (${installmentMonths} شهور بدون فوائد)`;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="سلة المشتريات"
      dir="rtl"
      data-lenis-prevent
    >
      {/* Scrim */}
      <div
        className="fixed inset-0 bg-[#12171C]/35 transition-opacity"
        onClick={handleClose}
      />

      {/* Drawer panel */}
      <aside className="relative z-10 w-full max-w-[460px] h-full bg-[#F5F7F9] text-[#252B31] shadow-2xl flex flex-col border-r border-[#C2C8CE]/50">
        {/* Header */}
        <header className="flex items-center justify-between px-6 py-4 bg-white border-b border-[#C2C8CE]/45 shrink-0">
          <div className="flex items-center gap-3">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="w-8 h-8 rounded-full border border-[#C2C8CE]/60 flex items-center justify-center text-[#252B31] hover:bg-[#E4E8EC]/60 cursor-pointer"
                aria-label="العودة للسلة"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-ruqaa text-2xl text-[#252B31] leading-none">
              {step === 'cart' && 'حقيبة التسوق'}
              {step === 'checkout' && 'إتمام الشراء والدفع'}
              {step === 'success' && 'تم تأكيد طلبك'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-full border border-[#C2C8CE]/60 flex items-center justify-center text-[#252B31] hover:bg-[#E4E8EC]/60 cursor-pointer transition-colors"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-[#E4E8EC] flex items-center justify-center text-[#334B61] mb-4">
                    <ShoppingBag className="w-7 h-7 stroke-[1.5]" />
                  </div>
                  <p className="font-ruqaa text-xl text-[#252B31] mb-2">
                    سلتك فارغة حالياً
                  </p>
                  <p className="font-ui text-sm text-[#252B31]/65 max-w-[260px] leading-relaxed mb-6">
                    تصفح عدسة النظارات التفاعلية واختر ما يناسب ذوقك، كما يمكنك إضافة أكثر من قطعة من نفس الموديل للحصول على خصم الباقة.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="font-ruqaa text-base px-6 py-2.5 rounded-full bg-[#334B61] text-white hover:bg-[#273b4d] transition-colors cursor-pointer"
                  >
                    استكشف المجموعة
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Bundle & Free shipping banner */}
                  <div className="rounded-xl bg-white border border-[#C2C8CE]/55 px-4 py-3 text-xs font-ui text-[#252B31]">
                    {totalUnits < 2 ? (
                      <div className="flex items-center justify-between gap-2">
                        <span>أضف قطعة أخرى (من نفس النوع أو موديل آخر) لخصم ١٠٪</span>
                        <span className="font-bold text-[#334B61] shrink-0">خصم الباقة</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 text-[#334B61] font-semibold">
                        <span>تم تفعيل خصم الباقة (١٠٪) لتعدد القطع</span>
                        <span className="tabular-nums">− {formatEgp(bundleDiscount)}</span>
                      </div>
                    )}
                    <div className="mt-2 pt-2 border-t border-[#E4E8EC] flex items-center gap-2 text-[#252B31]/70">
                      <Truck className="w-3.5 h-3.5 text-[#334B61] shrink-0" />
                      {afterDiscount >= FREE_SHIPPING_THRESHOLD ? (
                        <span>مبروك! طلبك مؤهل للشحن المجاني السريع داخل مصر</span>
                      ) : (
                        <span>
                          أضف بقيمة {formatEgp(FREE_SHIPPING_THRESHOLD - afterDiscount)} للحصول على شحن مجاني
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Items list */}
                  <ul className="space-y-3">
                    {items.map(({ product, quantity }) => (
                      <li
                        key={product.id}
                        className="bg-white rounded-xl border border-[#C2C8CE]/50 p-3.5 flex items-center gap-3.5"
                      >
                        <div className="bg-[#E4E8EC]/65 rounded-lg p-1.5 flex items-center justify-center shrink-0">
                          <SpriteThumb product={product} sheetImages={sheetImages} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3 className="font-ruqaa text-[17px] text-[#252B31] truncate">
                            {product.arabicName}
                          </h3>
                          <p className="font-ui text-[11.5px] text-[#252B31]/55 mt-0.5">
                            {product.materialLabel}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <span className="font-ui text-sm font-bold text-[#334B61] tabular-nums">
                              {formatEgp(product.priceEgp * quantity)}
                            </span>

                            <div className="flex items-center gap-1.5">
                              <div className="inline-flex items-center bg-[#F5F7F9] border border-[#C2C8CE]/60 rounded-full px-1 py-0.5">
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(product.id, 1)}
                                  className="w-6 h-6 rounded-full flex items-center justify-center text-[#252B31] hover:bg-white cursor-pointer"
                                  aria-label="زيادة الكمية"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                                <span className="font-ui text-xs font-bold w-6 text-center tabular-nums">
                                  {quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(product.id, -1)}
                                  className="w-6 h-6 rounded-full flex items-center justify-center text-[#252B31] hover:bg-white cursor-pointer"
                                  aria-label="إنقاص الكمية"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => onRemoveItem(product.id)}
                                className="w-7 h-7 rounded-full flex items-center justify-center text-[#252B31]/45 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                aria-label="حذف المنتج"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-5">
              {/* Shipping details */}
              <section className="bg-white rounded-xl border border-[#C2C8CE]/50 p-4 space-y-3.5">
                <h3 className="font-ruqaa text-lg text-[#252B31]">بيانات التوصيل في مصر</h3>

                <div>
                  <label className="block font-ui text-xs font-semibold text-[#252B31]/75 mb-1">
                    الاسم الكامل
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="مثال: أحمد محمود عبد الرحمن"
                    className="w-full font-ui text-sm px-3.5 py-2.5 rounded-lg border border-[#C2C8CE] bg-[#F9FAFB] focus:outline-none focus:border-[#334B61]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-ui text-xs font-semibold text-[#252B31]/75 mb-1">
                      رقم الموبايل المصري
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01012345678"
                      className="w-full font-ui text-sm px-3 py-2.5 rounded-lg border border-[#C2C8CE] bg-[#F9FAFB] text-left focus:outline-none focus:border-[#334B61]"
                    />
                  </div>
                  <div>
                    <label className="block font-ui text-xs font-semibold text-[#252B31]/75 mb-1">
                      المحافظة
                    </label>
                    <select
                      value={governorateId}
                      onChange={(e) => setGovernorateId(e.target.value)}
                      className="w-full font-ui text-sm px-2.5 py-2.5 rounded-lg border border-[#C2C8CE] bg-[#F9FAFB] focus:outline-none focus:border-[#334B61]"
                    >
                      {GOVERNORATES.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({afterDiscount >= FREE_SHIPPING_THRESHOLD ? 'شحن مجاني' : `${g.shipping} ج.م`})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-ui text-xs font-semibold text-[#252B31]/75 mb-1">
                    العنوان بالتفصيل
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="الحي / المنطقة، اسم الشارع، رقم العمارة والدور"
                    className="w-full font-ui text-sm px-3.5 py-2.5 rounded-lg border border-[#C2C8CE] bg-[#F9FAFB] focus:outline-none focus:border-[#334B61]"
                  />
                </div>
              </section>

              {/* Egyptian Payment Methods */}
              <section className="bg-white rounded-xl border border-[#C2C8CE]/50 p-4 space-y-3">
                <h3 className="font-ruqaa text-lg text-[#252B31]">
                  اختر طريقة الدفع (بالجنيه المصري)
                </h3>

                <div className="space-y-2">
                  {/* 1. Mobile Wallets */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('wallet')}
                    className={`w-full text-right p-3 rounded-xl border transition-colors cursor-pointer flex items-center gap-3 ${
                      paymentMethod === 'wallet'
                        ? 'border-[#334B61] bg-[#334B61]/5'
                        : 'border-[#C2C8CE]/60 hover:bg-[#F5F7F9]'
                    }`}
                  >
                    <Smartphone className="w-5 h-5 text-[#334B61] shrink-0" />
                    <div className="flex-1">
                      <div className="font-ruqaa text-base text-[#252B31]">
                        محافظ إلكترونية (فودافون كاش / أورنج / اتصالات)
                      </div>
                      <div className="font-ui text-[11px] text-[#252B31]/60">
                        دفع فوري آمن عبر رقم المحفظة بالعملة المحلية
                      </div>
                    </div>
                  </button>

                  {paymentMethod === 'wallet' && (
                    <div className="p-3 bg-[#F5F7F9] rounded-lg border border-[#C2C8CE]/50 space-y-2">
                      <label className="block font-ui text-xs font-semibold text-[#252B31]/80">
                        رقم المحفظة الإلكترونية
                      </label>
                      <input
                        type="tel"
                        dir="ltr"
                        value={walletNumber}
                        onChange={(e) => setWalletNumber(e.target.value)}
                        placeholder="010xxxxxxxx"
                        className="w-full font-ui text-sm px-3 py-2 rounded-lg border border-[#C2C8CE] bg-white text-left"
                      />
                    </div>
                  )}

                  {/* 2. InstaPay */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('instapay')}
                    className={`w-full text-right p-3 rounded-xl border transition-colors cursor-pointer flex items-center gap-3 ${
                      paymentMethod === 'instapay'
                        ? 'border-[#334B61] bg-[#334B61]/5'
                        : 'border-[#C2C8CE]/60 hover:bg-[#F5F7F9]'
                    }`}
                  >
                    <Smartphone className="w-5 h-5 text-[#334B61] shrink-0" />
                    <div className="flex-1">
                      <div className="font-ruqaa text-base text-[#252B31]">
                        إنستا باي (InstaPay مصر)
                      </div>
                      <div className="font-ui text-[11px] text-[#252B31]/60">
                        تحويل لحظي من حسابك البنكي بالجنيه المصري
                      </div>
                    </div>
                  </button>

                  {paymentMethod === 'instapay' && (
                    <div className="p-3 bg-[#F5F7F9] rounded-lg border border-[#C2C8CE]/50 space-y-2">
                      <label className="block font-ui text-xs font-semibold text-[#252B31]/80">
                        عنوان الدفع (IPA) أو الموبايل المسجل
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={instaPayHandle}
                        onChange={(e) => setInstaPayHandle(e.target.value)}
                        placeholder="name@instapay"
                        className="w-full font-ui text-sm px-3 py-2 rounded-lg border border-[#C2C8CE] bg-white text-left"
                      />
                    </div>
                  )}

                  {/* 3. Bank Card (Visa / Mastercard / Meeza) */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`w-full text-right p-3 rounded-xl border transition-colors cursor-pointer flex items-center gap-3 ${
                      paymentMethod === 'card'
                        ? 'border-[#334B61] bg-[#334B61]/5'
                        : 'border-[#C2C8CE]/60 hover:bg-[#F5F7F9]'
                    }`}
                  >
                    <CreditCard className="w-5 h-5 text-[#334B61] shrink-0" />
                    <div className="flex-1">
                      <div className="font-ruqaa text-base text-[#252B31]">
                        بطاقة بنكية (ميزة / فيزا / ماستركارد)
                      </div>
                      <div className="font-ui text-[11px] text-[#252B31]/60">
                        تقبل البطاقات الصادرة من جميع البنوك المصرية
                      </div>
                    </div>
                  </button>

                  {paymentMethod === 'card' && (
                    <div className="p-3 bg-[#F5F7F9] rounded-lg border border-[#C2C8CE]/50 space-y-2.5">
                      <div>
                        <label className="block font-ui text-xs font-semibold text-[#252B31]/80 mb-1">
                          رقم البطاقة
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(formatCardDisplay(e.target.value))}
                          placeholder="5078 0000 0000 0000"
                          className="w-full font-ui text-sm px-3 py-2 rounded-lg border border-[#C2C8CE] bg-white text-left tabular-nums"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block font-ui text-xs font-semibold text-[#252B31]/80 mb-1">
                            تاريخ الانتهاء
                          </label>
                          <input
                            type="text"
                            dir="ltr"
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(formatExpiryDisplay(e.target.value))}
                            placeholder="MM/YY"
                            className="w-full font-ui text-sm px-3 py-2 rounded-lg border border-[#C2C8CE] bg-white text-left tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block font-ui text-xs font-semibold text-[#252B31]/80 mb-1">
                            رمز الأمان CVV
                          </label>
                          <input
                            type="password"
                            dir="ltr"
                            maxLength={4}
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                            placeholder="123"
                            className="w-full font-ui text-sm px-3 py-2 rounded-lg border border-[#C2C8CE] bg-white text-left tabular-nums"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 4. Cash on Delivery */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`w-full text-right p-3 rounded-xl border transition-colors cursor-pointer flex items-center gap-3 ${
                      paymentMethod === 'cod'
                        ? 'border-[#334B61] bg-[#334B61]/5'
                        : 'border-[#C2C8CE]/60 hover:bg-[#F5F7F9]'
                    }`}
                  >
                    <Banknote className="w-5 h-5 text-[#334B61] shrink-0" />
                    <div className="flex-1">
                      <div className="font-ruqaa text-base text-[#252B31]">
                        الدفع نقداً عند الاستلام
                      </div>
                      <div className="font-ui text-[11px] text-[#252B31]/60">
                        معاينة النظارة قبل الدفع للمندوب بالجنيه المصري
                      </div>
                    </div>
                  </button>

                  {/* 5. valU / Souhoola Installments */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('valu')}
                    className={`w-full text-right p-3 rounded-xl border transition-colors cursor-pointer flex items-center gap-3 ${
                      paymentMethod === 'valu'
                        ? 'border-[#334B61] bg-[#334B61]/5'
                        : 'border-[#C2C8CE]/60 hover:bg-[#F5F7F9]'
                    }`}
                  >
                    <CalendarClock className="w-5 h-5 text-[#334B61] shrink-0" />
                    <div className="flex-1">
                      <div className="font-ruqaa text-base text-[#252B31]">
                        تقسيط فاليو / سهولة (بدون فوائد)
                      </div>
                      <div className="font-ui text-[11px] text-[#252B31]/60">
                        قسم المبلغ على ٦ أو ١٢ شهراً بأقل قسط شهري
                      </div>
                    </div>
                  </button>

                  {paymentMethod === 'valu' && (
                    <div className="p-3 bg-[#F5F7F9] rounded-lg border border-[#C2C8CE]/50 space-y-2.5">
                      <div className="flex gap-2">
                        {([6, 12] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setInstallmentMonths(m)}
                            className={`flex-1 py-2 px-3 rounded-lg font-ui text-xs font-semibold border cursor-pointer transition-colors ${
                              installmentMonths === m
                                ? 'bg-[#334B61] text-white border-[#334B61]'
                                : 'bg-white text-[#252B31] border-[#C2C8CE]'
                            }`}
                          >
                            {m} شهور ({formatEgp(Math.ceil(grandTotal / m))} / شهر)
                          </button>
                        ))}
                      </div>
                      <input
                        type="tel"
                        dir="ltr"
                        value={valuPhone}
                        onChange={(e) => setValuPhone(e.target.value)}
                        placeholder="رقم الموبايل المسجل (010xxxxxxxx)"
                        className="w-full font-ui text-sm px-3 py-2 rounded-lg border border-[#C2C8CE] bg-white text-left"
                      />
                    </div>
                  )}
                </div>

                {formError && (
                  <p className="font-ui text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {formError}
                  </p>
                )}
              </section>
            </form>
          )}

          {step === 'success' && receipt && (
            <div className="py-4 space-y-5">
              <div className="bg-white rounded-2xl border border-[#C2C8CE]/60 p-6 text-center">
                <div className="w-14 h-14 rounded-full bg-[#334B61]/10 text-[#334B61] flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="font-ruqaa text-2xl text-[#252B31]">
                  شكراً لثقتك في لومن أوبتكس
                </h3>
                <p className="font-ui text-xs text-[#252B31]/65 mt-1">
                  رقم الطلب: <span className="font-bold text-[#334B61] tabular-nums">{receipt.orderNumber}</span>
                </p>
                <p className="font-ui text-xs text-[#252B31]/65 mt-1">
                  التوصيل المتوقع خلال ٢٤–٤٨ ساعة إلى {receipt.governorate}
                </p>
              </div>

              <div className="bg-white rounded-xl border border-[#C2C8CE]/55 p-4 space-y-2.5 text-xs font-ui">
                <div className="flex justify-between">
                  <span className="text-[#252B31]/60">العميل</span>
                  <span className="font-semibold text-[#252B31]">{receipt.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#252B31]/60">الهاتف</span>
                  <span className="font-semibold text-[#252B31] tabular-nums" dir="ltr">{receipt.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#252B31]/60">العنوان</span>
                  <span className="font-semibold text-[#252B31] text-left max-w-[230px]">
                    {receipt.governorate} — {receipt.address}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#252B31]/60">طريقة الدفع</span>
                  <span className="font-semibold text-[#334B61]">{paymentLabel(receipt.paymentMethod)}</span>
                </div>
                <div className="pt-2 border-t border-[#E4E8EC] flex justify-between text-sm font-bold">
                  <span>الإجمالي المدفوع</span>
                  <span className="text-[#334B61] tabular-nums">{formatEgp(receipt.totalEgp)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-ruqaa text-base text-[#252B31]">
                  القطع المطلوبة ({receipt.itemCount})
                </h4>
                {receipt.itemsSnapshot.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="bg-white rounded-lg border border-[#C2C8CE]/45 p-2.5 flex items-center gap-3"
                  >
                    <SpriteThumb product={product} sheetImages={sheetImages} className="!w-20 !h-10" />
                    <div className="flex-1 min-w-0">
                      <div className="font-ruqaa text-sm truncate">{product.arabicName}</div>
                      <div className="font-ui text-[11px] text-[#252B31]/60 tabular-nums">
                        الكمية: {quantity} × {formatEgp(product.priceEgp)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer totals & CTA */}
        {step !== 'success' && items.length > 0 && (
          <footer className="bg-white border-t border-[#C2C8CE]/50 px-6 py-4 space-y-3 shrink-0">
            <div className="space-y-1.5 font-ui text-xs">
              <div className="flex justify-between text-[#252B31]/70">
                <span>المجموع الفرعي ({totalUnits} قطعة)</span>
                <span className="tabular-nums">{formatEgp(subtotal)}</span>
              </div>
              {bundleDiscount > 0 && (
                <div className="flex justify-between text-[#334B61] font-semibold">
                  <span>خصم الباقة (١٠٪)</span>
                  <span className="tabular-nums">− {formatEgp(bundleDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#252B31]/70">
                <span>الشحن ({selectedGov.name})</span>
                <span className="tabular-nums">
                  {shippingFee === 0 ? 'مجاني' : formatEgp(shippingFee)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#E4E8EC] flex justify-between items-baseline text-sm font-bold text-[#252B31]">
                <span className="font-ruqaa text-lg">الإجمالي النهائي</span>
                <span className="text-base text-[#334B61] tabular-nums">{formatEgp(grandTotal)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="flex-1 font-ruqaa text-base py-3 rounded-full bg-[#334B61] text-white hover:bg-[#273b4d] transition-colors cursor-pointer"
                >
                  متابعة للدفع ({formatEgp(grandTotal)})
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="font-ruqaa text-sm px-4 py-3 rounded-full border border-[#C2C8CE] text-[#252B31] hover:bg-[#F5F7F9] transition-colors cursor-pointer whitespace-nowrap"
                >
                  إضافة المزيد
                </button>
              </div>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                className="w-full font-ruqaa text-base py-3 rounded-full bg-[#334B61] text-white hover:bg-[#273b4d] transition-colors cursor-pointer"
              >
                تأكيد الطلب الآن — {formatEgp(grandTotal)}
              </button>
            )}
          </footer>
        )}

        {step === 'success' && (
          <footer className="bg-white border-t border-[#C2C8CE]/50 px-6 py-4 shrink-0">
            <button
              type="button"
              onClick={handleClose}
              className="w-full font-ruqaa text-base py-3 rounded-full bg-[#334B61] text-white hover:bg-[#273b4d] transition-colors cursor-pointer"
            >
              العودة لتصفح النظارات
            </button>
          </footer>
        )}
      </aside>
    </div>
  );
}
