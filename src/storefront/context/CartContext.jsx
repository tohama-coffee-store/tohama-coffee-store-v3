import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CART_STORAGE_KEY,
  addItemToCart,
  getCartTotals,
  loadCartFromStorage,
  removeCartItem,
  saveCartToStorage,
  updateCartItemQuantity,
} from '@services/cart/cartLogic';

const CartContext = createContext(null);

/**
 * مزود حالة السلة المشترك على مستوى واجهة المتجر
 * يتزامن تلقائيًا مع localStorage ويبقي العداد محدّثًا في جميع الصفحات.
 */
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => loadCartFromStorage());
  const itemsRef = useRef(items);
  const shouldPersistRef = useRef(false);

  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    itemsRef.current = items;
    if (!shouldPersistRef.current) {
      return;
    }
    shouldPersistRef.current = false;
    saveCartToStorage(items);
  }, [items]);

  // مزامنة السلة بين التبويبات إذا تغيرت في نافذة أخرى
  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === CART_STORAGE_KEY || event.key === null) {
        const synced = loadCartFromStorage();
        shouldPersistRef.current = false;
        itemsRef.current = synced;
        setItems(synced);
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // إخفاء رسالة التنبيه تلقائيًا بعد 5.5 ثوانٍ مع إمكانية إغلاقها يدويًا
  useEffect(() => {
    if (!feedback || feedback.persistent) return undefined;
    const timer = window.setTimeout(() => {
      setFeedback(null);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const showFeedback = useCallback((type, text, meta = {}) => {
    if (!text) return;
    setFeedback({
      id: Date.now(),
      type,
      text,
      source: meta.source || 'global',
      productId: meta.productId ? String(meta.productId) : null,
      pathname: meta.pathname || null,
      persistent: Boolean(meta.persistent),
    });
  }, []);

  const clearFeedback = useCallback(() => {
    setFeedback(null);
  }, []);

  const addToCart = useCallback(
    (product, variant = null, quantity = 1, feedbackMeta = {}) => {
      const result = addItemToCart(itemsRef.current, product, variant, quantity);
      shouldPersistRef.current = result.items !== itemsRef.current;
      itemsRef.current = result.items;
      setItems(result.items);
      if (result.message) {
        showFeedback(result.status || 'success', result.message, {
          productId: product?.id,
          ...feedbackMeta,
        });
      }
      return result;
    },
    [showFeedback]
  );

  const updateQuantity = useCallback(
    (cartKey, nextQuantity) => {
      const result = updateCartItemQuantity(itemsRef.current, cartKey, nextQuantity);
      shouldPersistRef.current = result.items !== itemsRef.current;
      itemsRef.current = result.items;
      setItems(result.items);
      if (result.message) {
        showFeedback(result.status || 'success', result.message);
      }
      return result;
    },
    [showFeedback]
  );

  const removeItem = useCallback(
    (cartKey) => {
      const { items: nextItems, removedItem } = removeCartItem(itemsRef.current, cartKey);
      shouldPersistRef.current = nextItems !== itemsRef.current;
      itemsRef.current = nextItems;
      setItems(nextItems);
      if (removedItem) {
        showFeedback('success', `تم حذف "${removedItem.name}" من سلة المشتريات.`);
      }
    },
    [showFeedback]
  );

  const clearCart = useCallback(() => {
    shouldPersistRef.current = itemsRef.current.length > 0;
    itemsRef.current = [];
    setItems([]);
    showFeedback('success', 'تم إفراغ سلة المشتريات.');
  }, [showFeedback]);

  const totals = useMemo(() => getCartTotals(items), [items]);

  const value = useMemo(
    () => ({
      items,
      totalItems: totals.totalItems,
      uniqueItemsCount: totals.uniqueItemsCount,
      subtotal: totals.subtotal,
      totalSavings: totals.totalSavings,
      feedback,
      clearFeedback,
      addToCart,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      totals,
      feedback,
      clearFeedback,
      addToCart,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
