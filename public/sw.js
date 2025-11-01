/**
 * SERVICE WORKER
 * PWA Offline Cache Strategy
 */

const CACHE_NAME = 'goksu-anket-v1.0.0';
const OFFLINE_CACHE = 'goksu-anket-offline-v1';

// Cache edilecek statik dosyalar
const STATIC_CACHE_FILES = [
  '/',
  '/index.html',
  '/style.css',
  '/manifest.json',
  '/js/app.js',
  '/js/storage.js',
  '/js/survey-definition.js',
  '/js/photo-upload.js',
  '/js/pdf-export.js',
  '/js/devtools.js',
  // CDN kaynakları (offline için önemli)
  'https://unpkg.com/survey-core@1.9.131/survey.core.min.js',
  'https://unpkg.com/survey-core@1.9.131/defaultV2.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.31/jspdf.plugin.autotable.min.js'
];

// API endpoints (cache stratejisi farklı)
const API_ENDPOINTS = [
  '/api/health',
  '/api/sync'
];

// ===== INSTALL EVENT =====
self.addEventListener('install', (event) => {
  console.log('🔧 Service Worker yükleniyor...');

  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('📦 Cache açıldı:', CACHE_NAME);

      // Statik dosyaları cache'le
      return cache.addAll(STATIC_CACHE_FILES).then(() => {
        console.log('✓ Statik dosyalar cache\'lendi');
      }).catch((error) => {
        console.error('❌ Cache hatası:', error);
        // Hata olsa bile devam et
        return Promise.resolve();
      });
    })
  );

  // Hemen aktifleştir
  self.skipWaiting();
});

// ===== ACTIVATE EVENT =====
self.addEventListener('activate', (event) => {
  console.log('✅ Service Worker aktif');

  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          // Eski cache'leri temizle
          if (cacheName !== CACHE_NAME && cacheName !== OFFLINE_CACHE) {
            console.log('🗑️ Eski cache siliniyor:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );

  // Tüm client'ları kontrol et
  return self.clients.claim();
});

// ===== FETCH EVENT =====
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // API istekleri için özel strateji
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleAPIRequest(request));
    return;
  }

  // Upload istekleri için (fotoğraflar)
  if (url.pathname.startsWith('/uploads/')) {
    event.respondWith(handleUploadRequest(request));
    return;
  }

  // Diğer istekler için cache-first stratejisi
  event.respondWith(handleStaticRequest(request));
});

/**
 * API İstekleri - Network First (Cache Fallback)
 */
async function handleAPIRequest(request) {
  try {
    // Önce network'e git
    const networkResponse = await fetch(request);

    // Başarılıysa cache'e kaydet
    if (networkResponse.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }

    return networkResponse;
  } catch (error) {
    // Network hatası - cache'den dön
    console.log('📴 Offline - cache\'den dönülüyor:', request.url);

    const cachedResponse = await caches.match(request);

    if (cachedResponse) {
      return cachedResponse;
    }

    // Cache'de de yoksa offline response
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Offline - network bağlantısı yok',
        offline: true
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

/**
 * Upload İstekleri - Network First
 */
async function handleUploadRequest(request) {
  try {
    // Network'e git
    const networkResponse = await fetch(request);

    // Başarılıysa cache'e kaydet
    if (networkResponse.ok) {
      const cache = await caches.open(OFFLINE_CACHE);
      cache.put(request, networkResponse.clone());
    }

    return networkResponse;
  } catch (error) {
    // Cache'den dön
    const cachedResponse = await caches.match(request);

    if (cachedResponse) {
      return cachedResponse;
    }

    // Placeholder resim döndür
    return new Response(null, { status: 404 });
  }
}

/**
 * Statik Dosyalar - Cache First (Network Fallback)
 */
async function handleStaticRequest(request) {
  // Önce cache'e bak
  const cachedResponse = await caches.match(request);

  if (cachedResponse) {
    console.log('💾 Cache\'den:', request.url);
    return cachedResponse;
  }

  // Cache'de yoksa network'e git
  try {
    const networkResponse = await fetch(request);

    // Başarılıysa cache'e kaydet
    if (networkResponse.ok) {
      const cache = await caches.open(OFFLINE_CACHE);
      cache.put(request, networkResponse.clone());
    }

    return networkResponse;
  } catch (error) {
    console.error('❌ Fetch hatası:', error);

    // Offline sayfası göster (opsiyonel)
    if (request.destination === 'document') {
      return caches.match('/');
    }

    return new Response('Offline - Kaynak bulunamadı', {
      status: 503,
      statusText: 'Service Unavailable'
    });
  }
}

// ===== BACKGROUND SYNC =====
self.addEventListener('sync', (event) => {
  console.log('🔄 Background Sync:', event.tag);

  if (event.tag === 'sync-surveys') {
    event.waitUntil(syncSurveys());
  }
});

/**
 * Anketleri senkronize et
 */
async function syncSurveys() {
  try {
    console.log('🔄 Anketler senkronize ediliyor...');

    // localStorage'dan veriyi al
    const data = await getLocalStorageData();

    if (!data || !data.anketor_profile?.email) {
      console.log('⚠️ Profil yok, sync atlanıyor');
      return;
    }

    // API'ye gönder
    const response = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: data.anketor_profile.email,
        data: data
      })
    });

    if (response.ok) {
      console.log('✓ Background sync başarılı');
    } else {
      console.error('❌ Background sync hatası');
    }
  } catch (error) {
    console.error('❌ Sync hatası:', error);
  }
}

/**
 * localStorage verilerini al (IndexedDB üzerinden)
 * Not: Service Worker'dan localStorage'a doğrudan erişim yok
 */
async function getLocalStorageData() {
  // Client'lardan veriyi al
  const clients = await self.clients.matchAll();

  if (clients.length > 0) {
    // İlk client'a mesaj gönder
    return new Promise((resolve) => {
      const messageChannel = new MessageChannel();

      messageChannel.port1.onmessage = (event) => {
        resolve(event.data);
      };

      clients[0].postMessage(
        { type: 'GET_STORAGE_DATA' },
        [messageChannel.port2]
      );
    });
  }

  return null;
}

// ===== PUSH NOTIFICATIONS (opsiyonel) =====
self.addEventListener('push', (event) => {
  const data = event.data?.json() || {};

  const options = {
    body: data.body || 'Yeni bildirim',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    vibrate: [200, 100, 200],
    data: data
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'Göksu Anket', options)
  );
});

// ===== MESSAGE EVENT =====
self.addEventListener('message', (event) => {
  console.log('💬 Message:', event.data);

  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => caches.delete(cacheName))
        );
      })
    );
  }
});

console.log('🚀 Service Worker yüklendi');
