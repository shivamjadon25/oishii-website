import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  addAddress as apiAddAddress,
  deleteAddress as apiDeleteAddress,
  fetchMe,
  fetchMenu,
  fetchMyOrders,
  getAuthToken,
  setAuthToken,
  updateAddress as apiUpdateAddress,
  updateMe as apiUpdateMe,
} from '../lib/api';
import { getSocket } from '../lib/socket';

const StoreContext = createContext(null);

const CART_KEY = 'oishii_cart_v1';
const ACTIVE_STATUSES = new Set(['pending', 'accepted', 'preparing', 'out_for_delivery']);

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }) {
  const [token, setToken] = useState(() => getAuthToken());
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(getAuthToken()));

  const [dishes, setDishes] = useState([]);
  const [settings, setSettings] = useState(null);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState('');

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [cart, setCart] = useState(() => readStorage(CART_KEY, []));

  const loadMenu = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setMenuLoading(true);
    setMenuError('');
    try {
      const data = await fetchMenu();
      setDishes(data.dishes || []);
      setSettings(data.settings || null);
    } catch (err) {
      if (!silent) {
        setMenuError(err.message || 'Could not load the menu right now.');
      }
    } finally {
      if (!silent) setMenuLoading(false);
    }
  }, []);

  const loadOrders = useCallback(
    async ({ silent = false } = {}) => {
      if (!getAuthToken()) {
        setOrders([]);
        return;
      }
      if (!silent) setOrdersLoading(true);
      try {
        const data = await fetchMyOrders();
        if (Array.isArray(data)) {
          setOrders(data);
        }
      } catch (err) {
        if (err.status === 401) {
          setAuthToken('');
          setToken('');
          setUser(null);
          setOrders([]);
        }
      } finally {
        if (!silent) setOrdersLoading(false);
      }
    },
    []
  );

  const hydrateSession = useCallback(async () => {
    const currentToken = getAuthToken();
    if (!currentToken) {
      setUser(null);
      setOrders([]);
      setAuthLoading(false);
      return;
    }
    try {
      const { customer } = await fetchMe();
      setUser(customer);
      setToken(currentToken);
      await loadOrders({ silent: true });
    } catch (err) {
      if (err.status === 401) {
        setAuthToken('');
        setToken('');
        setUser(null);
        setOrders([]);
      }
    } finally {
      setAuthLoading(false);
    }
  }, [loadOrders]);

  useEffect(() => {
    loadMenu();
    hydrateSession();
  }, [loadMenu, hydrateSession]);

  // Real-time Socket.io sync + automatic reconnect re-fetch
  useEffect(() => {
    const socket = getSocket();

    const joinCustomerRoom = () => {
      const currentToken = getAuthToken();
      if (currentToken) {
        socket.emit('join:customer', currentToken);
      }
    };

    const onConnect = () => {
      joinCustomerRoom();
      loadMenu({ silent: true });
      if (getAuthToken()) {
        loadOrders({ silent: true });
      }
    };

    const onMenuUpdated = (updatedDishes) => {
      if (Array.isArray(updatedDishes)) {
        setDishes(updatedDishes);
      }
    };

    const onSettingsUpdated = (updatedSettings) => {
      if (updatedSettings && typeof updatedSettings === 'object') {
        setSettings(updatedSettings);
      }
    };

    const onCustomerOrderUpdated = (updatedOrder) => {
      if (!updatedOrder?.id) return;
      setOrders((prev) => {
        const idx = prev.findIndex((o) => o.id === updatedOrder.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = updatedOrder;
          return next;
        }
        return [updatedOrder, ...prev];
      });
    };

    joinCustomerRoom();
    socket.on('connect', onConnect);
    socket.on('menu:updated', onMenuUpdated);
    socket.on('settings:public:updated', onSettingsUpdated);
    socket.on('customer:order:updated', onCustomerOrderUpdated);

    return () => {
      const currentToken = getAuthToken();
      if (currentToken) socket.emit('leave:customer', currentToken);
      socket.off('connect', onConnect);
      socket.off('menu:updated', onMenuUpdated);
      socket.off('settings:public:updated', onSettingsUpdated);
      socket.off('customer:order:updated', onCustomerOrderUpdated);
    };
  }, [token, loadMenu, loadOrders]);

  // Automatic background refresh on tab focus / visibility + gentle 15s heartbeat
  useEffect(() => {
    const syncNow = () => {
      if (document.visibilityState === 'visible') {
        loadMenu({ silent: true });
        if (getAuthToken()) {
          loadOrders({ silent: true });
        }
      }
    };
    window.addEventListener('focus', syncNow);
    document.addEventListener('visibilitychange', syncNow);
    const interval = window.setInterval(syncNow, 15000);
    return () => {
      window.removeEventListener('focus', syncNow);
      document.removeEventListener('visibilitychange', syncNow);
      window.clearInterval(interval);
    };
  }, [loadMenu, loadOrders]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  const completeSignIn = useCallback(
    (newToken, customer) => {
      setAuthToken(newToken);
      setToken(newToken);
      setUser(customer);
      setAuthLoading(false);
      loadOrders({ silent: false });
    },
    [loadOrders]
  );

  const signOut = useCallback(() => {
    const currentToken = getAuthToken();
    if (currentToken) {
      getSocket().emit('leave:customer', currentToken);
    }
    setAuthToken('');
    setToken('');
    setUser(null);
    setOrders([]);
  }, []);

  const saveProfile = useCallback(async (payload) => {
    const { customer } = await apiUpdateMe(payload);
    setUser(customer);
    return customer;
  }, []);

  const createAddress = useCallback(async (payload) => {
    const { customer, address } = await apiAddAddress(payload);
    setUser(customer);
    return address;
  }, []);

  const editAddress = useCallback(async (addressId, payload) => {
    const { customer } = await apiUpdateAddress(addressId, payload);
    setUser(customer);
    return customer;
  }, []);

  const removeAddress = useCallback(async (addressId) => {
    const { customer } = await apiDeleteAddress(addressId);
    setUser(customer);
    return customer;
  }, []);

  const addToCart = useCallback((dish, qty = 1, notes = '') => {
    if (!dish?.inStock) return;
    const cleanNotes = notes.trim();
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (item) => item.dishId === dish.id && (item.notes || '') === cleanNotes
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          qty: next[existingIdx].qty + qty,
          unitPrice: dish.sellingPrice,
          name: dish.name,
          image: dish.image,
        };
        return next;
      }
      return [
        ...prev,
        {
          dishId: dish.id,
          name: dish.name,
          image: dish.image,
          dietType: dish.dietType,
          unitPrice: dish.sellingPrice,
          qty,
          notes: cleanNotes,
        },
      ];
    });
  }, []);

  const updateCartItemQty = useCallback((dishId, notes = '', delta) => {
    const cleanNotes = notes || '';
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.dishId === dishId && (item.notes || '') === cleanNotes) {
            return { ...item, qty: item.qty + delta };
          }
          return item;
        })
        .filter((item) => item.qty > 0)
    );
  }, []);

  const removeCartItem = useCallback((dishId, notes = '') => {
    const cleanNotes = notes || '';
    setCart((prev) =>
      prev.filter((item) => !(item.dishId === dishId && (item.notes || '') === cleanNotes))
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const dishMap = useMemo(() => new Map(dishes.map((d) => [d.id, d])), [dishes]);

  const reorderFromOrder = useCallback(
    (order) => {
      if (!order?.items?.length) return { added: 0, skipped: 0 };
      let added = 0;
      let skipped = 0;
      for (const item of order.items) {
        const liveDish = dishMap.get(item.dishId);
        if (liveDish && liveDish.inStock) {
          addToCart(liveDish, item.qty || 1, item.notes || '');
          added += 1;
        } else {
          skipped += 1;
        }
      }
      return { added, skipped };
    },
    [dishMap, addToCart]
  );

  const upsertOrderLocal = useCallback((order) => {
    if (!order?.id) return;
    setOrders((prev) => {
      const idx = prev.findIndex((o) => o.id === order.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = order;
        return next;
      }
      return [order, ...prev];
    });
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0),
    [cart]
  );

  const getDishQtyInCart = useCallback(
    (dishId) =>
      cart
        .filter((item) => item.dishId === dishId)
        .reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const activeOrder = useMemo(
    () => orders.find((o) => ACTIVE_STATUSES.has(o.status)) || null,
    [orders]
  );

  const value = {
    isAuthenticated: Boolean(token && user),
    authLoading,
    user,
    completeSignIn,
    signOut,
    saveProfile,
    createAddress,
    editAddress,
    removeAddress,
    dishes,
    dishMap,
    settings,
    isOpenNow: settings ? settings.isOpenNow : true,
    menuLoading,
    menuError,
    reloadMenu: () => loadMenu({ silent: false }),
    orders,
    ordersLoading,
    activeOrder,
    reloadOrders: () => loadOrders({ silent: false }),
    upsertOrderLocal,
    reorderFromOrder,
    cart,
    cartCount,
    cartSubtotal,
    addToCart,
    updateCartItemQty,
    removeCartItem,
    clearCart,
    getDishQtyInCart,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
