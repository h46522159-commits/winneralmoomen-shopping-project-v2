import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  SafeAreaView,
  StatusBar,
  Animated,
  Alert,
  I18nManager,
} from 'react-native';

// تفعيل اتجاه RTL تلقائياً للهواتف العربية
if (!I18nManager.isRTL) {
  try {
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(true);
  } catch (_) {}
}

// تحميل اختياري آمن لمنتقي الصور والتخزين الدائم
let ImagePicker = null;
try {
  ImagePicker = require('expo-image-picker');
} catch (_) {
  ImagePicker = null;
}

let AsyncStorage = null;
try {
  AsyncStorage = require('@react-native-async-storage/async-storage').default;
} catch (_) {
  AsyncStorage = null;
}

const STORAGE_KEY_DB_CONFIG = 'almoomen_db_config_v1';
const STORAGE_KEY_ADMIN_UNLOCKED = 'almoomen_admin_session_v1';
const STORAGE_KEY_STORE_ACTIVE = 'almoomen_store_active_v1';
const STORAGE_KEY_CART = 'almoomen_cart_v1';
const STORAGE_KEY_FAVORITES = 'almoomen_favorites_v1';
const STORAGE_KEY_ORDERS = 'almoomen_orders_v1';
const STORAGE_KEY_WALLET = 'almoomen_wallet_v1';

const isValidBannerUri = (uri) => {
  if (!uri || typeof uri !== 'string') return false;
  const trimmed = uri.trim();
  return /^(https?:\/\/|file:\/\/|content:\/\/|data:image\/)/i.test(trimmed);
};

const mergeRemoteWithLocal = (remoteList, localList) => {
  if (!Array.isArray(remoteList) || remoteList.length === 0) {
    return localList;
  }
  const remoteIds = new Set(remoteList.map((item) => item?.id).filter(Boolean));
  const localOnly = (localList || []).filter(
    (item) => item?.id && !remoteIds.has(item.id)
  );
  return [...localOnly, ...remoteList];
};

const NEON_THEME = {
  bgPrimary: '#090314',
  bgSecondary: '#130726',
  cardBg: 'rgba(26, 10, 48, 0.92)',
  cardBorder: 'rgba(217, 70, 239, 0.35)',
  purple: '#9333EA',
  purpleBright: '#A855F7',
  magenta: '#EC4899',
  magentaBright: '#F472B6',
  textPrimary: '#FFFFFF',
  textSecondary: '#E9D5FF',
  textMuted: '#A78BFA',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
};

const ADMIN_PASSCODE = 'admin123';
const ORDER_STEPS = [
  'تم تأكيد الطلب',
  'قيد التجهيز والتغليف',
  'خرج للتوصيل',
  'تم التسليم',
];

const INITIAL_DATA = {
  banners: [
    {
      id: 'b1',
      title: 'عروض المؤمن شوبنج النيونية',
      subtitle: 'خصومات حتى 40% على أحدث المنتجات والتشكيلات المختارة',
      badge: 'عرض مميز',
      image: null,
    },
    {
      id: 'b2',
      title: 'وصول حديث وتشكيلة حصرية',
      subtitle: 'تصاميم عصرية وجودة مختبرة مع شحن سريع لمحافظات مصر',
      badge: 'جديد',
      image: null,
    },
  ],
  categories: [
    { id: 'c1', name: 'إلكترونيات', icon: '⚡', count: 14 },
    { id: 'c2', name: 'أزياء وعصرية', icon: '✦', count: 22 },
    { id: 'c3', name: 'المنزل والديكور', icon: '◈', count: 18 },
    { id: 'c4', name: 'ساعات وإكسسوارات', icon: '⌚', count: 9 },
    { id: 'c5', name: 'رياضة ولياقة', icon: '🔥', count: 11 },
    { id: 'c6', name: 'عروض خاصة', icon: '💎', count: 8 },
  ],
  products: [
    {
      id: 'p1',
      name: 'سماعة نيون لاسلكية برو',
      category: 'إلكترونيات',
      price: 1450,
      oldPrice: 1850,
      rating: '4.9',
      tag: 'الأكثر مبيعاً',
      accent: '#A855F7',
    },
    {
      id: 'p2',
      name: 'ساعة ذكية بإطار أرجواني',
      category: 'ساعات وإكسسوارات',
      price: 2100,
      oldPrice: 2600,
      rating: '4.8',
      tag: 'خصم قوي',
      accent: '#EC4899',
    },
    {
      id: 'p3',
      name: 'إضاءة مكتبية نيون ماجنتا',
      category: 'المنزل والديكور',
      price: 890,
      oldPrice: 1150,
      rating: '4.7',
      tag: 'جديد',
      accent: '#C026D3',
    },
    {
      id: 'p4',
      name: 'حقيبة ظهر عصرية مضادة للماء',
      category: 'أزياء وعصرية',
      price: 1250,
      oldPrice: 1500,
      rating: '4.9',
      tag: 'مختار لك',
      accent: '#7E22CE',
    },
  ],
  reels: [
    {
      id: 'r1',
      title: 'استعراض سماعة نيون برو في الإضاءة الليلية',
      productName: 'سماعة نيون لاسلكية برو',
      likes: 128,
      accent: '#EC4899',
    },
    {
      id: 'r2',
      title: 'تنسيق ساعة أرجوانية مع إطلالة يومية',
      productName: 'ساعة ذكية بإطار أرجواني',
      likes: 94,
      accent: '#A855F7',
    },
    {
      id: 'r3',
      title: 'إضاءة مكتبية تحوّل الغرفة إلى أجواء نيون',
      productName: 'إضاءة مكتبية نيون ماجنتا',
      likes: 176,
      accent: '#D946EF',
    },
  ],
  initialOrders: [
    {
      id: 'ORD-849201',
      createdAt: 'اليوم • 11:20 ص',
      customerName: 'عميل المؤمن',
      customerPhone: '01012345678',
      customerCity: 'القاهرة',
      customerAddress: 'مدينة نصر — شارع مصطفى النحاس',
      items: [{ name: 'سماعة نيون لاسلكية برو', qty: 1, price: 1450 }],
      subtotal: 1450,
      shippingFee: 60,
      total: 1510,
      stepIndex: 1,
      status: ORDER_STEPS[1],
    },
  ],
  addresses: [
    {
      id: 'addr1',
      label: 'المنزل الأساسي',
      city: 'القاهرة',
      details: 'التجمع الخامس — الحي الثالث',
      isDefault: true,
    },
    {
      id: 'addr2',
      label: 'مقر العمل / الاستوديو',
      city: 'الجيزة',
      details: 'الدقي — شارع التحرير',
      isDefault: false,
    },
  ],
  notifications: [
    {
      id: 'n1',
      title: 'عرض نيوني خاص لفترة محدودة',
      body: 'شحن مجاني على الطلبات بقيمة 2000 ج.م أو أكثر.',
      unread: true,
    },
    {
      id: 'n2',
      title: 'تحديث حالة شحنتك ORD-849201',
      body: 'الطلب الآن في مرحلة التجهيز والتغليف.',
      unread: false,
    },
  ],
};

const BackendService = {
  config: {
    provider: 'local_memory',
    supabaseUrl: '',
    supabaseAnonKey: '',
    mongoEndpoint: '',
    mongoApiKey: '',
    mongoDataSource: 'Cluster0',
    mongoDatabase: 'almoomen_shopping',
  },

  state: {
    banners: [...INITIAL_DATA.banners],
    categories: [...INITIAL_DATA.categories],
    products: [...INITIAL_DATA.products],
    reels: [...INITIAL_DATA.reels],
    orders: [...INITIAL_DATA.initialOrders],
    walletBalance: 750,
    storeActive: true,
    lastSyncMessage: 'الوضع المحلي النشط (جاهز للربط)',
  },

  async saveLocalState({ cart, favorites, orders, walletBalance }) {
    if (!AsyncStorage) return;
    try {
      if (cart !== undefined) {
        await AsyncStorage.setItem(STORAGE_KEY_CART, JSON.stringify(cart));
      }
      if (favorites !== undefined) {
        await AsyncStorage.setItem(
          STORAGE_KEY_FAVORITES,
          JSON.stringify(favorites)
        );
      }
      if (orders !== undefined) {
        await AsyncStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(orders));
      }
      if (walletBalance !== undefined) {
        await AsyncStorage.setItem(
          STORAGE_KEY_WALLET,
          String(walletBalance)
        );
      }
    } catch (_) {}
  },

  async loadLocalState() {
    if (!AsyncStorage) return null;
    try {
      const [rawCart, rawFav, rawOrders, rawWallet] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY_CART),
        AsyncStorage.getItem(STORAGE_KEY_FAVORITES),
        AsyncStorage.getItem(STORAGE_KEY_ORDERS),
        AsyncStorage.getItem(STORAGE_KEY_WALLET),
      ]);
      return {
        cart: rawCart ? JSON.parse(rawCart) : null,
        favorites: rawFav ? JSON.parse(rawFav) : null,
        orders: rawOrders ? JSON.parse(rawOrders) : null,
        walletBalance: rawWallet !== null ? Number(rawWallet) : null,
      };
    } catch (_) {
      return null;
    }
  },

  async loadSavedConfig() {
    if (!AsyncStorage) return this.config;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY_DB_CONFIG);
      if (raw) {
        this.config = { ...this.config, ...JSON.parse(raw) };
      }
    } catch (_) {}
    return this.config;
  },

  async persistConfig() {
    if (!AsyncStorage) return;
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY_DB_CONFIG,
        JSON.stringify(this.config)
      );
    } catch (_) {}
  },

  async loadSavedStoreActive() {
    if (!AsyncStorage) return this.state.storeActive;
    try {
      const flag = await AsyncStorage.getItem(STORAGE_KEY_STORE_ACTIVE);
      if (flag === '0') {
        this.state.storeActive = false;
      } else if (flag === '1') {
        this.state.storeActive = true;
      }
    } catch (_) {}
    return this.state.storeActive;
  },

  async persistStoreActive(active) {
    this.state.storeActive = Boolean(active);
    if (!AsyncStorage) return;
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY_STORE_ACTIVE,
        this.state.storeActive ? '1' : '0'
      );
    } catch (_) {}
  },

  updateConfig(partial) {
    this.config = { ...this.config, ...partial };
    return this.config;
  },

  _toDbRow(table, payload) {
    if (!payload || typeof payload !== 'object') return payload;
    const cleaned = { ...payload };
    delete cleaned.createdAt;

    if (table === 'products') {
      return {
        id: cleaned.id,
        name: cleaned.name,
        category: cleaned.category,
        price: Number(cleaned.price) || 0,
        old_price: Number(cleaned.oldPrice ?? cleaned.old_price) || 0,
        rating: String(cleaned.rating || '4.9'),
        tag: cleaned.tag || 'جديد',
        accent: cleaned.accent || '#A855F7',
      };
    }

    if (table === 'reels') {
      return {
        id: cleaned.id,
        title: cleaned.title,
        product_name:
          cleaned.productName ?? cleaned.product_name ?? 'تشكيلة المؤمن شوبنج',
        likes: Number(cleaned.likes) || 0,
        accent: cleaned.accent || '#EC4899',
      };
    }

    if (table === 'orders') {
      return {
        id: cleaned.id,
        customer_name: cleaned.customerName ?? cleaned.customer_name,
        customer_phone: cleaned.customerPhone ?? cleaned.customer_phone,
        customer_city: cleaned.customerCity ?? cleaned.customer_city ?? 'القاهرة',
        customer_address: cleaned.customerAddress ?? cleaned.customer_address,
        items: cleaned.items || [],
        subtotal: Number(cleaned.subtotal) || 0,
        shipping_fee: Number(cleaned.shippingFee ?? cleaned.shipping_fee) || 0,
        total: Number(cleaned.total) || 0,
        step_index: Number(cleaned.stepIndex ?? cleaned.step_index) || 0,
        status: cleaned.status || ORDER_STEPS[0],
      };
    }

    return cleaned;
  },

  _fromDbRow(table, row) {
    if (!row || typeof row !== 'object') return row;

    if (table === 'products') {
      return {
        id: row.id,
        name: row.name,
        category: row.category || 'إلكترونيات',
        price: Number(row.price) || 0,
        oldPrice: Number(row.old_price ?? row.oldPrice) || 0,
        rating: String(row.rating || '4.9'),
        tag: row.tag || 'جديد',
        accent: row.accent || '#A855F7',
      };
    }

    if (table === 'reels') {
      return {
        id: row.id,
        title: row.title,
        productName: row.product_name ?? row.productName ?? 'تشكيلة المؤمن شوبنج',
        likes: Number(row.likes) || 0,
        accent: row.accent || '#EC4899',
      };
    }

    if (table === 'orders') {
      const stepIdx = Number(row.step_index ?? row.stepIndex) || 0;
      let formattedDate = row.createdAt || 'الآن';
      if (row.created_at) {
        const parsed = new Date(row.created_at);
        if (!Number.isNaN(parsed.getTime())) {
          formattedDate = parsed.toLocaleString('ar-EG', {
            dateStyle: 'short',
            timeStyle: 'short',
          });
        }
      }
      return {
        id: row.id,
        createdAt: formattedDate,
        customerName: row.customer_name ?? row.customerName ?? '',
        customerPhone: row.customer_phone ?? row.customerPhone ?? '',
        customerCity: row.customer_city ?? row.customerCity ?? 'القاهرة',
        customerAddress: row.customer_address ?? row.customerAddress ?? '',
        items: Array.isArray(row.items) ? row.items : [],
        subtotal: Number(row.subtotal) || 0,
        shippingFee: Number(row.shipping_fee ?? row.shippingFee) || 0,
        total: Number(row.total) || 0,
        stepIndex: stepIdx,
        status: row.status || ORDER_STEPS[stepIdx] || ORDER_STEPS[0],
      };
    }

    return row;
  },

  _cleanSupabaseUrl() {
    return (this.config.supabaseUrl || '').trim().replace(/\/+$/, '');
  },

  _supabaseHeaders() {
    const key = (this.config.supabaseAnonKey || '').trim();
    return {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    };
  },

  async _supabaseRequest(table, { method = 'GET', query = '', body = null } = {}) {
    const baseUrl = this._cleanSupabaseUrl();
    const key = (this.config.supabaseAnonKey || '').trim();
    if (!baseUrl || !key) {
      throw new Error('بيانات Supabase (URL أو Anon Key) غير مكتملة.');
    }

    const url = `${baseUrl}/rest/v1/${table}${query ? `?${query}` : ''}`;
    const response = await fetch(url, {
      method,
      headers: this._supabaseHeaders(),
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(
        `Supabase (${response.status}): ${errText || 'خطأ في الاستجابة'}`
      );
    }

    if (response.status === 204) return null;
    return response.json();
  },

  async _mongoRequest(action, collection, extraBody = {}) {
    const endpoint = (this.config.mongoEndpoint || '').trim().replace(/\/+$/, '');
    const apiKey = (this.config.mongoApiKey || '').trim();
    if (!endpoint || !apiKey) {
      throw new Error('بيانات MongoDB (Endpoint URL أو API Key) غير مكتملة.');
    }

    const url = `${endpoint}/action/${action}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({
        dataSource: this.config.mongoDataSource || 'Cluster0',
        database: this.config.mongoDatabase || 'almoomen_shopping',
        collection,
        ...extraBody,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(
        `MongoDB (${response.status}): ${errText || 'خطأ في الاتصال'}`
      );
    }

    return response.json();
  },

  async testConnection() {
    const mode = this.config.provider;
    if (mode === 'local_memory') {
      this.state.lastSyncMessage = 'متصل بالذاكرة المحلية (Local Memory) بنجاح';
      return { ok: true, message: this.state.lastSyncMessage };
    }

    if (mode === 'supabase') {
      await this._supabaseRequest('products', { query: 'select=id&limit=1' });
      this.state.lastSyncMessage = 'تم التحقق من الاتصال بـ Supabase بنجاح';
      return { ok: true, message: this.state.lastSyncMessage };
    }

    if (mode === 'mongodb') {
      await this._mongoRequest('findOne', 'products', {});
      this.state.lastSyncMessage = 'تم التحقق من الاتصال بـ MongoDB بنجاح';
      return { ok: true, message: this.state.lastSyncMessage };
    }

    throw new Error('مزود غير معروف.');
  },

  async syncCatalog() {
    const mode = this.config.provider;
    if (mode === 'local_memory') {
      return {
        products: this.state.products,
        banners: this.state.banners,
        reels: this.state.reels,
        orders: this.state.orders,
        storeActive: this.state.storeActive,
        source: 'local_memory',
      };
    }

    try {
      if (mode === 'supabase') {
        const [remoteProducts, remoteBanners, remoteReels, remoteOrders] =
          await Promise.all([
            this._supabaseRequest('products', { query: 'select=*' }).catch(
              () => null
            ),
            this._supabaseRequest('banners', { query: 'select=*' }).catch(
              () => null
            ),
            this._supabaseRequest('reels', { query: 'select=*' }).catch(
              () => null
            ),
            this._supabaseRequest('orders', { query: 'select=*' }).catch(
              () => null
            ),
          ]);

        if (Array.isArray(remoteProducts) && remoteProducts.length > 0) {
          this.state.products = mergeRemoteWithLocal(
            remoteProducts.map((r) => this._fromDbRow('products', r)),
            this.state.products
          );
        }
        if (Array.isArray(remoteBanners) && remoteBanners.length > 0) {
          this.state.banners = mergeRemoteWithLocal(
            remoteBanners.map((r) => this._fromDbRow('banners', r)),
            this.state.banners
          );
        }
        if (Array.isArray(remoteReels) && remoteReels.length > 0) {
          this.state.reels = mergeRemoteWithLocal(
            remoteReels.map((r) => this._fromDbRow('reels', r)),
            this.state.reels
          );
        }
        if (Array.isArray(remoteOrders) && remoteOrders.length > 0) {
          this.state.orders = mergeRemoteWithLocal(
            remoteOrders.map((r) => this._fromDbRow('orders', r)),
            this.state.orders
          );
        }
        this.state.lastSyncMessage = 'تمت المزامنة مع Supabase';
      } else if (mode === 'mongodb') {
        const [prodRes, bannerRes, reelRes, orderRes] = await Promise.all([
          this._mongoRequest('find', 'products', { limit: 100 }).catch(
            () => null
          ),
          this._mongoRequest('find', 'banners', { limit: 50 }).catch(() => null),
          this._mongoRequest('find', 'reels', { limit: 50 }).catch(() => null),
          this._mongoRequest('find', 'orders', { limit: 100 }).catch(
            () => null
          ),
        ]);

        if (Array.isArray(prodRes?.documents) && prodRes.documents.length > 0) {
          this.state.products = mergeRemoteWithLocal(
            prodRes.documents.map((r) => this._fromDbRow('products', r)),
            this.state.products
          );
        }
        if (
          Array.isArray(bannerRes?.documents) &&
          bannerRes.documents.length > 0
        ) {
          this.state.banners = mergeRemoteWithLocal(
            bannerRes.documents.map((r) => this._fromDbRow('banners', r)),
            this.state.banners
          );
        }
        if (Array.isArray(reelRes?.documents) && reelRes.documents.length > 0) {
          this.state.reels = mergeRemoteWithLocal(
            reelRes.documents.map((r) => this._fromDbRow('reels', r)),
            this.state.reels
          );
        }
        if (
          Array.isArray(orderRes?.documents) &&
          orderRes.documents.length > 0
        ) {
          this.state.orders = mergeRemoteWithLocal(
            orderRes.documents.map((r) => this._fromDbRow('orders', r)),
            this.state.orders
          );
        }
        this.state.lastSyncMessage = 'تمت المزامنة مع MongoDB';
      }
    } catch (err) {
      this.state.lastSyncMessage = `احتياطي محلي: ${err.message}`;
    }

    return {
      products: this.state.products,
      banners: this.state.banners,
      reels: this.state.reels,
      orders: this.state.orders,
      storeActive: this.state.storeActive,
      source: mode,
    };
  },

  async addBannerFromStudio(uri, title = 'صورة بانر من الاستوديو') {
    const newBanner = {
      id: `banner_${Date.now()}`,
      title,
      subtitle: 'تمت إضافتها مباشرة من الاستوديو إلى البانر الترويجي',
      badge: 'من الاستوديو',
      image: uri,
    };
    this.state.banners = [newBanner, ...this.state.banners];

    let savedRemote = false;
    try {
      const dbBody = this._toDbRow('banners', newBanner);
      if (this.config.provider === 'supabase') {
        await this._supabaseRequest('banners', { method: 'POST', body: dbBody });
        savedRemote = true;
      } else if (this.config.provider === 'mongodb') {
        await this._mongoRequest('insertOne', 'banners', { document: dbBody });
        savedRemote = true;
      }
    } catch (_) {
      savedRemote = false;
    }

    return { data: newBanner, savedRemote };
  },

  async addReel(reelPayload) {
    const newReel = {
      id: `reel_${Date.now()}`,
      productName: 'تشكيلة المؤمن شوبنج',
      likes: 1,
      accent: '#EC4899',
      ...reelPayload,
    };
    this.state.reels = [newReel, ...this.state.reels];

    let savedRemote = false;
    try {
      const dbBody = this._toDbRow('reels', newReel);
      if (this.config.provider === 'supabase') {
        await this._supabaseRequest('reels', { method: 'POST', body: dbBody });
        savedRemote = true;
      } else if (this.config.provider === 'mongodb') {
        await this._mongoRequest('insertOne', 'reels', { document: dbBody });
        savedRemote = true;
      }
    } catch (_) {
      savedRemote = false;
    }

    return { data: newReel, savedRemote };
  },

  async likeReelRemote(reelId, nextLikes) {
    this.state.reels = this.state.reels.map((r) =>
      r.id === reelId ? { ...r, likes: nextLikes } : r
    );
    try {
      if (this.config.provider === 'supabase') {
        await this._supabaseRequest('reels', {
          method: 'PATCH',
          query: `id=eq.${encodeURIComponent(reelId)}`,
          body: { likes: nextLikes },
        });
      } else if (this.config.provider === 'mongodb') {
        await this._mongoRequest('updateOne', 'reels', {
          filter: { id: reelId },
          update: { $set: { likes: nextLikes } },
        });
      }
    } catch (_) {}
  },

  async deleteItem(table, itemId) {
    this.state[table] = (this.state[table] || []).filter(
      (x) => x.id !== itemId
    );
    try {
      if (this.config.provider === 'supabase') {
        await this._supabaseRequest(table, {
          method: 'DELETE',
          query: `id=eq.${encodeURIComponent(itemId)}`,
        });
      } else if (this.config.provider === 'mongodb') {
        await this._mongoRequest('deleteOne', table, {
          filter: { id: itemId },
        });
      }
    } catch (_) {}
    return this.state[table];
  },

  async addProduct(productPayload) {
    const product = {
      id: `p_${Date.now()}`,
      rating: '5.0',
      tag: 'جديد',
      accent: '#EC4899',
      ...productPayload,
    };
    this.state.products = [product, ...this.state.products];

    let savedRemote = false;
    try {
      const dbBody = this._toDbRow('products', product);
      if (this.config.provider === 'supabase') {
        await this._supabaseRequest('products', {
          method: 'POST',
          body: dbBody,
        });
        savedRemote = true;
      } else if (this.config.provider === 'mongodb') {
        await this._mongoRequest('insertOne', 'products', {
          document: dbBody,
        });
        savedRemote = true;
      }
    } catch (_) {
      savedRemote = false;
    }

    return { data: product, savedRemote };
  },

  async createOrder(orderPayload) {
    const order = {
      id: `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: 'الآن',
      stepIndex: 0,
      status: ORDER_STEPS[0],
      ...orderPayload,
    };
    this.state.orders = [order, ...this.state.orders];

    let savedRemote = false;
    try {
      const dbBody = this._toDbRow('orders', order);
      if (this.config.provider === 'supabase') {
        await this._supabaseRequest('orders', { method: 'POST', body: dbBody });
        savedRemote = true;
      } else if (this.config.provider === 'mongodb') {
        await this._mongoRequest('insertOne', 'orders', { document: dbBody });
        savedRemote = true;
      }
    } catch (_) {
      savedRemote = false;
    }

    return { data: order, savedRemote };
  },

  async updateOrderStep(orderId, stepIndex) {
    const safeIdx = Math.min(Math.max(stepIndex, 0), ORDER_STEPS.length - 1);
    const nextStatus = ORDER_STEPS[safeIdx];

    this.state.orders = this.state.orders.map((ord) =>
      ord.id === orderId
        ? { ...ord, stepIndex: safeIdx, status: nextStatus }
        : ord
    );

    let savedRemote = false;
    try {
      if (this.config.provider === 'supabase') {
        await this._supabaseRequest('orders', {
          method: 'PATCH',
          query: `id=eq.${encodeURIComponent(orderId)}`,
          body: { step_index: safeIdx, status: nextStatus },
        });
        savedRemote = true;
      } else if (this.config.provider === 'mongodb') {
        await this._mongoRequest('updateOne', 'orders', {
          filter: { id: orderId },
          update: { $set: { step_index: safeIdx, status: nextStatus } },
        });
        savedRemote = true;
      }
    } catch (_) {
      savedRemote = false;
    }

    return { orders: this.state.orders, savedRemote };
  },
};

function BackButton({ onPress, label = 'رجوع' }) {
  return (
    <TouchableOpacity
      style={styles.backBtn}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={styles.backBtnIcon}>↩</Text>
      <Text style={styles.backBtnText}>{label}</Text>
    </TouchableOpacity>
  );
}

function FloatingHeart({ heart, onComplete }) {
  const translateY = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -180,
        duration: 1200,
        useNativeDriver: true,
      }),
      Animated.timing(translateX, {
        toValue: heart.driftX,
        duration: 1200,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.25,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 0.95,
          duration: 960,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 1200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (onComplete) onComplete(heart.id);
    });
  }, [heart.driftX, heart.id, onComplete, opacity, scale, translateX, translateY]);

  return (
    <Animated.Text
      style={[
        styles.floatingHeart,
        {
          right: heart.startRight,
          bottom: 24,
          color: heart.color,
          opacity,
          transform: [{ translateY }, { translateX }, { scale }],
        },
      ]}
    >
      ♥
    </Animated.Text>
  );
}

export default function App() {
  const [banners, setBanners] = useState(INITIAL_DATA.banners);
  const [activeBannerIdx, setActiveBannerIdx] = useState(0);
  const [categories] = useState(INITIAL_DATA.categories);
  const [products, setProducts] = useState(INITIAL_DATA.products);
  const [reels, setReels] = useState(INITIAL_DATA.reels);
  const [activeReelIdx, setActiveReelIdx] = useState(0);
  const [likedReels, setLikedReels] = useState({});
  const [floatingHearts, setFloatingHearts] = useState([]);
  const [newReelTitle, setNewReelTitle] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('الكل');
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState(['p1']);
  const [cart, setCart] = useState([{ productId: 'p1', qty: 1 }]);
  const [studioImageInput, setStudioImageInput] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCity, setCustomerCity] = useState('القاهرة');
  const [customerAddress, setCustomerAddress] = useState('');
  const [lastOrderReceipt, setLastOrderReceipt] = useState(null);
  const [orders, setOrders] = useState(INITIAL_DATA.initialOrders);

  const [profileTab, setProfileTab] = useState('addresses');
  const [addresses, setAddresses] = useState(INITIAL_DATA.addresses);
  const [newAddressLabel, setNewAddressLabel] = useState('');
  const [newAddressDetails, setNewAddressDetails] = useState('');
  const [walletBalance, setWalletBalance] = useState(
    BackendService.state.walletBalance
  );
  const [notifications, setNotifications] = useState(INITIAL_DATA.notifications);

  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [rememberAdminSession, setRememberAdminSession] = useState(true);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [storeActive, setStoreActive] = useState(
    BackendService.state.storeActive
  );
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdOldPrice, setNewProdOldPrice] = useState('');
  const [newProdTag, setNewProdTag] = useState('');
  const [newProdCategory, setNewProdCategory] = useState(
    INITIAL_DATA.categories[0].name
  );

  const [dbProvider, setDbProvider] = useState(BackendService.config.provider);
  const [supabaseUrl, setSupabaseUrl] = useState(
    BackendService.config.supabaseUrl
  );
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(
    BackendService.config.supabaseAnonKey
  );
  const [mongoEndpoint, setMongoEndpoint] = useState(
    BackendService.config.mongoEndpoint
  );
  const [mongoApiKey, setMongoApiKey] = useState(
    BackendService.config.mongoApiKey
  );
  const [syncStatusText, setSyncStatusText] = useState(
    BackendService.state.lastSyncMessage
  );

  const [navHistory, setNavHistory] = useState(['home']);
  const currentScreen = navHistory[navHistory.length - 1];

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const lastTapRef = useRef(0);
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (banners.length > 0 && activeBannerIdx >= banners.length) {
      setActiveBannerIdx(0);
    }
  }, [banners.length, activeBannerIdx]);

  useEffect(() => {
    if (reels.length > 0 && activeReelIdx >= reels.length) {
      setActiveReelIdx(0);
    }
  }, [reels.length, activeReelIdx]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [saved, savedStoreActive, localState] = await Promise.all([
        BackendService.loadSavedConfig(),
        BackendService.loadSavedStoreActive(),
        BackendService.loadLocalState(),
      ]);
      if (!mounted) return;
      setDbProvider(saved.provider || 'local_memory');
      setSupabaseUrl(saved.supabaseUrl || '');
      setSupabaseAnonKey(saved.supabaseAnonKey || '');
      setMongoEndpoint(saved.mongoEndpoint || '');
      setMongoApiKey(saved.mongoApiKey || '');
      setStoreActive(savedStoreActive);

      if (localState) {
        if (Array.isArray(localState.cart)) setCart(localState.cart);
        if (Array.isArray(localState.favorites)) setFavorites(localState.favorites);
        if (Array.isArray(localState.orders) && localState.orders.length > 0) {
          BackendService.state.orders = localState.orders;
          setOrders(localState.orders);
        }
        if (
          typeof localState.walletBalance === 'number' &&
          !Number.isNaN(localState.walletBalance)
        ) {
          BackendService.state.walletBalance = localState.walletBalance;
          setWalletBalance(localState.walletBalance);
        }
      }

      if (AsyncStorage) {
        try {
          const unlockedFlag = await AsyncStorage.getItem(
            STORAGE_KEY_ADMIN_UNLOCKED
          );
          if (mounted && unlockedFlag === '1') {
            setAdminUnlocked(true);
          }
        } catch (_) {}
      }

      if (saved.provider && saved.provider !== 'local_memory') {
        const synced = await BackendService.syncCatalog();
        if (!mounted) return;
        setProducts([...synced.products]);
        setBanners([...synced.banners]);
        setReels([...synced.reels]);
        setOrders([...synced.orders]);
        setStoreActive(savedStoreActive);
        setActiveBannerIdx(0);
        setActiveReelIdx(0);
        setSyncStatusText(BackendService.state.lastSyncMessage);
      }

      hydratedRef.current = true;
    })();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    BackendService.saveLocalState({ cart, favorites, orders, walletBalance });
  }, [cart, favorites, orders, walletBalance]);

  useEffect(() => {
    const loopAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.025,
          duration: 1400,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1400,
          useNativeDriver: true,
        }),
      ])
    );
    loopAnim.start();
    return () => {
      loopAnim.stop();
    };
  }, [pulseAnim]);

  const navigateTo = (screenName) => {
    setActionNotice('');
    setNavHistory((prev) =>
      prev[prev.length - 1] === screenName ? prev : [...prev, screenName]
    );
  };

  const handleGoBack = () => {
    setActionNotice('');
    setNavHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : ['home']));
  };

  const handleToggleStoreActive = async () => {
    const nextState = !storeActive;
    setStoreActive(nextState);
    await BackendService.persistStoreActive(nextState);
    setSyncStatusText(
      nextState
        ? BackendService.state.lastSyncMessage
        : 'تم إيقاف استقبال الطلبات مؤقتاً'
    );
    setActionNotice(
      nextState ? 'تم تفعيل المتجر واستقبال الطلبات.' : 'تم إيقاف المتجر مؤقتاً.'
    );
  };

  const spawnRisingHearts = (count = 5) => {
    const palette = ['#F472B6', '#EC4899', '#C084FC', '#A855F7', '#FB7185'];
    const created = Array.from({ length: count }).map((_, idx) => ({
      id: `heart_${Date.now()}_${idx}_${Math.random()}`,
      driftX: Math.round((Math.random() - 0.5) * 90),
      startRight: 24 + Math.round(Math.random() * 55),
      color: palette[idx % palette.length],
    }));
    setFloatingHearts((prev) => [...prev, ...created]);
  };

  const removeFloatingHeart = (id) => {
    setFloatingHearts((prev) => prev.filter((h) => h.id !== id));
  };

  const handleLikeReel = (reelId) => {
    const target = reels.find((r) => r.id === reelId);
    const nextLikes = (target ? Number(target.likes) || 0 : 0) + 1;
    setLikedReels((prev) => ({ ...prev, [reelId]: true }));
    setReels((prev) =>
      prev.map((r) => (r.id === reelId ? { ...r, likes: nextLikes } : r))
    );
    BackendService.likeReelRemote(reelId, nextLikes);
    spawnRisingHearts(6);
  };

  const handleReelDoubleTap = (reelId) => {
    const now = Date.now();
    if (now - lastTapRef.current < 320) {
      handleLikeReel(reelId);
    }
    lastTapRef.current = now;
  };

  const handleAddReel = async () => {
    if (!newReelTitle.trim()) {
      Alert.alert('تنبيه', 'اكتب عنوان الريل أولاً.');
      return;
    }
    const { savedRemote } = await BackendService.addReel({
      title: newReelTitle.trim(),
    });
    setReels([...BackendService.state.reels]);
    setActiveReelIdx(0);
    setNewReelTitle('');
    spawnRisingHearts(5);

    const statusNote =
      BackendService.config.provider !== 'local_memory' && !savedRemote
        ? ' (محفوظ محلياً)'
        : '';
    setActionNotice(`تم نشر الريل الجديد${statusNote}.`);
  };

  const handlePickBannerFromStudio = async () => {
    try {
      if (ImagePicker && ImagePicker.requestMediaLibraryPermissionsAsync) {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert(
            'صلاحية الاستوديو',
            'يرجى السماح بالوصول إلى الصور لاختيار صورة من الاستوديو.'
          );
          return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions
            ? ImagePicker.MediaTypeOptions.Images
            : ['images'],
          allowsEditing: true,
          aspect: [16, 9],
          quality: 0.85,
        });

        if (!result.canceled && result.assets && result.assets[0]?.uri) {
          const pickedUri = result.assets[0].uri;
          if (!isValidBannerUri(pickedUri)) {
            Alert.alert('رابط غير صالح', 'تعذر التحقق من مسار الصورة المختارة.');
            return;
          }
          const { data: added, savedRemote } =
            await BackendService.addBannerFromStudio(pickedUri);
          setBanners([...BackendService.state.banners]);
          setActiveBannerIdx(0);
          const note =
            BackendService.config.provider !== 'local_memory' && !savedRemote
              ? ' (محفوظة محلياً)'
              : '';
          setActionNotice(`تمت إضافة "${added.title}" إلى البانر${note}.`);
          return;
        }
      }

      const rawInput = studioImageInput.trim();
      if (rawInput) {
        if (!isValidBannerUri(rawInput)) {
          Alert.alert(
            'صيغة رابط غير صحيحة',
            'يرجى إدخال رابط صورة يبدأ بـ https:// أو http:// أو مسار صورة صالح.'
          );
          return;
        }
        const { savedRemote } = await BackendService.addBannerFromStudio(
          rawInput
        );
        setBanners([...BackendService.state.banners]);
        setActiveBannerIdx(0);
        setStudioImageInput('');
        const note =
          BackendService.config.provider !== 'local_memory' && !savedRemote
            ? ' (محفوظة محلياً)'
            : '';
        setActionNotice(`تمت إضافة صورة البانر بنجاح${note}.`);
      } else {
        Alert.alert(
          'إضافة صورة للبانر',
          'يمكنك لصق رابط صورة صالح في خانة إضافة البانر أو تشغيله على الجوال لاختيار صورة مباشرة من الاستوديو.'
        );
      }
    } catch (_) {
      Alert.alert('تنبيه', 'تعذر فتح الاستوديو حالياً، حاول مرة أخرى.');
    }
  };

  const toggleFavorite = (productId) => {
    setFavorites((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const addToCart = (productId) => {
    if (!storeActive) {
      Alert.alert(
        'المتجر متوقف مؤقتاً',
        'تم إيقاف المتجر مؤقتاً من لوحة الإدارة. لا يمكن إضافة منتجات للسلة حالياً.'
      );
      return;
    }
    const prod = products.find((p) => p.id === productId);
    setLastOrderReceipt(null);
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === productId);
      if (existing) {
        return prev.map((item) =>
          item.productId === productId ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { productId, qty: 1 }];
    });
    setActionNotice(
      prod ? `تمت إضافة "${prod.name}" إلى السلة.` : 'تمت إضافة المنتج للسلة.'
    );
  };

  const updateCartQty = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId
            ? { ...item, qty: item.qty + delta }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => {
    const prod = products.find((p) => p.id === item.productId);
    return sum + (prod ? prod.price * item.qty : 0);
  }, 0);
  const shippingFee = subtotal === 0 || subtotal >= 2000 ? 0 : 60;
  const grandTotal = subtotal + shippingFee;

  const handleConfirmOrder = async () => {
    if (!storeActive) {
      Alert.alert(
        'المتجر متوقف مؤقتاً',
        'تم إيقاف استقبال الطلبات مؤقتاً من لوحة الإدارة. يرجى المحاولة لاحقاً.'
      );
      return;
    }
    if (cart.length === 0) {
      Alert.alert('السلة فارغة', 'أضف منتجاً واحداً على الأقل لإتمام الطلب.');
      return;
    }
    if (!customerName.trim() || customerName.trim().length < 3) {
      Alert.alert('بيانات العميل', 'يرجى إدخال الاسم الكامل للعميل.');
      return;
    }
    const cleanPhone = customerPhone.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 10) {
      Alert.alert(
        'رقم الهاتف',
        'يرجى إدخال رقم هاتف صحيح للتواصل وتسليم الطلب.'
      );
      return;
    }
    if (!customerAddress.trim()) {
      Alert.alert('العنوان', 'يرجى كتابة عنوان التسليم بالتفصيل.');
      return;
    }

    const itemsDetail = cart
      .map((c) => {
        const p = products.find((item) => item.id === c.productId);
        return p ? { name: p.name, qty: c.qty, price: p.price } : null;
      })
      .filter(Boolean);

    const { data: createdOrder, savedRemote } = await BackendService.createOrder({
      customerName: customerName.trim(),
      customerPhone: cleanPhone,
      customerCity: customerCity.trim() || 'القاهرة',
      customerAddress: customerAddress.trim(),
      items: itemsDetail,
      subtotal,
      shippingFee,
      total: grandTotal,
    });

    setOrders([...BackendService.state.orders]);
    setLastOrderReceipt({ ...createdOrder, savedRemote });
    setCart([]);
    setCustomerAddress('');

    const remoteNote =
      BackendService.config.provider !== 'local_memory' && !savedRemote
        ? '\n(تم حفظ الطلب محلياً لعدم توفر اتصال بقاعدة البيانات)'
        : '';
    Alert.alert('تم تأكيد الطلب', `رقم الطلب: ${createdOrder.id}${remoteNote}`);
  };

  const advanceOrderStep = async (orderId, currentStep) => {
    const { orders: updated, savedRemote } = await BackendService.updateOrderStep(
      orderId,
      currentStep + 1
    );
    setOrders([...updated]);
    setActionNotice(
      BackendService.config.provider !== 'local_memory' && !savedRemote
        ? `تم تحديث حالة الطلب ${orderId} محلياً.`
        : `تم تحديث حالة الطلب ${orderId}.`
    );
  };

  const handleAddAddress = () => {
    if (!newAddressLabel.trim() || !newAddressDetails.trim()) {
      Alert.alert('تنبيه', 'أدخل اسم العنوان وتفاصيله.');
      return;
    }
    setAddresses((prev) => [
      {
        id: `addr_${Date.now()}`,
        label: newAddressLabel.trim(),
        city: customerCity || 'القاهرة',
        details: newAddressDetails.trim(),
        isDefault: false,
      },
      ...prev,
    ]);
    setNewAddressLabel('');
    setNewAddressDetails('');
    setActionNotice('تمت إضافة العنوان الجديد.');
  };

  const handleToggleRememberSession = async () => {
    const nextRemember = !rememberAdminSession;
    setRememberAdminSession(nextRemember);
    if (AsyncStorage && !nextRemember) {
      try {
        await AsyncStorage.removeItem(STORAGE_KEY_ADMIN_UNLOCKED);
      } catch (_) {}
    } else if (AsyncStorage && nextRemember && adminUnlocked) {
      try {
        await AsyncStorage.setItem(STORAGE_KEY_ADMIN_UNLOCKED, '1');
      } catch (_) {}
    }
  };

  const handleUnlockAdmin = async () => {
    if (passcodeInput.trim() === ADMIN_PASSCODE) {
      setAdminUnlocked(true);
      setPasscodeInput('');
      setActionNotice('تم فتح لوحة الإدارة.');
      if (AsyncStorage && rememberAdminSession) {
        try {
          await AsyncStorage.setItem(STORAGE_KEY_ADMIN_UNLOCKED, '1');
        } catch (_) {}
      }
    } else {
      Alert.alert(
        'رمز غير صحيح',
        'كلمة المرور الافتراضية للإدارة هي: admin123'
      );
    }
  };

  const handleLogoutAdmin = async () => {
    setAdminUnlocked(false);
    setActionNotice('تم تسجيل الخروج من لوحة الإدارة.');
    if (AsyncStorage) {
      try {
        await AsyncStorage.removeItem(STORAGE_KEY_ADMIN_UNLOCKED);
      } catch (_) {}
    }
  };

  const handleAdminAddProduct = async () => {
    const priceNum = Number(newProdPrice);
    if (!newProdName.trim() || !priceNum || priceNum <= 0) {
      Alert.alert('بيانات المنتج', 'أدخل اسم المنتج وسعراً صحيحاً.');
      return;
    }
    const parsedOld = Number(newProdOldPrice);
    const finalOldPrice =
      parsedOld > priceNum ? parsedOld : Math.round(priceNum * 1.2);
    const finalTag = newProdTag.trim() || 'جديد';
    const chosenCategory = newProdCategory || categories[0]?.name || 'إلكترونيات';

    const { savedRemote } = await BackendService.addProduct({
      name: newProdName.trim(),
      category: chosenCategory,
      price: priceNum,
      oldPrice: finalOldPrice,
      tag: finalTag,
    });
    setProducts([...BackendService.state.products]);
    setNewProdName('');
    setNewProdPrice('');
    setNewProdOldPrice('');
    setNewProdTag('');

    const note =
      BackendService.config.provider !== 'local_memory' && !savedRemote
        ? ' (محفوظ محلياً)'
        : '';
    setActionNotice(`تمت إضافة المنتج "${chosenCategory}"${note}.`);
  };

  const handleAdminDeleteProduct = async (productId) => {
    const remaining = await BackendService.deleteItem('products', productId);
    setProducts([...remaining]);
    setFavorites((prev) => prev.filter((id) => id !== productId));
    setCart((prev) => prev.filter((item) => item.productId !== productId));
    setActionNotice('تم حذف المنتج من الكتالوج.');
  };

  const handleAdminDeleteReel = async (reelId) => {
    const remaining = await BackendService.deleteItem('reels', reelId);
    setReels([...remaining]);
    setActiveReelIdx(0);
    setActionNotice('تم حذف الريل.');
  };

  const handleAdminDeleteBanner = async (bannerId) => {
    const remaining = await BackendService.deleteItem('banners', bannerId);
    setBanners(remaining.length > 0 ? [...remaining] : [...INITIAL_DATA.banners]);
    setActiveBannerIdx(0);
    setActionNotice('تم تحديث شريط البانر.');
  };

  const handleSaveAndTestDb = async () => {
    BackendService.updateConfig({
      provider: dbProvider,
      supabaseUrl,
      supabaseAnonKey,
      mongoEndpoint,
      mongoApiKey,
    });
    await BackendService.persistConfig();

    try {
      const testRes = await BackendService.testConnection();
      const synced = await BackendService.syncCatalog();
      setProducts([...synced.products]);
      setBanners([...synced.banners]);
      setReels([...synced.reels]);
      setOrders([...synced.orders]);
      setStoreActive(synced.storeActive);
      setActiveBannerIdx(0);
      setActiveReelIdx(0);
      setSyncStatusText(testRes.message);
      setActionNotice(testRes.message);
    } catch (err) {
      const fallbackMsg = `تعذر الاتصال المباشر (${err.message}). تم الإبقاء على الوضع المحلي الآمن.`;
      setSyncStatusText(fallbackMsg);
      Alert.alert('تنبيه الاتصال', fallbackMsg);
    }
  };

  const filteredProducts = products.filter((item) => {
    const matchesCat =
      selectedCategory === 'الكل' || item.category === selectedCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      item.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      item.category.includes(searchQuery.trim());
    return matchesCat && matchesSearch;
  });

  const currentBanner = banners[activeBannerIdx] || banners[0];
  const currentReel = reels[activeReelIdx] || reels[0];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={NEON_THEME.bgPrimary}
      />

      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.brandBox}>
            <View style={styles.brandDot} />
            <View style={styles.brandTextWrap}>
              <Text style={styles.brandTitle} numberOfLines={1}>
                المؤمن شوبنج
              </Text>
              <Text style={styles.brandSubtitle} numberOfLines={1}>
                {storeActive ? syncStatusText : 'المتجر متوقف مؤقتاً من الإدارة'}
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            {currentScreen !== 'home' && (
              <BackButton onPress={handleGoBack} label="رجوع" />
            )}
            <TouchableOpacity
              style={styles.favHeaderBtn}
              onPress={() => navigateTo('favorites')}
            >
              <Text style={styles.favHeaderText}>♥{favorites.length}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cartBadgeBtn}
              onPress={() => navigateTo('cart')}
            >
              <Text style={styles.cartBadgeText}>السلة ({totalCartItems})</Text>
            </TouchableOpacity>
          </View>
        </View>

        {!storeActive && (
          <View style={styles.pausedBanner}>
            <Text style={styles.pausedBannerText}>
              تنبيه: المتجر متوقف مؤقتاً من لوحة الإدارة؛ يمكن التصفح والاطلاع دون تأكيد طلبات جديدة.
            </Text>
          </View>
        )}

        {actionNotice ? (
          <View style={styles.noticeBanner}>
            <Text style={styles.noticeBannerText} numberOfLines={2}>
              ✓ {actionNotice}
            </Text>
          </View>
        ) : null}

        {currentScreen === 'home' && (
          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="ابحث عن منتج أو قسم في المؤمن شوبنج..."
              placeholderTextColor={NEON_THEME.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Text style={styles.clearBtn}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      <ScrollView
        style={styles.scrollBody}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {currentScreen === 'favorites' && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>
                المنتجات المفضلة ({favorites.length})
              </Text>
              <BackButton onPress={handleGoBack} label="رجوع" />
            </View>

            {products.filter((p) => favorites.includes(p.id)).length === 0 ? (
              <View style={styles.sectionCard}>
                <Text style={styles.emptyText}>
                  لا توجد منتجات في المفضلة حالياً.
                </Text>
              </View>
            ) : (
              products
                .filter((p) => favorites.includes(p.id))
                .map((product) => (
                  <View key={product.id} style={styles.sectionCard}>
                    <View style={styles.sectionHeaderRow}>
                      <Text
                        style={[styles.cartItemTitle, { flex: 1, flexShrink: 1 }]}
                        numberOfLines={1}
                      >
                        {product.name}
                      </Text>
                      <Text style={styles.productPrice}>
                        {product.price.toLocaleString()} ج.م
                      </Text>
                    </View>
                    <View style={styles.reelNavRow}>
                      <TouchableOpacity
                        style={[
                          styles.addBtn,
                          { flex: 1 },
                          !storeActive && styles.disabledBtn,
                        ]}
                        onPress={() => addToCart(product.id)}
                      >
                        <Text style={styles.addBtnText}>نقل إلى السلة</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.secondaryNeonBtn}
                        onPress={() => toggleFavorite(product.id)}
                      >
                        <Text style={styles.secondaryNeonBtnText}>إزالة</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
            )}
          </View>
        )}

        {currentScreen === 'orders' && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>الطلبات وتتبع الشحنات</Text>
              <BackButton onPress={handleGoBack} label="رجوع" />
            </View>

            {orders.map((ord) => (
              <View key={ord.id} style={styles.sectionCard}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.cardSubHeading}>طلب #{ord.id}</Text>
                  <Text style={styles.statusPill}>{ord.status}</Text>
                </View>

                <Text style={styles.receiptText}>
                  العميل: {ord.customerName} — {ord.customerCity} (
                  {ord.createdAt})
                </Text>
                <Text style={styles.receiptText}>
                  الإجمالي: {ord.total.toLocaleString()} ج.م
                </Text>

                <View style={styles.stepsRow}>
                  {ORDER_STEPS.map((st, idx) => {
                    const done = idx <= ord.stepIndex;
                    return (
                      <View
                        key={st}
                        style={[styles.stepBox, done && styles.stepBoxActive]}
                      >
                        <Text style={styles.stepLabel} numberOfLines={2}>
                          {idx + 1}. {st}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                {ord.stepIndex < ORDER_STEPS.length - 1 && (
                  <TouchableOpacity
                    style={styles.secondaryNeonBtn}
                    onPress={() => advanceOrderStep(ord.id, ord.stepIndex)}
                  >
                    <Text style={styles.secondaryNeonBtnText}>
                      تحديث للمرحلة التالية
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {currentScreen === 'profile' && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>الملف الشخصي</Text>
              <BackButton onPress={handleGoBack} label="رجوع" />
            </View>

            <View style={styles.reelNavRow}>
              <TouchableOpacity
                style={[
                  styles.secondaryNeonBtn,
                  profileTab === 'addresses' && styles.categoryChipActive,
                ]}
                onPress={() => setProfileTab('addresses')}
              >
                <Text style={styles.secondaryNeonBtnText}>العناوين</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.secondaryNeonBtn,
                  profileTab === 'wallet' && styles.categoryChipActive,
                ]}
                onPress={() => setProfileTab('wallet')}
              >
                <Text style={styles.secondaryNeonBtnText}>المحفظة</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.secondaryNeonBtn,
                  profileTab === 'notifications' && styles.categoryChipActive,
                ]}
                onPress={() => setProfileTab('notifications')}
              >
                <Text style={styles.secondaryNeonBtnText}>الإشعارات</Text>
              </TouchableOpacity>
            </View>

            {profileTab === 'addresses' && (
              <View style={styles.sectionCard}>
                <Text style={styles.cardSubHeading}>عناوين التوصيل المحفوظة</Text>
                {addresses.map((addr) => (
                  <View key={addr.id} style={styles.cartItemBox}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cartItemTitle}>{addr.label}</Text>
                      <Text style={styles.productCategory}>
                        {addr.city} — {addr.details}
                      </Text>
                    </View>
                  </View>
                ))}
                <TextInput
                  style={styles.formInput}
                  placeholder="اسم العنوان (مثال: المنزل، مكتب)"
                  placeholderTextColor={NEON_THEME.textMuted}
                  value={newAddressLabel}
                  onChangeText={setNewAddressLabel}
                />
                <TextInput
                  style={styles.formInput}
                  placeholder="تفاصيل العنوان..."
                  placeholderTextColor={NEON_THEME.textMuted}
                  value={newAddressDetails}
                  onChangeText={setNewAddressDetails}
                />
                <TouchableOpacity style={styles.addBtn} onPress={handleAddAddress}>
                  <Text style={styles.addBtnText}>+ إضافة عنوان جديد</Text>
                </TouchableOpacity>
              </View>
            )}

            {profileTab === 'wallet' && (
              <View style={styles.sectionCard}>
                <Text style={styles.cardSubHeading}>رصيد المحفظة النيونية</Text>
                <Text style={styles.walletAmount}>
                  {walletBalance.toLocaleString()} ج.م
                </Text>
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => {
                    const nextBal = walletBalance + 250;
                    setWalletBalance(nextBal);
                    BackendService.state.walletBalance = nextBal;
                    setActionNotice('تمت إضافة 250 ج.م إلى الرصيد التجريبي.');
                  }}
                >
                  <Text style={styles.addBtnText}>
                    + شحن رصيد تجريبي (+250 ج.م)
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {profileTab === 'notifications' && (
              <View style={styles.sectionCard}>
                <Text style={styles.cardSubHeading}>الإشعارات والتنبيهات</Text>
                {notifications.map((n) => (
                  <TouchableOpacity
                    key={n.id}
                    style={styles.cartItemBox}
                    onPress={() =>
                      setNotifications((prev) =>
                        prev.map((item) =>
                          item.id === n.id ? { ...item, unread: false } : item
                        )
                      )
                    }
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cartItemTitle}>
                        {n.unread ? '• ' : ''}
                        {n.title}
                      </Text>
                      <Text style={styles.productCategory}>{n.body}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <TouchableOpacity
              style={styles.confirmOrderBtn}
              onPress={() => navigateTo('admin')}
            >
              <Text style={styles.confirmOrderBtnText}>
                لوحة الإدارة وقاعدة البيانات (Supabase / MongoDB)
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {currentScreen === 'admin' && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>لوحة الإدارة والربط الخلفي</Text>
              <BackButton onPress={handleGoBack} label="رجوع" />
            </View>

            {!adminUnlocked ? (
              <View style={styles.sectionCard}>
                <Text style={styles.cardSubHeading}>
                  تسجيل دخول الإدارة (الرمز الافتراضي: admin123)
                </Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="أدخل كلمة مرور الإدارة..."
                  placeholderTextColor={NEON_THEME.textMuted}
                  secureTextEntry
                  value={passcodeInput}
                  onChangeText={setPasscodeInput}
                />
                <TouchableOpacity
                  style={styles.secondaryNeonBtn}
                  onPress={handleToggleRememberSession}
                >
                  <Text style={styles.secondaryNeonBtnText}>
                    {rememberAdminSession
                      ? '☑ تذكر الجلسة مفعّل'
                      : '☐ تذكر الجلسة'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.addBtn} onPress={handleUnlockAdmin}>
                  <Text style={styles.addBtnText}>دخول لوحة الإدارة</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.sectionCard}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={styles.cardSubHeading}>
                      إعدادات قاعدة البيانات (BackendService)
                    </Text>
                    <TouchableOpacity onPress={handleLogoutAdmin}>
                      <Text style={styles.dangerText}>خروج</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.reelNavRow}>
                    <TouchableOpacity
                      style={[
                        styles.secondaryNeonBtn,
                        dbProvider === 'local_memory' &&
                          styles.categoryChipActive,
                      ]}
                      onPress={() => setDbProvider('local_memory')}
                    >
                      <Text style={styles.secondaryNeonBtnText}>Local</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.secondaryNeonBtn,
                        dbProvider === 'supabase' && styles.categoryChipActive,
                      ]}
                      onPress={() => setDbProvider('supabase')}
                    >
                      <Text style={styles.secondaryNeonBtnText}>Supabase</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.secondaryNeonBtn,
                        dbProvider === 'mongodb' && styles.categoryChipActive,
                      ]}
                      onPress={() => setDbProvider('mongodb')}
                    >
                      <Text style={styles.secondaryNeonBtnText}>MongoDB</Text>
                    </TouchableOpacity>
                  </View>

                  {dbProvider === 'supabase' && (
                    <>
                      <TextInput
                        style={styles.formInput}
                        placeholder="Supabase Project URL (مثال: https://xyz.supabase.co)"
                        placeholderTextColor={NEON_THEME.textMuted}
                        value={supabaseUrl}
                        onChangeText={setSupabaseUrl}
                      />
                      <TextInput
                        style={styles.formInput}
                        placeholder="Supabase anon public key"
                        placeholderTextColor={NEON_THEME.textMuted}
                        secureTextEntry
                        value={supabaseAnonKey}
                        onChangeText={setSupabaseAnonKey}
                      />
                    </>
                  )}

                  {dbProvider === 'mongodb' && (
                    <>
                      <TextInput
                        style={styles.formInput}
                        placeholder="MongoDB Data API / Endpoint URL"
                        placeholderTextColor={NEON_THEME.textMuted}
                        value={mongoEndpoint}
                        onChangeText={setMongoEndpoint}
                      />
                      <TextInput
                        style={styles.formInput}
                        placeholder="MongoDB API Key"
                        placeholderTextColor={NEON_THEME.textMuted}
                        secureTextEntry
                        value={mongoApiKey}
                        onChangeText={setMongoApiKey}
                      />
                    </>
                  )}

                  <TouchableOpacity
                    style={styles.confirmOrderBtn}
                    onPress={handleSaveAndTestDb}
                  >
                    <Text style={styles.confirmOrderBtnText}>
                      حفظ واختبار الاتصال ومزامنة البيانات
                    </Text>
                  </TouchableOpacity>

                  <Text style={styles.receiptText}>الحالة: {syncStatusText}</Text>
                </View>

                <View style={styles.sectionCard}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={styles.cardSubHeading}>إضافة منتج جديد</Text>
                    <TouchableOpacity onPress={handleToggleStoreActive}>
                      <Text style={styles.resetFilterText}>
                        {storeActive ? 'إيقاف المتجر' : 'تفعيل المتجر'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TextInput
                    style={styles.formInput}
                    placeholder="اسم المنتج الجديد..."
                    placeholderTextColor={NEON_THEME.textMuted}
                    value={newProdName}
                    onChangeText={setNewProdName}
                  />
                  <TextInput
                    style={styles.formInput}
                    placeholder="السعر بالجنيه (مثال: 1200)..."
                    placeholderTextColor={NEON_THEME.textMuted}
                    keyboardType="numeric"
                    value={newProdPrice}
                    onChangeText={setNewProdPrice}
                  />
                  <TextInput
                    style={styles.formInput}
                    placeholder="اختياري: السعر السابق قبل الخصم (مثال: 1500)..."
                    placeholderTextColor={NEON_THEME.textMuted}
                    keyboardType="numeric"
                    value={newProdOldPrice}
                    onChangeText={setNewProdOldPrice}
                  />
                  <TextInput
                    style={styles.formInput}
                    placeholder="اختياري: وسم المنتج (مثال: الأكثر مبيعاً، خصم قوي)..."
                    placeholderTextColor={NEON_THEME.textMuted}
                    value={newProdTag}
                    onChangeText={setNewProdTag}
                  />

                  <Text style={styles.productCategory}>
                    اختر القسم ({newProdCategory}):
                  </Text>
                  <View style={styles.reelNavRow}>
                    {categories.map((cat) => {
                      const isChosen = newProdCategory === cat.name;
                      return (
                        <TouchableOpacity
                          key={cat.id}
                          style={[
                            styles.secondaryNeonBtn,
                            isChosen && styles.categoryChipActive,
                          ]}
                          onPress={() => setNewProdCategory(cat.name)}
                        >
                          <Text
                            style={styles.secondaryNeonBtnText}
                            numberOfLines={1}
                          >
                            {cat.icon} {cat.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    style={styles.addBtn}
                    onPress={handleAdminAddProduct}
                  >
                    <Text style={styles.addBtnText}>حفظ المنتج في الكتالوج</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.cardSubHeading}>
                    إدارة المنتجات الحالية ({products.length})
                  </Text>
                  {products.map((prod) => (
                    <View key={prod.id} style={styles.cartItemBox}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cartItemTitle}>{prod.name}</Text>
                        <Text style={styles.productCategory}>
                          {prod.category} — {prod.price.toLocaleString()} ج.م
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.deleteMiniBtn}
                        onPress={() => handleAdminDeleteProduct(prod.id)}
                      >
                        <Text style={styles.deleteMiniBtnText}>حذف</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.cardSubHeading}>
                    إدارة الريلز ({reels.length}) والبانرات ({banners.length})
                  </Text>
                  {reels.map((reel) => (
                    <View key={reel.id} style={styles.cartItemBox}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cartItemTitle}>{reel.title}</Text>
                        <Text style={styles.productCategory}>
                          ريل • {reel.likes} إعجاب
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.deleteMiniBtn}
                        onPress={() => handleAdminDeleteReel(reel.id)}
                      >
                        <Text style={styles.deleteMiniBtnText}>حذف</Text>
                      </TouchableOpacity>
                    </View>
                  ))}

                  {banners.map((ban) => (
                    <View key={ban.id} style={styles.cartItemBox}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cartItemTitle}>{ban.title}</Text>
                        <Text style={styles.productCategory}>
                          بانر • {ban.badge}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.deleteMiniBtn}
                        onPress={() => handleAdminDeleteBanner(ban.id)}
                      >
                        <Text style={styles.deleteMiniBtnText}>حذف</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </>
            )}
          </View>
        )}

        {currentScreen === 'reels' && currentReel && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>استوديو الريلز النيوني</Text>
              <BackButton onPress={handleGoBack} label="رجوع" />
            </View>

            <TouchableOpacity
              activeOpacity={0.95}
              onPress={() => handleReelDoubleTap(currentReel.id)}
              style={[styles.reelStage, { borderColor: currentReel.accent }]}
            >
              <View style={styles.reelTopMeta}>
                <Text style={styles.reelBadge}>ريل #{activeReelIdx + 1}</Text>
                <Text style={styles.reelProductTag}>
                  {currentReel.productName}
                </Text>
              </View>

              <Text style={styles.reelCenterHint}>
                انقر مرتين أو اضغط زر القلب لإطلاق القلوب المتصاعدة ♥
              </Text>

              <View style={styles.reelBottomBar}>
                <View style={styles.reelTextCol}>
                  <Text style={styles.reelTitle}>{currentReel.title}</Text>
                  <Text style={styles.reelLikesCount}>
                    {currentReel.likes} إعجاب نيوني
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.heartActionBtn,
                    likedReels[currentReel.id] && styles.heartActionBtnActive,
                  ]}
                  onPress={() => handleLikeReel(currentReel.id)}
                >
                  <Text style={styles.heartActionIcon}>♥</Text>
                </TouchableOpacity>
              </View>

              <View pointerEvents="none" style={styles.heartsLayer}>
                {floatingHearts.map((h) => (
                  <FloatingHeart
                    key={h.id}
                    heart={h}
                    onComplete={removeFloatingHeart}
                  />
                ))}
              </View>
            </TouchableOpacity>

            <View style={styles.reelNavRow}>
              <TouchableOpacity
                style={styles.secondaryNeonBtn}
                onPress={() =>
                  setActiveReelIdx((prev) =>
                    prev === 0 ? reels.length - 1 : prev - 1
                  )
                }
              >
                <Text style={styles.secondaryNeonBtnText}>← الريل السابق</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryNeonBtn}
                onPress={() =>
                  setActiveReelIdx((prev) => (prev + 1) % reels.length)
                }
              >
                <Text style={styles.secondaryNeonBtnText}>الريل التالي →</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.sectionCard}>
              <Text style={styles.cardSubHeading}>إضافة ريل جديد</Text>
              <TextInput
                style={styles.formInput}
                placeholder="اكتب عنوان الريل أو وصف قصير للمنتج..."
                placeholderTextColor={NEON_THEME.textMuted}
                value={newReelTitle}
                onChangeText={setNewReelTitle}
              />
              <TouchableOpacity style={styles.addBtn} onPress={handleAddReel}>
                <Text style={styles.addBtnText}>نشر الريل الآن</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {currentScreen === 'cart' && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>
                السلة وبيانات العميل وتأكيد الطلب
              </Text>
              <BackButton onPress={handleGoBack} label="رجوع" />
            </View>

            <View style={styles.sectionCard}>
              <Text style={styles.cardSubHeading}>محتويات السلة</Text>
              {cart.length === 0 ? (
                <Text style={styles.emptyText}>
                  سلة التسوق فارغة حالياً. أضف منتجات من الرئيسية.
                </Text>
              ) : (
                cart.map((cItem) => {
                  const prod = products.find((p) => p.id === cItem.productId);
                  if (!prod) return null;
                  return (
                    <View key={cItem.productId} style={styles.cartItemBox}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cartItemTitle}>{prod.name}</Text>
                        <Text style={styles.cartItemPrice}>
                          {(prod.price * cItem.qty).toLocaleString()} ج.م
                        </Text>
                      </View>

                      <View style={styles.qtyControls}>
                        <TouchableOpacity
                          style={styles.qtyBtn}
                          onPress={() => updateCartQty(prod.id, -1)}
                        >
                          <Text style={styles.qtyBtnText}>-</Text>
                        </TouchableOpacity>
                        <Text style={styles.qtyValue}>{cItem.qty}</Text>
                        <TouchableOpacity
                          style={styles.qtyBtn}
                          onPress={() => updateCartQty(prod.id, 1)}
                        >
                          <Text style={styles.qtyBtnText}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}

              <View style={styles.summaryBox}>
                <View style={styles.summaryLine}>
                  <Text style={styles.summaryLabel}>المجموع الفرعي</Text>
                  <Text style={styles.summaryVal}>
                    {subtotal.toLocaleString()} ج.م
                  </Text>
                </View>
                <View style={styles.summaryLine}>
                  <Text style={styles.summaryLabel}>
                    الشحن (مجاني لطلبات 2000 ج.م+)
                  </Text>
                  <Text style={styles.summaryVal}>
                    {shippingFee === 0 ? 'مجاني' : `${shippingFee} ج.م`}
                  </Text>
                </View>
                <View style={styles.summaryLineTotal}>
                  <Text style={styles.totalLabel}>الإجمالي النهائي</Text>
                  <Text style={styles.totalVal}>
                    {grandTotal.toLocaleString()} ج.م
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.sectionCard}>
              <Text style={styles.cardSubHeading}>بيانات العميل والتوصيل</Text>
              <TextInput
                style={styles.formInput}
                placeholder="الاسم الكامل للعميل *"
                placeholderTextColor={NEON_THEME.textMuted}
                value={customerName}
                onChangeText={setCustomerName}
              />
              <TextInput
                style={styles.formInput}
                placeholder="رقم الهاتف (مثال: 010xxxxxxxx) *"
                placeholderTextColor={NEON_THEME.textMuted}
                keyboardType="phone-pad"
                value={customerPhone}
                onChangeText={setCustomerPhone}
              />
              <TextInput
                style={styles.formInput}
                placeholder="المحافظة / المدينة"
                placeholderTextColor={NEON_THEME.textMuted}
                value={customerCity}
                onChangeText={setCustomerCity}
              />
              <TextInput
                style={styles.formInput}
                placeholder="العنوان بالتفصيل (الشارع، العقار، علامة مميزة) *"
                placeholderTextColor={NEON_THEME.textMuted}
                value={customerAddress}
                onChangeText={setCustomerAddress}
              />

              <TouchableOpacity
                style={[
                  styles.confirmOrderBtn,
                  !storeActive && styles.disabledBtn,
                ]}
                onPress={handleConfirmOrder}
              >
                <Text style={styles.confirmOrderBtnText}>
                  {storeActive
                    ? `تأكيد الطلب الآن (${grandTotal.toLocaleString()} ج.م)`
                    : 'المتجر متوقف مؤقتاً'}
                </Text>
              </TouchableOpacity>
            </View>

            {lastOrderReceipt && (
              <View style={styles.receiptCard}>
                <Text style={styles.receiptTitle}>
                  ✓ تم تأكيد طلبك بنجاح — {lastOrderReceipt.id}
                </Text>
                <Text style={styles.receiptText}>
                  العميل: {lastOrderReceipt.customerName} (
                  {lastOrderReceipt.customerPhone})
                </Text>
                <Text style={styles.receiptText}>
                  العنوان: {lastOrderReceipt.customerCity} —{' '}
                  {lastOrderReceipt.customerAddress}
                </Text>
                <Text style={styles.receiptText}>
                  الإجمالي: {lastOrderReceipt.total.toLocaleString()} ج.م
                </Text>
              </View>
            )}
          </View>
        )}

        {currentScreen === 'home' && currentBanner && (
          <>
            <Animated.View
              style={[styles.bannerCard, { transform: [{ scale: pulseAnim }] }]}
            >
              {currentBanner.image ? (
                <Image
                  source={{ uri: currentBanner.image }}
                  style={styles.bannerBgImage}
                  resizeMode="cover"
                />
              ) : null}

              <View style={styles.bannerOverlay}>
                <View style={styles.bannerTopBar}>
                  <View style={styles.bannerTag}>
                    <Text style={styles.bannerTagText}>
                      {currentBanner.badge}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.studioBtn}
                    onPress={handlePickBannerFromStudio}
                  >
                    <Text style={styles.studioBtnText}>
                      + إضافة من الاستوديو
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.bannerTitle}>{currentBanner.title}</Text>
                <Text style={styles.bannerSubtitle}>
                  {currentBanner.subtitle}
                </Text>

                <TextInput
                  style={styles.bannerUrlInput}
                  placeholder="اختياري: ضع رابط صورة هنا للتجربة الفورية..."
                  placeholderTextColor="rgba(255,255,255,0.65)"
                  value={studioImageInput}
                  onChangeText={setStudioImageInput}
                />

                <View style={styles.dotsRow}>
                  {banners.map((b, idx) => (
                    <TouchableOpacity
                      key={b.id}
                      onPress={() => setActiveBannerIdx(idx)}
                      style={[
                        styles.dot,
                        idx === activeBannerIdx && styles.activeDot,
                      ]}
                    />
                  ))}
                </View>
              </View>
            </Animated.View>

            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>الأقسام الرئيسية</Text>
                {selectedCategory !== 'الكل' && (
                  <TouchableOpacity
                    onPress={() => setSelectedCategory('الكل')}
                  >
                    <Text style={styles.resetFilterText}>عرض الكل</Text>
                  </TouchableOpacity>
                )}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoriesRow}
              >
                <TouchableOpacity
                  style={[
                    styles.categoryChip,
                    selectedCategory === 'الكل' && styles.categoryChipActive,
                  ]}
                  onPress={() => setSelectedCategory('الكل')}
                >
                  <Text style={styles.categoryIcon}>✦</Text>
                  <Text style={styles.categoryName}>الكل</Text>
                </TouchableOpacity>

                {categories.map((cat) => {
                  const active = selectedCategory === cat.name;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.categoryChip,
                        active && styles.categoryChipActive,
                      ]}
                      onPress={() => setSelectedCategory(cat.name)}
                    >
                      <Text style={styles.categoryIcon}>{cat.icon}</Text>
                      <Text style={styles.categoryName}>{cat.name}</Text>
                      <Text style={styles.categoryCount}>{cat.count}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>
                  {selectedCategory === 'الكل'
                    ? 'أحدث المنتجات النيونية'
                    : `منتجات ${selectedCategory}`}
                </Text>
                <Text style={styles.countBadge}>
                  {filteredProducts.length} منتج
                </Text>
              </View>

              <View style={styles.productsGrid}>
                {filteredProducts.map((product) => {
                  const isFav = favorites.includes(product.id);
                  return (
                    <View key={product.id} style={styles.productCard}>
                      <View
                        style={[
                          styles.productThumb,
                          { borderColor: product.accent },
                        ]}
                      >
                        <View style={styles.productTopBadges}>
                          <Text style={styles.productTag}>{product.tag}</Text>
                          <TouchableOpacity
                            onPress={() => toggleFavorite(product.id)}
                          >
                            <Text
                              style={[
                                styles.favHeart,
                                {
                                  color: isFav
                                    ? NEON_THEME.magentaBright
                                    : '#FFF',
                                },
                              ]}
                            >
                              {isFav ? '♥' : '♡'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                        <Text style={styles.productRate}>★ {product.rating}</Text>
                      </View>

                      <Text style={styles.productCategory}>
                        {product.category}
                      </Text>
                      <Text style={styles.productName} numberOfLines={2}>
                        {product.name}
                      </Text>

                      <View style={styles.priceRow}>
                        <Text style={styles.productPrice}>
                          {product.price.toLocaleString()} ج.م
                        </Text>
                        <Text style={styles.productOldPrice}>
                          {product.oldPrice.toLocaleString()}
                        </Text>
                      </View>

                      <TouchableOpacity
                        style={[styles.addBtn, !storeActive && styles.disabledBtn]}
                        onPress={() => addToCart(product.id)}
                      >
                        <Text style={styles.addBtnText}>
                          {storeActive ? 'أضف إلى السلة' : 'متوقف مؤقتاً'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[
            styles.bottomTab,
            currentScreen === 'home' && styles.bottomTabActive,
          ]}
          onPress={() => setNavHistory(['home'])}
        >
          <Text style={styles.bottomTabText} numberOfLines={1}>
            الرئيسية
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.bottomTab,
            currentScreen === 'reels' && styles.bottomTabActive,
          ]}
          onPress={() => navigateTo('reels')}
        >
          <Text style={styles.bottomTabText} numberOfLines={1}>
            الريلز ♥
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.bottomTab,
            currentScreen === 'orders' && styles.bottomTabActive,
          ]}
          onPress={() => navigateTo('orders')}
        >
          <Text style={styles.bottomTabText} numberOfLines={1}>
            الطلبات ({orders.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.bottomTab,
            (currentScreen === 'profile' || currentScreen === 'admin') &&
              styles.bottomTabActive,
          ]}
          onPress={() => navigateTo('profile')}
        >
          <Text style={styles.bottomTabText} numberOfLines={1}>
            حسابي
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: NEON_THEME.bgPrimary,
  },
  header: {
    backgroundColor: NEON_THEME.bgSecondary,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: NEON_THEME.cardBorder,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  brandBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
    flexShrink: 1,
  },
  brandTextWrap: {
    flex: 1,
    flexShrink: 1,
  },
  brandDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: NEON_THEME.magentaBright,
  },
  brandTitle: {
    color: NEON_THEME.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  brandSubtitle: {
    color: NEON_THEME.textMuted,
    fontSize: 10,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 0,
  },
  pausedBanner: {
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    borderWidth: 1,
    borderColor: NEON_THEME.warning,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 8,
  },
  pausedBannerText: {
    color: NEON_THEME.warning,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'right',
  },
  noticeBanner: {
    backgroundColor: 'rgba(34, 197, 94, 0.14)',
    borderWidth: 1,
    borderColor: NEON_THEME.success,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 8,
  },
  noticeBannerText: {
    color: NEON_THEME.success,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'right',
  },
  disabledBtn: {
    opacity: 0.5,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(147, 51, 234, 0.25)',
    borderWidth: 1,
    borderColor: NEON_THEME.purpleBright,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 10,
  },
  backBtnIcon: {
    color: NEON_THEME.textPrimary,
    fontSize: 12,
    fontWeight: 'bold',
  },
  backBtnText: {
    color: NEON_THEME.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  favHeaderBtn: {
    backgroundColor: 'rgba(236, 72, 153, 0.18)',
    borderWidth: 1,
    borderColor: NEON_THEME.magentaBright,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 10,
  },
  favHeaderText: {
    color: NEON_THEME.magentaBright,
    fontSize: 11,
    fontWeight: '800',
  },
  cartBadgeBtn: {
    backgroundColor: NEON_THEME.purple,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: NEON_THEME.magentaBright,
  },
  cartBadgeText: {
    color: NEON_THEME.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.35)',
  },
  searchIcon: {
    color: NEON_THEME.magentaBright,
    fontSize: 18,
    marginEnd: 8,
  },
  searchInput: {
    flex: 1,
    color: NEON_THEME.textPrimary,
    paddingVertical: 9,
    fontSize: 13,
    textAlign: 'right',
  },
  clearBtn: {
    color: NEON_THEME.textMuted,
    fontSize: 14,
    paddingHorizontal: 6,
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 28,
    gap: 18,
  },
  statusPill: {
    backgroundColor: 'rgba(236, 72, 153, 0.22)',
    color: NEON_THEME.magentaBright,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
  },
  stepsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  stepBox: {
    width: '48%',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    padding: 8,
  },
  stepBoxActive: {
    backgroundColor: 'rgba(147, 51, 234, 0.24)',
    borderColor: NEON_THEME.magentaBright,
  },
  stepLabel: {
    color: NEON_THEME.textPrimary,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'right',
  },
  walletAmount: {
    color: NEON_THEME.magentaBright,
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    paddingVertical: 8,
  },
  reelStage: {
    minHeight: 270,
    borderRadius: 22,
    backgroundColor: '#1B0738',
    borderWidth: 1.5,
    padding: 18,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  reelTopMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reelBadge: {
    backgroundColor: 'rgba(236, 72, 153, 0.25)',
    color: NEON_THEME.textPrimary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    fontSize: 11,
    fontWeight: '700',
  },
  reelProductTag: {
    color: NEON_THEME.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  reelCenterHint: {
    color: NEON_THEME.textMuted,
    fontSize: 13,
    textAlign: 'center',
    marginVertical: 24,
  },
  reelBottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  reelTextCol: {
    flex: 1,
    gap: 4,
  },
  reelTitle: {
    color: NEON_THEME.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'right',
  },
  reelLikesCount: {
    color: NEON_THEME.magentaBright,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
  },
  heartActionBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1.5,
    borderColor: NEON_THEME.magentaBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartActionBtnActive: {
    backgroundColor: NEON_THEME.magenta,
  },
  heartActionIcon: {
    color: NEON_THEME.textPrimary,
    fontSize: 22,
  },
  heartsLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  floatingHeart: {
    position: 'absolute',
    fontSize: 26,
    fontWeight: 'bold',
  },
  reelNavRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  secondaryNeonBtn: {
    flex: 1,
    minWidth: 92,
    backgroundColor: NEON_THEME.cardBg,
    borderWidth: 1,
    borderColor: NEON_THEME.cardBorder,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryNeonBtnText: {
    color: NEON_THEME.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  cardSubHeading: {
    color: NEON_THEME.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'right',
  },
  formInput: {
    backgroundColor: 'rgba(9, 3, 20, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.45)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: NEON_THEME.textPrimary,
    fontSize: 13,
    textAlign: 'right',
  },
  cartItemBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  deleteMiniBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderWidth: 1,
    borderColor: NEON_THEME.danger,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  deleteMiniBtnText: {
    color: NEON_THEME.danger,
    fontSize: 11,
    fontWeight: '700',
  },
  dangerText: {
    color: NEON_THEME.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  qtyControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: NEON_THEME.purple,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    color: NEON_THEME.textPrimary,
    fontSize: 15,
    fontWeight: 'bold',
  },
  qtyValue: {
    color: NEON_THEME.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  summaryBox: {
    gap: 6,
    paddingTop: 6,
  },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    color: NEON_THEME.textSecondary,
    fontSize: 12,
  },
  summaryVal: {
    color: NEON_THEME.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  summaryLineTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(236, 72, 153, 0.35)',
  },
  totalLabel: {
    color: NEON_THEME.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  totalVal: {
    color: NEON_THEME.magentaBright,
    fontSize: 15,
    fontWeight: '800',
  },
  confirmOrderBtn: {
    backgroundColor: NEON_THEME.magenta,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  confirmOrderBtnText: {
    color: NEON_THEME.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  receiptCard: {
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
    borderWidth: 1,
    borderColor: NEON_THEME.success,
    borderRadius: 16,
    padding: 14,
    gap: 6,
  },
  receiptTitle: {
    color: NEON_THEME.success,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'right',
  },
  receiptText: {
    color: NEON_THEME.textPrimary,
    fontSize: 12,
    textAlign: 'right',
  },
  bannerCard: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: NEON_THEME.magentaBright,
    backgroundColor: '#240944',
  },
  bannerBgImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  bannerOverlay: {
    padding: 18,
    backgroundColor: 'rgba(15, 4, 30, 0.72)',
    gap: 10,
  },
  bannerTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bannerTag: {
    backgroundColor: 'rgba(236, 72, 153, 0.25)',
    borderWidth: 1,
    borderColor: NEON_THEME.magentaBright,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  bannerTagText: {
    color: NEON_THEME.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  studioBtn: {
    backgroundColor: NEON_THEME.purple,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: NEON_THEME.purpleBright,
  },
  studioBtnText: {
    color: NEON_THEME.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  bannerTitle: {
    color: NEON_THEME.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'right',
  },
  bannerSubtitle: {
    color: NEON_THEME.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'right',
  },
  bannerUrlInput: {
    backgroundColor: 'rgba(9, 3, 20, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(236, 72, 153, 0.45)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: NEON_THEME.textPrimary,
    fontSize: 12,
    textAlign: 'right',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  activeDot: {
    width: 22,
    backgroundColor: NEON_THEME.magentaBright,
  },
  sectionBlock: {
    gap: 12,
  },
  sectionCard: {
    backgroundColor: NEON_THEME.cardBg,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: NEON_THEME.cardBorder,
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    color: NEON_THEME.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  resetFilterText: {
    color: NEON_THEME.magentaBright,
    fontSize: 12,
    fontWeight: '700',
  },
  countBadge: {
    color: NEON_THEME.textMuted,
    fontSize: 12,
  },
  categoriesRow: {
    gap: 10,
    paddingVertical: 2,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: NEON_THEME.cardBg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: NEON_THEME.cardBorder,
  },
  categoryChipActive: {
    backgroundColor: NEON_THEME.purple,
    borderColor: NEON_THEME.magentaBright,
  },
  categoryIcon: {
    color: NEON_THEME.magentaBright,
    fontSize: 14,
  },
  categoryName: {
    color: NEON_THEME.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  categoryCount: {
    color: NEON_THEME.textMuted,
    fontSize: 11,
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  productCard: {
    width: '48%',
    backgroundColor: NEON_THEME.cardBg,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: NEON_THEME.cardBorder,
    gap: 8,
  },
  productThumb: {
    height: 92,
    borderRadius: 14,
    backgroundColor: 'rgba(147, 51, 234, 0.16)',
    borderWidth: 1,
    padding: 8,
    justifyContent: 'space-between',
  },
  productTopBadges: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productTag: {
    backgroundColor: 'rgba(236, 72, 153, 0.25)',
    color: NEON_THEME.textPrimary,
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
  favHeart: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  productRate: {
    color: NEON_THEME.warning,
    fontSize: 11,
    fontWeight: '700',
    alignSelf: 'flex-start',
  },
  productCategory: {
    color: NEON_THEME.textMuted,
    fontSize: 11,
  },
  productName: {
    color: NEON_THEME.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    minHeight: 38,
    textAlign: 'right',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  productPrice: {
    color: NEON_THEME.magentaBright,
    fontSize: 14,
    fontWeight: '800',
  },
  productOldPrice: {
    color: NEON_THEME.textMuted,
    fontSize: 11,
    textDecorationLine: 'line-through',
  },
  addBtn: {
    backgroundColor: NEON_THEME.purple,
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: NEON_THEME.purpleBright,
  },
  addBtnText: {
    color: NEON_THEME.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  cartItemTitle: {
    color: NEON_THEME.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  cartItemPrice: {
    color: NEON_THEME.magentaBright,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyText: {
    color: NEON_THEME.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: NEON_THEME.bgSecondary,
    borderTopWidth: 1,
    borderTopColor: NEON_THEME.cardBorder,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 6,
  },
  bottomTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  bottomTabActive: {
    backgroundColor: NEON_THEME.purple,
    borderWidth: 1,
    borderColor: NEON_THEME.magentaBright,
  },
  bottomTabText: {
    color: NEON_THEME.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
});
