import React, { useState, useEffect, useCallback, useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Store,
  Plus,
  Copy,
  Check,
  ExternalLink,
  QrCode,
  Package,
  ShoppingBag,
  Settings,
  Edit3,
  Trash2,
  Loader2,
  AlertTriangle,
  RefreshCw,
  Search,
  X,
  Phone,
  Mail,
  MapPin,
  Download,
  Save,
  Clock,
  CheckCircle2,
  XCircle,
  Palette,
  Zap,
  Link2,
  ChevronRight,
  Globe,
  MessageCircle,
  ArrowUpRight,
} from 'lucide-react';
import { CashierAccount } from '../services/cashier.service';
import {
  createStoreProduct,
  deleteStoreProduct,
  getStore,
  getStoreOrders,
  getStoreProducts,
  updateStoreOrder,
  updateStoreProduct,
  upsertStore,
} from '../services/store.service';
import { notifyApiOrPlanError, ShowToastFn } from '../services/plans.service';
import {
  CurrentPlanState,
  StoreConfig,
  StoreFulfilmentStatus,
  StoreOrder,
  StoreOrderStatus,
  StoreProduct,
  StoreUsage,
} from '../types';

interface StorePortalViewProps {
  showToast: ShowToastFn;
  onViewChange: (view: string) => void;
  activeCashier?: CashierAccount | null;
  planState?: CurrentPlanState | null;
  onOpenNoCashierModal?: () => void;
}

type ProductFilter = 'all' | 'active' | 'hidden' | 'digital';

const SLUG_REGEX = /^[a-z0-9-]{3,40}$/;

const toSlug = (input: string) =>
  input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

const formatCurrency = (val: number) =>
  `₹${Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDateTime = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const ORDER_STATUS_META: Record<
  StoreOrderStatus,
  { label: string; textClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  paid: {
    label: 'Paid',
    textClass: 'text-[#2bf29a]',
    Icon: CheckCircle2,
  },
  pending: {
    label: 'Pending',
    textClass: 'text-[#ffb834]',
    Icon: Clock,
  },
  expired: {
    label: 'Expired',
    textClass: 'text-[#83686e]',
    Icon: Clock,
  },
  cancelled: {
    label: 'Cancelled',
    textClass: 'text-[#ff4d6d]',
    Icon: XCircle,
  },
};

const FULFILMENT_OPTIONS: { value: StoreFulfilmentStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const OVERLAY_TRANSITION = { duration: 0.16, ease: [0.16, 1, 0.3, 1] as const };

function StoreThumbnail({
  src,
  alt,
  fallbackText,
  className = '',
}: {
  src?: string | null;
  alt: string;
  fallbackText: string;
  className?: string;
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        className={`bg-gradient-to-br from-[#2a0912] to-[#120306] border border-rose-500/25 grid place-items-center text-white font-display font-bold select-none ${className}`}
      >
        {fallbackText}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`object-cover bg-[#070102] border border-white/10 ${className}`}
    />
  );
}

function ProductImage({
  src,
  name,
}: {
  src?: string | null;
  name: string;
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    const initials = name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');

    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#19050b] via-[#100306] to-[#080103] text-[#b89fa5] px-4 text-center">
        <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/20 grid place-items-center text-[#ff4d6d] font-display text-sm font-bold">
          {initials || <Package className="w-5 h-5" />}
        </div>
        <span className="text-[11px] font-medium text-[#83686e] truncate max-w-full">
          {name}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
}

export default function StorePortalView({
  showToast,
  onViewChange,
  activeCashier,
  planState,
  onOpenNoCashierModal,
}: StorePortalViewProps) {
  const [activeTab, setActiveTab] = useState<'products' | 'orders' | 'settings'>('products');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [store, setStore] = useState<StoreConfig | null>(null);
  const [usage, setUsage] = useState<StoreUsage>({
    products_used: 0,
    products_limit: null,
  });
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);

  // Create / Edit store form state
  const [storeName, setStoreName] = useState('');
  const [storeSlug, setStoreSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [storeDescription, setStoreDescription] = useState('');
  const [storeLogoUrl, setStoreLogoUrl] = useState('');
  const [storePhone, setStorePhone] = useState('');
  const [storeActive, setStoreActive] = useState(true);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [isSavingStore, setIsSavingStore] = useState(false);

  // Copy & QR modal state
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const qrCanvasRef = useRef<HTMLDivElement | null>(null);

  // Product state
  const [productSearch, setProductSearch] = useState('');
  const [productFilter, setProductFilter] = useState<ProductFilter>('all');
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodDescription, setProdDescription] = useState('');
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [prodStock, setProdStock] = useState('');
  const [prodDeliveryLink, setProdDeliveryLink] = useState('');
  const [prodDeliveryNote, setProdDeliveryNote] = useState('');
  const [prodFormError, setProdFormError] = useState<string | null>(null);
  const [prodActive, setProdActive] = useState(true);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [togglingProductId, setTogglingProductId] = useState<string | null>(null);
  const [confirmDeleteProduct, setConfirmDeleteProduct] = useState<StoreProduct | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);

  // Orders state
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | StoreOrderStatus>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [isRefreshingOrders, setIsRefreshingOrders] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<StoreOrder | null>(null);
  const [drawerFulfilment, setDrawerFulfilment] = useState<StoreFulfilmentStatus>('new');
  const [drawerNote, setDrawerNote] = useState('');
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [updatingOrderCode, setUpdatingOrderCode] = useState<string | null>(null);
  const [copiedDeliveryKey, setCopiedDeliveryKey] = useState<string | null>(null);

  const syncStoreForm = (s: StoreConfig | null) => {
    if (!s) {
      setStoreName('');
      setStoreSlug('');
      setSlugTouched(false);
      setStoreDescription('');
      setStoreLogoUrl('');
      setStorePhone('');
      setStoreActive(true);
      return;
    }
    setStoreName(s.name || '');
    setStoreSlug(s.slug || '');
    setSlugTouched(true);
    setStoreDescription(s.description || '');
    setStoreLogoUrl(s.logo_url || '');
    setStorePhone(s.contact_phone || '');
    setStoreActive(s.is_active !== false);
  };

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) {
      setIsLoading(true);
      setLoadError(null);
    }
    try {
      const storeRes = await getStore();
      setStore(storeRes.store);
      setUsage(storeRes.usage);
      if (!silent) {
        syncStoreForm(storeRes.store);
      }

      if (storeRes.store) {
        const [prodList, ordList] = await Promise.all([
          getStoreProducts().catch(() => [] as StoreProduct[]),
          getStoreOrders().catch(() => [] as StoreOrder[]),
        ]);
        setProducts(prodList);
        setOrders(ordList);
      } else {
        setProducts([]);
        setOrders([]);
      }
    } catch (err: any) {
      if (!silent) {
        setLoadError(err?.message || 'Could not load store data.');
      }
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const refreshOrdersOnly = useCallback(
    async (silent = false) => {
      if (!store) return;
      if (!silent) setIsRefreshingOrders(true);
      try {
        const ordList = await getStoreOrders();
        setOrders(ordList);
        setSelectedOrder((prev) =>
          prev ? ordList.find((o) => o.order_code === prev.order_code) || prev : null
        );
      } catch (err: any) {
        if (!silent) {
          showToast(err?.message || 'Failed to refresh orders.', 'error');
        }
      } finally {
        if (!silent) setIsRefreshingOrders(false);
      }
    },
    [store, showToast]
  );

  // Auto-refresh orders every 30s while visible and store exists
  useEffect(() => {
    if (!store) return;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      refreshOrdersOnly(true);
    }, 30000);
    return () => clearInterval(timer);
  }, [store, refreshOrdersOnly]);

  const publicStoreUrl = store
    ? store.url && store.url.startsWith('http')
      ? store.url
      : `${typeof window !== 'undefined' ? window.location.origin : ''}/store/${store.slug}`
    : '';

  const localStorePath = store ? `/store/${store.slug}` : '';

  const handleCopyUrl = () => {
    if (!publicStoreUrl) return;
    navigator.clipboard
      ?.writeText(publicStoreUrl)
      .then(() => {
        setCopiedUrl(true);
        showToast('Store link copied to clipboard.', 'success');
        setTimeout(() => setCopiedUrl(false), 1800);
      })
      .catch(() => showToast('Could not copy link.', 'error'));
  };

  const handleDownloadQr = () => {
    const canvas = qrCanvasRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `${store?.slug || 'hamropay-store'}-qr.png`;
    a.click();
  };

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    setSlugError(null);

    const trimmedName = storeName.trim();
    const cleanedSlug = storeSlug.trim().toLowerCase();

    if (!trimmedName) {
      showToast('Please enter a store name.', 'error');
      return;
    }

    if (cleanedSlug && !SLUG_REGEX.test(cleanedSlug)) {
      const msg = 'Slug must be 3–40 characters using only lowercase a-z, 0-9, and dashes.';
      setSlugError(msg);
      showToast(msg, 'error');
      return;
    }

    setIsSavingStore(true);
    try {
      const res = await upsertStore({
        name: trimmedName,
        ...(cleanedSlug ? { slug: cleanedSlug } : {}),
        description: storeDescription.trim(),
        logo_url: storeLogoUrl.trim(),
        contact_phone: storePhone.trim(),
        is_active: storeActive,
      });

      const wasNew = !store;
      setStore(res.store);
      setUsage(res.usage);
      syncStoreForm(res.store);
      showToast(wasNew ? 'Store created successfully!' : 'Store settings saved.', 'success');

      if (wasNew && res.store) {
        const [prodList, ordList] = await Promise.all([
          getStoreProducts().catch(() => [] as StoreProduct[]),
          getStoreOrders().catch(() => [] as StoreOrder[]),
        ]);
        setProducts(prodList);
        setOrders(ordList);
      }
    } catch (err: any) {
      if (err?.status === 409) {
        const msg = err?.message || 'That store slug is already taken. Try another one.';
        setSlugError(msg);
        showToast(msg, 'error');
      } else {
        notifyApiOrPlanError(err, 'Could not save store details.', showToast, () =>
          onViewChange('pricing')
        );
      }
    } finally {
      setIsSavingStore(false);
    }
  };

  const openAddProductModal = () => {
    if (productsLimit !== null && productsUsedCount >= productsLimit) {
      showToast(`Product limit (${productsLimit}) reached on your plan.`, 'error', {
        label: 'Upgrade',
        onClick: () => onViewChange('pricing'),
      });
      return;
    }
    setEditingProduct(null);
    setProdName('');
    setProdPrice('');
    setProdDescription('');
    setProdImageUrl('');
    setProdStock('');
    setProdDeliveryLink('');
    setProdDeliveryNote('');
    setProdFormError(null);
    setProdActive(true);
    setIsProductModalOpen(true);
  };

  const openEditProductModal = (p: StoreProduct) => {
    setEditingProduct(p);
    setProdName(p.name || '');
    setProdPrice(String(p.price ?? ''));
    setProdDescription(p.description || '');
    setProdImageUrl(p.image_url || '');
    setProdStock(p.stock === null || p.stock === undefined ? '' : String(p.stock));
    setProdDeliveryLink(p.delivery_link || '');
    setProdDeliveryNote(p.delivery_note || '');
    setProdFormError(null);
    setProdActive(p.is_active !== false);
    setIsProductModalOpen(true);
  };

  const handleCopyText = (text: string, key: string, label = 'Copied to clipboard.') => {
    if (!text) return;
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedDeliveryKey(key);
        showToast(label, 'success');
        setTimeout(() => setCopiedDeliveryKey((prev) => (prev === key ? null : prev)), 1600);
      })
      .catch(() => showToast('Could not copy text.', 'error'));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProdFormError(null);
    const trimmedName = prodName.trim();
    const numericPrice = Number(prodPrice);

    if (!trimmedName || isNaN(numericPrice) || numericPrice <= 0) {
      const msg = 'Enter a valid product name and price.';
      setProdFormError(msg);
      showToast(msg, 'error');
      return;
    }

    const stockTrimmed = prodStock.trim();
    let parsedStock: number | null = null;
    if (stockTrimmed !== '') {
      const s = Number(stockTrimmed);
      if (!Number.isInteger(s) || s < 0) {
        const msg = 'Stock must be 0 or a positive whole number (leave empty for unlimited).';
        setProdFormError(msg);
        showToast(msg, 'error');
        return;
      }
      parsedStock = s;
    }

    const trimmedDeliveryLink = prodDeliveryLink.trim();
    const trimmedDeliveryNote = prodDeliveryNote.trim();

    setIsSavingProduct(true);
    try {
      const payload = {
        name: trimmedName,
        price: numericPrice,
        description: prodDescription.trim() || undefined,
        image_url: prodImageUrl.trim() || undefined,
        stock: parsedStock,
        delivery_link: trimmedDeliveryLink
          ? trimmedDeliveryLink
          : editingProduct
            ? null
            : undefined,
        delivery_note: trimmedDeliveryNote
          ? trimmedDeliveryNote
          : editingProduct
            ? null
            : undefined,
        is_active: prodActive,
      };

      if (editingProduct) {
        await updateStoreProduct(editingProduct.id, payload);
        showToast('Product updated.', 'success');
      } else {
        await createStoreProduct(payload);
        showToast('Product added to your store.', 'success');
      }

      setIsProductModalOpen(false);
      await loadAll(true);
    } catch (err: any) {
      if (err?.status === 400) {
        const msg = err?.message || 'Invalid product details. Please check the delivery link.';
        setProdFormError(msg);
        showToast(msg, 'error');
      } else {
        notifyApiOrPlanError(err, 'Failed to save product.', showToast, () => {
          setIsProductModalOpen(false);
          onViewChange('pricing');
        });
      }
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleToggleProductActive = async (product: StoreProduct) => {
    setTogglingProductId(product.id);
    try {
      const nextActive = !product.is_active;
      const updated = await updateStoreProduct(product.id, { is_active: nextActive });
      setProducts((prev) =>
        prev.map((item) =>
          item.id === product.id ? { ...item, ...updated, is_active: nextActive } : item
        )
      );
      showToast(
        `${product.name} ${nextActive ? 'is now visible in store' : 'hidden from store'}.`,
        'info'
      );
    } catch (err: any) {
      notifyApiOrPlanError(err, 'Could not update product status.', showToast, () =>
        onViewChange('pricing')
      );
    } finally {
      setTogglingProductId(null);
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!confirmDeleteProduct) return;
    setDeletingProductId(confirmDeleteProduct.id);
    try {
      await deleteStoreProduct(confirmDeleteProduct.id);
      setProducts((prev) => prev.filter((p) => p.id !== confirmDeleteProduct.id));
      setConfirmDeleteProduct(null);
      showToast('Product removed from store.', 'success');
      await loadAll(true);
    } catch (err: any) {
      notifyApiOrPlanError(err, 'Could not delete product.', showToast, () =>
        onViewChange('pricing')
      );
    } finally {
      setDeletingProductId(null);
    }
  };

  const openOrderDrawer = (order: StoreOrder) => {
    setSelectedOrder(order);
    setDrawerFulfilment(order.fulfilment || 'new');
    setDrawerNote(order.note || '');
  };

  const handleQuickFulfilmentChange = async (
    order: StoreOrder,
    nextFulfilment: StoreFulfilmentStatus
  ) => {
    setUpdatingOrderCode(order.order_code);
    try {
      const updated = await updateStoreOrder(order.order_code, {
        fulfilment: nextFulfilment,
      });
      setOrders((prev) =>
        prev.map((o) =>
          o.order_code === order.order_code
            ? { ...o, ...updated, fulfilment: nextFulfilment }
            : o
        )
      );
      if (selectedOrder?.order_code === order.order_code) {
        setSelectedOrder((prev) => (prev ? { ...prev, fulfilment: nextFulfilment } : null));
        setDrawerFulfilment(nextFulfilment);
      }
      showToast(`Order ${order.order_code} marked as ${nextFulfilment}.`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not update order fulfilment.', 'error');
    } finally {
      setUpdatingOrderCode(null);
    }
  };

  const handleSaveOrderDrawer = async () => {
    if (!selectedOrder) return;
    setIsSavingOrder(true);
    try {
      const updated = await updateStoreOrder(selectedOrder.order_code, {
        fulfilment: drawerFulfilment,
        note: drawerNote.trim() || undefined,
      });
      setOrders((prev) =>
        prev.map((o) =>
          o.order_code === selectedOrder.order_code
            ? { ...o, ...updated, fulfilment: drawerFulfilment, note: drawerNote.trim() }
            : o
        )
      );
      setSelectedOrder((prev) =>
        prev ? { ...prev, fulfilment: drawerFulfilment, note: drawerNote.trim() } : null
      );
      showToast(`Order ${selectedOrder.order_code} updated.`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update order.', 'error');
    } finally {
      setIsSavingOrder(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch = !productSearch.trim()
      ? true
      : p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
        (p.description || '').toLowerCase().includes(productSearch.toLowerCase());
    if (!matchesSearch) return false;
    if (productFilter === 'active') return p.is_active !== false;
    if (productFilter === 'hidden') return p.is_active === false;
    if (productFilter === 'digital') return Boolean(p.delivery_link && p.delivery_link.trim());
    return true;
  });

  const filteredOrders = orders.filter((o) => {
    if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
    if (!orderSearch.trim()) return true;
    const q = orderSearch.toLowerCase();
    return (
      o.order_code.toLowerCase().includes(q) ||
      (o.customer_name || '').toLowerCase().includes(q) ||
      (o.customer_phone || '').toLowerCase().includes(q)
    );
  });

  const paidOrdersCount = orders.filter((o) => o.status === 'paid').length;
  const totalStoreRevenue = orders
    .filter((o) => o.status === 'paid')
    .reduce((sum, o) => sum + Number(o.total || 0), 0);

  const productsUsedCount = Math.max(usage.products_used, products.length);
  const productsLimit = usage.products_limit;
  const ordersUsedCount = usage.orders_used ?? 0;
  const ordersLimit = usage.orders_limit ?? null;
  const maxAmountLimit = planState?.plan?.max_amount ?? null;
  const catalogPercent =
    productsLimit && productsLimit > 0
      ? Math.min(100, Math.round((productsUsedCount / productsLimit) * 100))
      : 0;
  const ordersPercent =
    ordersLimit && ordersLimit > 0
      ? Math.min(100, Math.round((ordersUsedCount / ordersLimit) * 100))
      : 0;
  const productLimitReached =
    productsLimit !== null && productsUsedCount >= productsLimit;

  if (isLoading) {
    return (
      <div className="page-content space-y-5 animate-pulse">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/10" />
            <div className="space-y-2">
              <div className="h-5 w-44 rounded-lg bg-white/10" />
              <div className="h-3.5 w-60 rounded-lg bg-white/5" />
            </div>
          </div>
          <div className="h-10 w-32 rounded-xl bg-white/10" />
        </div>
        <div className="h-28 rounded-2xl bg-white/[0.04] border border-white/[0.06]" />
        <div className="h-11 w-72 rounded-xl bg-white/[0.04]" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-64 rounded-2xl bg-white/[0.04]" />
          <div className="h-64 rounded-2xl bg-white/[0.04]" />
          <div className="h-64 rounded-2xl bg-white/[0.04]" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="page-content py-16 flex flex-col items-center justify-center text-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 grid place-items-center text-[#ff4d6d]">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">Unable to Load Store</h2>
          <p className="text-xs text-[#b89fa5] mt-1 max-w-sm">{loadError}</p>
        </div>
        <button
          type="button"
          onClick={() => loadAll(false)}
          className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  return (
    <div className="page-content space-y-5 pb-16">
      {/* Top Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {store ? (
            <StoreThumbnail
              src={store.logo_url}
              alt={store.name}
              fallbackText={(store.name[0] || 'S').toUpperCase()}
              className="w-12 h-12 rounded-2xl shrink-0 shadow-[0_8px_22px_rgba(255,30,75,0.2)]"
            />
          ) : (
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#ff1e4b] to-[#b8002c] grid place-items-center text-white shrink-0 shadow-[0_8px_22px_rgba(255,30,75,0.28)]">
              <Store className="w-6 h-6" />
            </div>
          )}

          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-[22px] font-extrabold tracking-tight text-white truncate">
              {store ? store.name : 'My Store'}
            </h1>
            {store ? (
              <div className="flex items-center gap-2 text-xs text-[#b89fa5] mt-0.5 flex-wrap">
                <span className={store.is_active ? 'text-[#2bf29a] font-semibold' : 'text-[#83686e] font-semibold'}>
                  {store.is_active ? 'Live' : 'Paused'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[11.5px] text-[#d4c2c7] truncate">
                  /{store.slug}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{products.length} products</span>
              </div>
            ) : (
              <p className="text-xs text-[#b89fa5] mt-0.5">
                Set up your storefront and accept direct UPI checkout
              </p>
            )}
          </div>
        </div>

        {store && (
          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => onViewChange('store-customize')}
              className="h-10 px-4 rounded-xl bg-[#120408] hover:bg-[#1a060c] border border-white/10 hover:border-rose-500/35 text-white text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Palette className="w-4 h-4 text-[#a78bfa]" />
              <span>Customize</span>
            </button>
            {productLimitReached ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled
                  title={`Product limit (${productsLimit}) reached`}
                  className="h-10 px-4 rounded-xl bg-white/[0.06] border border-white/10 text-[#9b7e85] text-xs font-bold inline-flex items-center gap-2 cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Product limit reached</span>
                </button>
                <button
                  type="button"
                  onClick={() => onViewChange('pricing')}
                  className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] hover:brightness-110 text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Upgrade</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openAddProductModal}
                className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] hover:brightness-110 active:scale-[0.98] text-white text-xs font-bold shadow-[0_8px_22px_rgba(255,30,75,0.3)] inline-flex items-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            )}
          </div>
        )}
      </header>

      {/* Cashier Alert */}
      {!activeCashier && (
        <div className="p-4 rounded-2xl bg-[#140608] border border-[#ffb834]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#ffb834]/12 border border-[#ffb834]/25 grid place-items-center text-[#ffb834] shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">
                Connect a UPI cashier account to enable checkout
              </div>
              <p className="text-[11.5px] text-[#b89fa5] mt-0.5">
                Link FamPay, Amazon Pay, or Paytm so customers can complete store payments.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenNoCashierModal ? onOpenNoCashierModal() : onViewChange('fampay')
            }
            className="h-10 px-4 rounded-xl bg-[#ffb834] hover:brightness-105 text-[#120306] text-xs font-extrabold transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            Connect Cashier
          </button>
        </div>
      )}

      {/* ONBOARDING: CREATE STORE */}
      {!store ? (
        <div className="max-w-2xl mx-auto rounded-2xl bg-[#0e0306] border border-rose-500/20 p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3.5 pb-4 border-b border-white/[0.08]">
            <StoreThumbnail
              src={storeLogoUrl}
              alt={storeName || 'Store preview'}
              fallbackText={(storeName.trim()[0] || 'S').toUpperCase()}
              className="w-12 h-12 rounded-2xl shrink-0"
            />
            <div>
              <h2 className="font-display text-base font-bold text-white">Create your storefront</h2>
              <p className="text-xs text-[#b89fa5] mt-0.5">
                Claim your store link and start listing products in seconds.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveStore} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#e8d8dc]">
                  Store Name <span className="text-[#ff1e4b]">*</span>
                </label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setStoreName(val);
                    if (!slugTouched) {
                      setStoreSlug(toSlug(val));
                      setSlugError(null);
                    }
                  }}
                  placeholder="e.g. Apex Digital Shop"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#070102] border border-rose-900/45 text-white text-sm font-medium focus:border-[#ff1e4b] focus:ring-2 focus:ring-rose-500/15 focus:outline-none transition"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#e8d8dc]">Store Link</label>
                <div className="flex items-center h-11 rounded-xl bg-[#070102] border border-rose-900/45 focus-within:border-[#ff1e4b] focus-within:ring-2 focus-within:ring-rose-500/15 overflow-hidden transition">
                  <span className="pl-3.5 pr-1 text-xs font-mono text-[#83686e] select-none shrink-0">
                    /store/
                  </span>
                  <input
                    type="text"
                    value={storeSlug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlugError(null);
                      setStoreSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                    }}
                    placeholder="my-shop"
                    maxLength={40}
                    className="w-full h-full pr-3 bg-transparent text-white text-xs font-mono focus:outline-none"
                  />
                </div>
                {slugError ? (
                  <p className="text-[11px] font-semibold text-rose-400">{slugError}</p>
                ) : (
                  <p className="text-[11px] text-[#83686e]">
                    Lowercase letters, numbers, and dashes (3–40 chars)
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#e8d8dc]">Description</label>
              <textarea
                rows={2}
                value={storeDescription}
                onChange={(e) => setStoreDescription(e.target.value)}
                placeholder="What do you sell?"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070102] border border-rose-900/45 text-white text-sm focus:border-[#ff1e4b] focus:ring-2 focus:ring-rose-500/15 focus:outline-none resize-none transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#e8d8dc]">Logo URL</label>
                <input
                  type="url"
                  value={storeLogoUrl}
                  onChange={(e) => setStoreLogoUrl(e.target.value)}
                  placeholder="https://.../logo.png"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#070102] border border-rose-900/45 text-white text-xs font-mono focus:border-[#ff1e4b] focus:ring-2 focus:ring-rose-500/15 focus:outline-none transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#e8d8dc]">Support Phone</label>
                <input
                  type="tel"
                  value={storePhone}
                  onChange={(e) => setStorePhone(e.target.value)}
                  placeholder="+91 9876543210"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#070102] border border-rose-900/45 text-white text-sm focus:border-[#ff1e4b] focus:ring-2 focus:ring-rose-500/15 focus:outline-none transition"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isSavingStore}
                className="h-11 px-6 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] text-white text-xs font-bold shadow-[0_8px_22px_rgba(255,30,75,0.3)] hover:brightness-110 active:scale-[0.98] transition inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSavingStore ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Store className="w-4 h-4" />
                )}
                <span>{isSavingStore ? 'Creating Store...' : 'Launch Store'}</span>
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          {/* Unified Store Overview Strip (Single Elevation, Hairline Dividers) */}
          <section className="rounded-2xl bg-[#0e0306] border border-rose-500/20 overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              {/* Left: Store URL & Quick Share */}
              <div className="lg:col-span-6 p-4 sm:p-5 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#b89fa5]">
                    <Globe className="w-3.5 h-3.5 text-[#ff4d6d]" />
                    <span>Public Storefront Link</span>
                  </span>
                  {store.description && (
                    <span className="text-[11px] text-[#83686e] truncate max-w-[220px]">
                      {store.description}
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#070102] border border-white/[0.08] flex items-center">
                    <span className="text-xs font-mono text-[#e5d2d6] truncate select-all">
                      {publicStoreUrl}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="h-10 px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-bold text-white inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                    >
                      {copiedUrl ? (
                        <Check className="w-3.5 h-3.5 text-[#2bf29a]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#b89fa5]" />
                      )}
                      <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
                    </button>

                    <a
                      href={localStorePath || publicStoreUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-10 px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-bold text-white inline-flex items-center gap-1.5 transition whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#5b8dff]" />
                      <span>Visit</span>
                    </a>

                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`Check out ${store.name}: ${publicStoreUrl}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-10 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-bold text-[#2bf29a] inline-flex items-center gap-1.5 transition whitespace-nowrap"
                      title="Share store on WhatsApp"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => setIsQrModalOpen(true)}
                      className="h-10 w-10 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[#ff4d6d] grid place-items-center transition cursor-pointer shrink-0"
                      title="Show Store QR Code"
                      aria-label="Show Store QR Code"
                    >
                      <QrCode className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: KPI & Plan Usage Grid */}
              <div className="lg:col-span-6 grid grid-cols-2 divide-x divide-y divide-white/[0.08]">
                <div className="p-4 flex flex-col justify-between">
                  <span className="text-[11px] font-semibold text-[#83686e]">Store Revenue</span>
                  <div className="font-display text-lg sm:text-xl font-extrabold text-white tabular-nums mt-1.5 truncate">
                    {formatCurrency(totalStoreRevenue)}
                  </div>
                  <span className="text-[11px] text-[#b89fa5] mt-1">Direct UPI · {paidOrdersCount} paid</span>
                </div>

                <div className="p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#83686e]">Products</span>
                    <span className="text-[11px] font-bold text-white tabular-nums">
                      {productsUsedCount} / {productsLimit === null ? 'Unlimited' : productsLimit}
                    </span>
                  </div>
                  {productsLimit !== null ? (
                    <div className="w-full h-2 rounded-full bg-white/[0.08] mt-2.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          productLimitReached
                            ? 'bg-gradient-to-r from-[#ffb020] to-[#ff1744]'
                            : 'bg-gradient-to-r from-[#ff1e4b] to-[#ff4d6d]'
                        }`}
                        style={{ width: `${catalogPercent}%` }}
                      />
                    </div>
                  ) : (
                    <span className="text-xs font-bold text-[#2bf29a] mt-2">Unlimited slots</span>
                  )}
                  <span className="text-[11px] text-[#b89fa5] mt-1.5">
                    {productLimitReached ? 'Limit reached' : 'Catalog slots'}
                  </span>
                </div>

                <div className="p-4 flex flex-col justify-between">
                  <span className="text-[11px] font-semibold text-[#83686e]">Total Checkouts</span>
                  <div className="font-display text-lg sm:text-xl font-extrabold text-[#2bf29a] tabular-nums mt-1.5">
                    {orders.length}
                  </div>
                  <span className="text-[11px] text-[#b89fa5] mt-1 tabular-nums">
                    {paidOrdersCount} completed
                  </span>
                </div>

                <div className="p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#83686e]">Orders this month</span>
                    <span className="text-[11px] font-bold text-white tabular-nums">
                      {ordersUsedCount} / {ordersLimit === null ? 'Unlimited' : ordersLimit}
                    </span>
                  </div>
                  {ordersLimit !== null ? (
                    <div className="w-full h-2 rounded-full bg-white/[0.08] mt-2.5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2bf29a] to-[#00b4d8] transition-all duration-300"
                        style={{ width: `${ordersPercent}%` }}
                      />
                    </div>
                  ) : (
                    <span className="text-xs font-bold text-[#2bf29a] mt-2">Unlimited monthly orders</span>
                  )}
                  <span className="text-[11px] text-[#b89fa5] mt-1.5">Monthly quota</span>
                </div>
              </div>
            </div>
          </section>

          {/* Animated Segmented Navigation Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Store sections"
              className="relative inline-flex items-center gap-1 p-1 rounded-2xl bg-[#0e0306] border border-rose-500/20 w-full sm:w-auto overflow-x-auto"
            >
              {(
                [
                  { id: 'products', label: 'Products', count: products.length, Icon: Package },
                  { id: 'orders', label: 'Orders', count: orders.length, Icon: ShoppingBag },
                  { id: 'settings', label: 'Settings', count: null, Icon: Settings },
                ] as const
              ).map(({ id, label, count, Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      if (id === 'settings') {
                        syncStoreForm(store);
                        setSlugError(null);
                      }
                      setActiveTab(id);
                    }}
                    className={`relative z-10 flex-1 sm:flex-initial h-10 px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive ? 'text-white' : 'text-[#b89fa5] hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="store-portal-tab-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] shadow-[0_4px_16px_rgba(255,30,75,0.3)] -z-10"
                      />
                    )}
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                    {count !== null && (
                      <span
                        className={`text-[11px] tabular-nums ${
                          isActive ? 'text-white/85' : 'text-[#83686e]'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB 1: PRODUCTS */}
          {activeTab === 'products' && (
            <div className="space-y-4">
              {/* Clean Toolbar */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[#83686e] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search products by name..."
                    className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#0e0306] border border-white/[0.08] text-white text-xs font-medium placeholder:text-[#83686e] outline-none focus:border-[#ff1e4b] transition"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 md:pb-0">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'active', label: 'Visible' },
                      { id: 'hidden', label: 'Hidden' },
                      { id: 'digital', label: 'Digital' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setProductFilter(f.id)}
                      className={`h-9 px-3.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                        productFilter === f.id
                          ? 'bg-rose-500/20 text-white border border-rose-500/40'
                          : 'bg-[#0e0306] text-[#b89fa5] hover:text-white border border-white/[0.08]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="rounded-2xl bg-[#0e0306] border border-white/[0.08] py-14 px-6 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/10 border border-rose-500/20 grid place-items-center text-[#ff4d6d]">
                    <Package className="w-6 h-6" />
                  </div>
                  <div className="font-display text-sm font-bold text-white">
                    {products.length === 0 ? 'No products yet' : 'No matching products'}
                  </div>
                  <p className="text-xs text-[#b89fa5] max-w-sm mx-auto">
                    {products.length === 0
                      ? 'Add your first product with a price and optional digital delivery link.'
                      : 'Try adjusting your search query or filter.'}
                  </p>
                  {products.length === 0 && (
                    <div className="pt-1 flex items-center justify-center gap-2">
                      {productLimitReached ? (
                        <button
                          type="button"
                          onClick={() => onViewChange('pricing')}
                          className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                        >
                          <span>Upgrade to Add Products</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={openAddProductModal}
                          className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add First Product</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredProducts.map((product) => {
                    const isUnlimitedStock =
                      product.stock === null || product.stock === undefined;
                    const outOfStock = !isUnlimitedStock && Number(product.stock) <= 0;
                    const isToggling = togglingProductId === product.id;
                    const hasDigital = Boolean(
                      product.delivery_link && product.delivery_link.trim()
                    );

                    return (
                      <article
                        key={product.id}
                        className={`group rounded-2xl bg-[#0e0306] border border-white/[0.08] hover:border-rose-500/35 overflow-hidden flex flex-col transition-colors duration-200 ${
                          !product.is_active ? 'opacity-70' : ''
                        }`}
                      >
                        {/* 16:10 Image Frame */}
                        <div className="aspect-[16/10] w-full bg-[#070102] relative overflow-hidden border-b border-white/[0.06]">
                          <ProductImage src={product.image_url} name={product.name} />
                        </div>

                        {/* Body */}
                        <div className="p-4 flex-1 flex flex-col gap-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="font-display text-sm font-bold text-white truncate">
                                {product.name}
                              </h3>

                              {/* Unboxed metadata with typographic separators */}
                              <div className="flex items-center gap-1.5 text-[11.5px] text-[#b89fa5] mt-1 flex-wrap">
                                <span
                                  className={
                                    product.is_active
                                      ? 'text-[#2bf29a] font-semibold'
                                      : 'text-[#83686e] font-semibold'
                                  }
                                >
                                  {product.is_active ? 'Visible' : 'Hidden'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={`tabular-nums ${
                                    outOfStock ? 'text-[#ff4d6d] font-semibold' : ''
                                  }`}
                                >
                                  {isUnlimitedStock
                                    ? 'Unlimited'
                                    : outOfStock
                                      ? 'Out of stock'
                                      : `${product.stock} in stock`}
                                </span>
                                {hasDigital && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1 text-[#d4c2c7]">
                                      <Zap className="w-3 h-3 text-[#ffb834]" />
                                      Digital
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="font-display text-base font-extrabold tabular-nums text-white shrink-0">
                              {formatCurrency(product.price)}
                            </div>
                          </div>

                          {product.description && (
                            <p className="text-xs text-[#83686e] line-clamp-2 leading-relaxed">
                              {product.description}
                            </p>
                          )}

                          {/* Footer Actions */}
                          <div className="flex items-center justify-between gap-2 pt-3 mt-auto border-t border-white/[0.07]">
                            <button
                              type="button"
                              disabled={isToggling}
                              onClick={() => handleToggleProductActive(product)}
                              className="h-9 flex items-center gap-2 text-xs font-semibold text-[#d4c2c7] hover:text-white cursor-pointer disabled:opacity-50"
                            >
                              <div
                                className={`w-9 h-5 rounded-full p-0.5 transition-colors ${
                                  product.is_active ? 'bg-[#2bf29a]' : 'bg-white/15'
                                }`}
                              >
                                <div
                                  className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                    product.is_active ? 'translate-x-4' : 'translate-x-0'
                                  }`}
                                />
                              </div>
                              <span>{product.is_active ? 'On' : 'Off'}</span>
                            </button>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditProductModal(product)}
                                className="h-9 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-bold text-white inline-flex items-center gap-1.5 transition cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-[#5b8dff]" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProduct(product)}
                                className="h-9 w-9 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-[#ff4d6d] grid place-items-center transition cursor-pointer"
                                aria-label={`Delete ${product.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              {/* Filter & Search Toolbar */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0">
                  {(['all', 'paid', 'pending', 'expired', 'cancelled'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`h-9 px-3.5 rounded-xl text-xs font-semibold capitalize transition cursor-pointer whitespace-nowrap shrink-0 ${
                        orderStatusFilter === st
                          ? 'bg-rose-500/20 text-white border border-rose-500/40'
                          : 'bg-[#0e0306] text-[#b89fa5] hover:text-white border border-white/[0.08]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-56">
                    <Search className="w-4 h-4 text-[#83686e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Order ID or customer..."
                      className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#0e0306] border border-white/[0.08] text-white text-xs placeholder:text-[#83686e] outline-none focus:border-[#ff1e4b]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => refreshOrdersOnly(false)}
                    disabled={isRefreshingOrders}
                    className="h-9 px-3.5 rounded-xl bg-[#0e0306] hover:bg-white/[0.06] border border-white/[0.08] text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isRefreshingOrders ? 'animate-spin' : ''}`}
                    />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="rounded-2xl bg-[#0e0306] border border-white/[0.08] py-14 px-6 text-center space-y-2">
                  <ShoppingBag className="w-9 h-9 text-[#ff4d6d]/60 mx-auto" />
                  <div className="font-display text-sm font-bold text-white">No store orders</div>
                  <p className="text-xs text-[#b89fa5]">
                    Share your store link or QR code to start receiving orders.
                  </p>
                </div>
              ) : (
                <>
                  {/* Native Mobile Order List */}
                  <div className="md:hidden rounded-2xl bg-[#0e0306] border border-white/[0.08] divide-y divide-white/[0.07] overflow-hidden">
                    {filteredOrders.map((order) => {
                      const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
                      const StatusIcon = meta.Icon;
                      const itemCount = (order.items || []).reduce(
                        (acc, it) => acc + Number(it.qty || 1),
                        0
                      );

                      return (
                        <button
                          key={order.order_code}
                          type="button"
                          onClick={() => openOrderDrawer(order)}
                          className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] active:bg-white/[0.05] transition cursor-pointer"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-white">
                                {order.order_code}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-semibold ${meta.textClass}`}
                              >
                                <StatusIcon className="w-3 h-3" />
                                {meta.label}
                              </span>
                            </div>
                            <div className="text-xs text-[#d4c2c7] truncate">
                              {order.customer_name || 'Customer'} · {itemCount}{' '}
                              {itemCount === 1 ? 'item' : 'items'}
                            </div>
                            <div className="text-[11px] text-[#83686e] tabular-nums">
                              {formatDateTime(order.created_at)}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="text-right">
                              <div className="font-display text-sm font-extrabold text-white tabular-nums">
                                {formatCurrency(order.total)}
                              </div>
                              <div className="text-[11px] text-[#83686e] capitalize">
                                {order.fulfilment || 'new'}
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#83686e]" />
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block rounded-2xl bg-[#0e0306] border border-white/[0.08] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-white/[0.08] text-[11px] font-semibold text-[#83686e]">
                            <th className="py-3.5 px-4">Order</th>
                            <th className="py-3.5 px-4">Customer</th>
                            <th className="py-3.5 px-4">Items</th>
                            <th className="py-3.5 px-4 text-right">Total</th>
                            <th className="py-3.5 px-4">Payment</th>
                            <th className="py-3.5 px-4">Fulfilment</th>
                            <th className="py-3.5 px-4 text-right">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06] text-xs">
                          {filteredOrders.map((order) => {
                            const meta =
                              ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
                            const StatusIcon = meta.Icon;
                            const itemCount = (order.items || []).reduce(
                              (acc, it) => acc + Number(it.qty || 1),
                              0
                            );

                            return (
                              <tr
                                key={order.order_code}
                                onClick={() => openOrderDrawer(order)}
                                className="hover:bg-white/[0.03] cursor-pointer transition-colors"
                              >
                                <td className="py-3 px-4 font-mono font-semibold text-white whitespace-nowrap">
                                  {order.order_code}
                                </td>
                                <td className="py-3 px-4">
                                  <div className="font-semibold text-white">
                                    {order.customer_name || 'Customer'}
                                  </div>
                                  <div className="text-[11px] text-[#83686e] font-mono tabular-nums">
                                    {order.customer_phone}
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-[#d4c2c7] tabular-nums">
                                  {itemCount} {itemCount === 1 ? 'item' : 'items'}
                                </td>
                                <td className="py-3 px-4 text-right font-display font-bold tabular-nums text-white whitespace-nowrap">
                                  {formatCurrency(order.total)}
                                </td>
                                <td className="py-3 px-4">
                                  <span
                                    className={`inline-flex items-center gap-1.5 font-semibold ${meta.textClass}`}
                                  >
                                    <StatusIcon className="w-3.5 h-3.5" />
                                    {meta.label}
                                  </span>
                                </td>
                                <td
                                  className="py-3 px-4"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {order.status === 'paid' ? (
                                    <select
                                      value={order.fulfilment || 'new'}
                                      disabled={updatingOrderCode === order.order_code}
                                      onChange={(e) =>
                                        handleQuickFulfilmentChange(
                                          order,
                                          e.target.value as StoreFulfilmentStatus
                                        )
                                      }
                                      className="h-8 px-2.5 rounded-lg bg-[#070102] border border-white/15 text-xs font-semibold text-white outline-none focus:border-[#ff1e4b] cursor-pointer disabled:opacity-50"
                                    >
                                      {FULFILMENT_OPTIONS.map((opt) => (
                                        <option
                                          key={opt.value}
                                          value={opt.value}
                                          className="bg-[#120306]"
                                        >
                                          {opt.label}
                                        </option>
                                      ))}
                                    </select>
                                  ) : (
                                    <span className="text-[#83686e] capitalize">
                                      {order.fulfilment || '—'}
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right text-[11px] text-[#b89fa5] whitespace-nowrap tabular-nums">
                                  {formatDateTime(order.created_at)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 3: SETTINGS */}
          {activeTab === 'settings' && (
            <form
              onSubmit={handleSaveStore}
              className="max-w-3xl rounded-2xl bg-[#0e0306] border border-white/[0.08] p-5 sm:p-6 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
                <div className="flex items-center gap-3.5">
                  <StoreThumbnail
                    src={storeLogoUrl}
                    alt={storeName || store.name}
                    fallbackText={((storeName || store.name)[0] || 'S').toUpperCase()}
                    className="w-11 h-11 rounded-xl shrink-0"
                  />
                  <div>
                    <h2 className="font-display text-base font-bold text-white">
                      Storefront Settings
                    </h2>
                    <p className="text-xs text-[#b89fa5] mt-0.5">
                      Manage store identity, public link, and availability
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStoreActive(!storeActive)}
                  className="h-10 px-3.5 rounded-xl bg-[#070102] border border-white/[0.08] flex items-center gap-2.5 text-xs font-bold text-white cursor-pointer self-start sm:self-auto"
                >
                  <div
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors ${
                      storeActive ? 'bg-[#2bf29a]' : 'bg-white/15'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        storeActive ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </div>
                  <span>{storeActive ? 'Store Active' : 'Store Paused'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#e8d8dc]">
                    Store Name <span className="text-[#ff1e4b]">*</span>
                  </label>
                  <input
                    type="text"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#070102] border border-white/[0.1] text-white text-sm font-medium focus:border-[#ff1e4b] focus:outline-none transition"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#e8d8dc]">URL Slug</label>
                  <div className="flex items-center h-11 rounded-xl bg-[#070102] border border-white/[0.1] focus-within:border-[#ff1e4b] overflow-hidden transition">
                    <span className="pl-3.5 pr-1 text-xs font-mono text-[#83686e] select-none shrink-0">
                      /store/
                    </span>
                    <input
                      type="text"
                      value={storeSlug}
                      onChange={(e) => {
                        setSlugError(null);
                        setStoreSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                      }}
                      maxLength={40}
                      className="w-full h-full pr-3 bg-transparent text-white text-xs font-mono focus:outline-none"
                    />
                  </div>
                  {slugError && (
                    <p className="text-[11px] font-semibold text-rose-400">{slugError}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#e8d8dc]">Description</label>
                <textarea
                  rows={3}
                  value={storeDescription}
                  onChange={(e) => setStoreDescription(e.target.value)}
                  placeholder="Describe your products or delivery terms..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#070102] border border-white/[0.1] text-white text-sm focus:border-[#ff1e4b] focus:outline-none resize-none transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#e8d8dc]">Logo URL</label>
                  <input
                    type="url"
                    value={storeLogoUrl}
                    onChange={(e) => setStoreLogoUrl(e.target.value)}
                    placeholder="https://.../logo.png"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#070102] border border-white/[0.1] text-white text-xs font-mono focus:border-[#ff1e4b] focus:outline-none transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#e8d8dc]">Support Phone</label>
                  <input
                    type="tel"
                    value={storePhone}
                    onChange={(e) => setStorePhone(e.target.value)}
                    placeholder="+91 9876543210"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#070102] border border-white/[0.1] text-white text-sm focus:border-[#ff1e4b] focus:outline-none transition"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingStore}
                  className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] text-white text-xs font-bold shadow-[0_8px_22px_rgba(255,30,75,0.3)] hover:brightness-110 active:scale-[0.98] transition inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSavingStore ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>{isSavingStore ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          )}
        </>
      )}

      {/* QR Code Modal */}
      <AnimatePresence>
        {isQrModalOpen && store && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={OVERLAY_TRANSITION}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setIsQrModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={OVERLAY_TRANSITION}
              className="w-full max-w-sm rounded-2xl bg-[#0e0306] border border-rose-500/25 p-6 text-center space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-white truncate">
                  {store.name} QR
                </h3>
                <button
                  type="button"
                  onClick={() => setIsQrModalOpen(false)}
                  className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] grid place-items-center text-[#b89fa5] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                ref={qrCanvasRef}
                className="mx-auto w-fit p-4 rounded-2xl bg-white shadow-inner"
              >
                <QRCodeCanvas value={publicStoreUrl} size={196} level="M" />
              </div>

              <p className="text-xs font-mono text-[#d4c2c7] break-all">{publicStoreUrl}</p>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="flex-1 h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Link</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="flex-1 h-10 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download QR</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add / Edit Product Modal */}
      <AnimatePresence>
        {isProductModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={OVERLAY_TRANSITION}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setIsProductModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={OVERLAY_TRANSITION}
              className="w-full max-w-[500px] rounded-2xl bg-[#0e0306] border border-rose-500/25 shadow-2xl overflow-hidden text-white"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
                <h3 className="font-display text-base font-bold text-white">
                  {editingProduct ? 'Edit Product' : 'Add Product'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] grid place-items-center text-[#b89fa5] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={handleSaveProduct}
                className="p-5 space-y-4 max-h-[82vh] overflow-y-auto"
              >
                {prodFormError && (
                  <div className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/35 text-xs font-semibold text-rose-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{prodFormError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#e8d8dc]">
                    Product Name <span className="text-[#ff1e4b]">*</span>
                  </label>
                  <input
                    type="text"
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="e.g. Premium UI Kit"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#070102] border border-white/[0.1] text-white text-sm font-medium focus:border-[#ff1e4b] focus:outline-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <label className="block text-xs font-bold text-[#e8d8dc]">
                        Price (₹) <span className="text-[#ff1e4b]">*</span>
                      </label>
                      {maxAmountLimit !== null && (
                        <span className="text-[10.5px] text-[#83686e] font-semibold tabular-nums">
                          Max ₹{maxAmountLimit.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={prodPrice}
                      onChange={(e) => setProdPrice(e.target.value)}
                      placeholder="199"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#070102] border border-white/[0.1] text-white text-sm font-mono font-bold focus:border-[#ff1e4b] focus:outline-none"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#e8d8dc]">
                      Stock (Optional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={prodStock}
                      onChange={(e) => setProdStock(e.target.value)}
                      placeholder="Unlimited"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#070102] border border-white/[0.1] text-white text-sm font-mono focus:border-[#ff1e4b] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#e8d8dc]">
                    Image URL (Optional)
                  </label>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="url"
                      value={prodImageUrl}
                      onChange={(e) => setProdImageUrl(e.target.value)}
                      placeholder="https://.../product.jpg"
                      className="flex-1 h-11 px-3.5 rounded-xl bg-[#070102] border border-white/[0.1] text-white text-xs font-mono focus:border-[#ff1e4b] focus:outline-none"
                    />
                    {prodImageUrl.trim() && (
                      <div className="w-11 h-11 rounded-xl overflow-hidden border border-white/10 shrink-0">
                        <ProductImage src={prodImageUrl.trim()} name={prodName || 'Product'} />
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#e8d8dc]">
                    Description (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={prodDescription}
                    onChange={(e) => setProdDescription(e.target.value)}
                    placeholder="Key details about this product..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#070102] border border-white/[0.1] text-white text-sm focus:border-[#ff1e4b] focus:outline-none resize-none"
                  />
                </div>

                {/* Digital Delivery */}
                <div className="pt-3 border-t border-white/[0.08] space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <Zap className="w-3.5 h-3.5 text-[#ffb834]" />
                    <span>Instant Digital Delivery (Optional)</span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#b89fa5]">
                      Delivery link (unlocked after payment)
                    </label>
                    <input
                      type="url"
                      value={prodDeliveryLink}
                      onChange={(e) => {
                        setProdDeliveryLink(e.target.value);
                        if (prodFormError) setProdFormError(null);
                      }}
                      placeholder="https://drive.google.com/... or https://t.me/+..."
                      className="w-full h-10 px-3.5 rounded-xl bg-[#070102] border border-white/[0.1] text-white text-xs font-mono focus:border-[#ff1e4b] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-medium text-[#b89fa5]">
                        Delivery note (optional)
                      </label>
                      <span className="text-[11px] font-mono text-[#83686e] tabular-nums">
                        {prodDeliveryNote.length}/500
                      </span>
                    </div>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={prodDeliveryNote}
                      onChange={(e) => setProdDeliveryNote(e.target.value)}
                      placeholder="License key, password, or instructions..."
                      className="w-full px-3.5 py-2 rounded-xl bg-[#070102] border border-white/[0.1] text-white text-xs focus:border-[#ff1e4b] focus:outline-none resize-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setProdActive(!prodActive)}
                    className="h-10 flex items-center gap-2.5 text-xs font-bold text-[#d4c2c7] cursor-pointer"
                  >
                    <div
                      className={`w-9 h-5 rounded-full p-0.5 transition-colors ${
                        prodActive ? 'bg-[#2bf29a]' : 'bg-white/15'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                          prodActive ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </div>
                    <span>Visible in store</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsProductModalOpen(false)}
                      className="h-10 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingProduct}
                      className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isSavingProduct && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{editingProduct ? 'Save Product' : 'Add Product'}</span>
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Product Confirm Modal */}
      <AnimatePresence>
        {confirmDeleteProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={OVERLAY_TRANSITION}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setConfirmDeleteProduct(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={OVERLAY_TRANSITION}
              className="w-full max-w-sm rounded-2xl bg-[#0e0306] border border-rose-500/25 p-6 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display text-base font-bold text-white">Delete product?</h3>
              <p className="text-xs text-[#d4c2c7] leading-relaxed">
                Remove <strong className="text-white">{confirmDeleteProduct.name}</strong> from your
                store catalog? This action cannot be undone.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={Boolean(deletingProductId)}
                  onClick={() => setConfirmDeleteProduct(null)}
                  className="h-10 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-bold text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={Boolean(deletingProductId)}
                  onClick={handleConfirmDeleteProduct}
                  className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {deletingProductId && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Delete</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Order Detail Slide-Over Drawer */}
      <AnimatePresence>
        {selectedOrder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={OVERLAY_TRANSITION}
            className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
            onClick={() => setSelectedOrder(null)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md h-full bg-[#0e0306] border-l border-rose-500/20 flex flex-col shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-[#83686e]">Order Details</div>
                  <div className="font-mono text-sm font-bold text-white mt-0.5">
                    {selectedOrder.order_code}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] grid place-items-center text-[#b89fa5] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
                {/* Payment Status Header */}
                <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    {selectedOrder.status === 'paid' ? (
                      <CheckCircle2 className="w-4 h-4 text-[#2bf29a]" />
                    ) : selectedOrder.status === 'pending' ? (
                      <Clock className="w-4 h-4 text-[#ffb834]" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[#ff4d6d]" />
                    )}
                    <span className="font-bold text-white capitalize">
                      Payment {selectedOrder.status}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#b89fa5] tabular-nums">
                    {selectedOrder.paid_at
                      ? `Paid ${formatDateTime(selectedOrder.paid_at)}`
                      : formatDateTime(selectedOrder.created_at)}
                  </span>
                </div>

                {/* Customer */}
                <div className="space-y-2 pb-4 border-b border-white/[0.08]">
                  <div className="text-[11px] font-semibold text-[#83686e]">Customer</div>
                  <div className="font-display font-bold text-sm text-white">
                    {selectedOrder.customer_name}
                  </div>
                  <div className="flex items-center gap-2 text-[#d4c2c7] font-mono tabular-nums">
                    <Phone className="w-3.5 h-3.5 text-[#83686e]" />
                    <span>{selectedOrder.customer_phone}</span>
                  </div>
                  {selectedOrder.customer_email && (
                    <div className="flex items-center gap-2 text-[#d4c2c7]">
                      <Mail className="w-3.5 h-3.5 text-[#83686e]" />
                      <span>{selectedOrder.customer_email}</span>
                    </div>
                  )}
                  {selectedOrder.address && (
                    <div className="flex items-start gap-2 text-[#d4c2c7]">
                      <MapPin className="w-3.5 h-3.5 text-[#83686e] shrink-0 mt-0.5" />
                      <span>{selectedOrder.address}</span>
                    </div>
                  )}
                </div>

                {/* Items */}
                <div className="space-y-2 pb-4 border-b border-white/[0.08]">
                  <div className="text-[11px] font-semibold text-[#83686e]">Items</div>
                  <div className="divide-y divide-white/[0.06]">
                    {(selectedOrder.items || []).map((item, idx) => (
                      <div
                        key={`${item.name}-${idx}`}
                        className="py-2 flex items-center justify-between gap-2"
                      >
                        <div className="text-white font-medium">
                          {item.name}{' '}
                          <span className="text-[#83686e] font-mono">× {item.qty}</span>
                        </div>
                        <div className="font-mono font-semibold text-[#d4c2c7] tabular-nums">
                          {formatCurrency(Number(item.price) * Number(item.qty || 1))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between font-display font-bold text-sm text-white">
                    <span>Total</span>
                    <span className="tabular-nums text-[#2bf29a]">
                      {formatCurrency(selectedOrder.total)}
                    </span>
                  </div>
                </div>

                {/* Digital Deliveries */}
                {selectedOrder.status === 'paid' &&
                  selectedOrder.deliveries &&
                  selectedOrder.deliveries.length > 0 && (
                    <div className="space-y-3 pb-4 border-b border-white/[0.08]">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-white">
                          <Zap className="w-3.5 h-3.5 text-[#ffb834]" />
                          <span>Delivered Digital Links</span>
                        </div>
                        <span className="text-[11px] font-semibold text-[#2bf29a]">Unlocked</span>
                      </div>

                      <div className="space-y-2.5">
                        {selectedOrder.deliveries.map((del, idx) => {
                          const safeLink = /^https?:\/\//i.test(del.link || '') ? del.link : '';
                          const linkKey = `link-${idx}`;
                          const noteKey = `note-${idx}`;
                          return (
                            <div
                              key={`${del.product_id || del.name}-${idx}`}
                              className="p-3 rounded-xl bg-[#070102] border border-white/[0.08] space-y-2"
                            >
                              <div className="font-semibold text-white text-xs">{del.name}</div>

                              {del.link && (
                                <div className="flex items-center gap-1.5">
                                  <div className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/[0.08] font-mono text-[11px] text-[#e5d2d6] truncate select-all flex items-center gap-1.5">
                                    <Link2 className="w-3 h-3 text-[#a78bfa] shrink-0" />
                                    <span className="truncate">{del.link}</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyText(del.link, linkKey, 'Delivery link copied.')
                                    }
                                    className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
                                  >
                                    {copiedDeliveryKey === linkKey ? (
                                      <Check className="w-3 h-3 text-[#2bf29a]" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                    <span>
                                      {copiedDeliveryKey === linkKey ? 'Copied' : 'Copy'}
                                    </span>
                                  </button>
                                  {safeLink && (
                                    <a
                                      href={safeLink}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/15 text-white grid place-items-center shrink-0"
                                      title="Open delivery link"
                                    >
                                      <ExternalLink className="w-3 h-3 text-[#5b8dff]" />
                                    </a>
                                  )}
                                </div>
                              )}

                              {del.note && (
                                <div className="p-2 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-start justify-between gap-2">
                                  <p className="text-[11px] text-[#d4c2c7] whitespace-pre-line select-all flex-1">
                                    {del.note}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyText(
                                        del.note || '',
                                        noteKey,
                                        'Delivery note copied.'
                                      )
                                    }
                                    className="px-2 py-1 rounded-md bg-white/10 hover:bg-white/15 text-[10px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
                                  >
                                    {copiedDeliveryKey === noteKey ? (
                                      <Check className="w-2.5 h-2.5 text-[#2bf29a]" />
                                    ) : (
                                      <Copy className="w-2.5 h-2.5" />
                                    )}
                                    <span>
                                      {copiedDeliveryKey === noteKey ? 'Copied' : 'Copy'}
                                    </span>
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                {/* Fulfilment update for paid orders */}
                {selectedOrder.status === 'paid' && (
                  <div className="space-y-3">
                    <div className="text-[11px] font-semibold text-[#83686e]">
                      Fulfilment &amp; Note
                    </div>
                    <select
                      value={drawerFulfilment}
                      onChange={(e) =>
                        setDrawerFulfilment(e.target.value as StoreFulfilmentStatus)
                      }
                      className="w-full h-10 px-3 rounded-xl bg-[#070102] border border-white/15 text-xs font-semibold text-white outline-none focus:border-[#ff1e4b]"
                    >
                      {FULFILMENT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value} className="bg-[#120306]">
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <textarea
                      rows={2}
                      value={drawerNote}
                      onChange={(e) => setDrawerNote(e.target.value)}
                      placeholder="Optional tracking ID or fulfilment note..."
                      className="w-full px-3 py-2 rounded-xl bg-[#070102] border border-white/15 text-xs text-white focus:border-[#ff1e4b] focus:outline-none resize-none"
                    />

                    <button
                      type="button"
                      disabled={isSavingOrder}
                      onClick={handleSaveOrderDrawer}
                      className="w-full h-10 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isSavingOrder && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Update Order</span>
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
