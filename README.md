# 🌱 Göksu Taşeli Havzası Anket Sistemi

Tarım sahası anketörleri için **offline-first** Progressive Web App (PWA). Anketörler sahada internet olmadan anket planlayıp doldurabilir, localStorage'a kaydeder, internet bulunca otomatik sunucuya senkronize eder.

## 🎯 Özellikler

- ✅ **Offline-First**: İnternet olmadan anket doldurma
- 🔄 **Otomatik Senkronizasyon**: Online olunca veriler sunucuya aktarılır
- 📋 **Anket Yaşam Döngüsü**: Planlanan → Devam Eden → Tamamlanan → Başarısız
- 📷 **Fotoğraf Yükleme**: Anketlere fotoğraf ekleme (5MB, jpg/png/gif)
- 📄 **PDF Export**: Tamamlanmış anketleri PDF'e dönüştürme
- 💾 **Yedekleme**: JSON formatında yedek alma/geri yükleme
- 🛠️ **DevTools**: localStorage inspector (geliştiriciler için)
- 🌐 **PWA**: Mobil cihazlara kurulabilir, uygulama gibi çalışır

## 📦 Teknoloji Stack

### Backend
- **Node.js** + **Express.js**
- **Multer** (fotoğraf upload)
- File-based storage (JSON + fotoğraflar)
- Port: 3000

### Frontend
- **Vanilla JavaScript** (framework yok)
- **SurveyJS Core** (MIT License) - anket form engine
- **jsPDF** + **jsPDF-autotable** (PDF export)
- **Service Worker** (offline cache)
- **localStorage** (unified JSON storage)

## 🚀 Kurulum

### 1. Gereksinimler
- Node.js 16+ ve npm

### 2. Bağımlılıkları Yükle
```bash
npm install
```

### 3. Sunucuyu Başlat

**Development (nodemon ile):**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

Sunucu `http://localhost:3000` adresinde çalışacak.

### 4. Tarayıcıda Aç
```
http://localhost:3000
```

## 📁 Proje Yapısı

```
goksu-anket/
├── server.js                 # Express server + API
├── package.json
├── .gitignore
├── README.md
├── data/                     # JSON storage (auto-created)
│   ├── ahmet_at_example_com.json
│   └── backups/
├── uploads/                  # Fotoğraflar (auto-created)
│   └── konya_ahirli_mehmet_demir_1.jpg
└── public/                   # Frontend static files
    ├── index.html
    ├── style.css
    ├── manifest.json         # PWA manifest
    ├── sw.js                 # Service Worker
    ├── icons/
    │   ├── icon-192.png
    │   └── icon-512.png
    └── js/
        ├── app.js            # Ana orchestrator
        ├── storage.js        # localStorage manager
        ├── survey-definition.js  # SurveyJS schema
        ├── photo-upload.js
        ├── pdf-export.js
        └── devtools.js
```

## 🔌 API Endpoints

### 1. Health Check
```http
GET /api/health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-01-15T10:00:00Z",
  "uptime": 123.45
}
```

### 2. Senkronizasyon (Upload)
```http
POST /api/sync
Content-Type: application/json

{
  "email": "ahmet@example.com",
  "data": { /* full anketor_data */ }
}
```

**Response:**
```json
{
  "success": true,
  "synced_at": "2025-01-15T10:00:00Z"
}
```

### 3. Senkronizasyon (Download)
```http
GET /api/sync/:email
```

**Response:** Full anketor_data JSON veya 404

### 4. Fotoğraf Upload
```http
POST /api/upload-photo
Content-Type: multipart/form-data

{
  "photo": File,
  "ilce": "Konya Ahırlı",
  "farmer_name": "Mehmet Demir",
  "survey_id": "survey_123"
}
```

**Response:**
```json
{
  "success": true,
  "filename": "konya_ahirli_mehmet_demir_1736945123456.jpg",
  "url": "/uploads/konya_ahirli_mehmet_demir_1736945123456.jpg"
}
```

### 5. Fotoğraf Silme
```http
DELETE /api/photo/:filename
```

### 6. Fotoğraf Görüntüleme
```http
GET /uploads/:filename
```

## 💾 Veri Yapısı

### localStorage: `anketor_data`

```json
{
  "version": "1.0",
  "anketor_profile": {
    "name": "Ahmet Yılmaz",
    "email": "ahmet@example.com",
    "phone": "5551234567",
    "assigned_ilceler": ["Konya Ahırlı", "Konya Bozkır"],
    "created_at": "2025-01-15T10:00:00Z"
  },
  "surveys": [
    {
      "id": "survey_1736945123456",
      "status": "completed",
      "farmer_name": "Mehmet Demir",
      "farmer_phone": "5559876543",
      "ilce": "Konya Ahırlı",
      "notes": "Notlar...",
      "photos": ["konya_ahirli_mehmet_demir_1.jpg"],
      "created_at": "2025-01-15T10:00:00Z",
      "updated_at": "2025-01-15T15:30:00Z",
      "started_at": "2025-01-15T10:00:00Z",
      "completed_at": "2025-01-15T15:30:00Z",
      "data": {
        "anketor": "Ahmet Yılmaz",
        "tarih": "2025-01-15",
        "gorusulen": "Mehmet Demir",
        "tc_kimlik": "12345678901",
        "ilce": ["Konya Ahırlı"],
        "ifad_destekler": [
          {
            "destek_adi": "Badem",
            "demo_yil": "2023",
            "hibe_yil": "2021"
          }
        ]
      }
    }
  ],
  "last_updated": "2025-01-15T15:30:00Z"
}
```

### Survey Status Flow
```
planned → in_progress → completed
                     ↘ failed
```

## 📱 Kullanım

### İlk Kurulum (Anketör Profili)

1. Uygulamayı ilk açtığınızda **Ayarlar** modalı açılır
2. Bilgileri doldurun:
   - Ad Soyad
   - E-posta (önemli - senkronizasyon için kullanılır)
   - Telefon
   - Çalışma ilçeleriniz (11 seçenek)
3. **Kaydet** butonuna tıklayın

### Yeni Anket Planlama

1. **➕ Yeni Anket Planla** butonuna tıklayın
2. Çiftçi bilgilerini girin:
   - Ad Soyad (zorunlu)
   - Telefon
   - Adres
   - İlçe (zorunlu - profilinizde seçtiğiniz ilçeler)
   - Planlanan tarih
   - Notlar
3. **✅ Planla** butonuna tıklayın
4. Anket "Planlanan" listesine eklenir

### Anket Doldurma

1. **Planlanan** listesinden anket kartına tıklayın
2. **▶️ Başla** butonuna tıklayın
3. SurveyJS formu açılır - 3 sayfa:
   - **Sayfa 1:** Temel bilgiler (otomatik doldurulur)
   - **Sayfa 2:** İl-İlçe
   - **Sayfa 3:** IFAD Destekleri (dinamik panel)
4. Formu doldurup **✅ Anketi Tamamla** butonuna tıklayın
5. Anket "Tamamlanan" listesine taşınır

### Fotoğraf Ekleme

1. Herhangi bir anket kartında **📷 Fotoğraf** butonuna tıklayın
2. **📷 Fotoğraf Ekle** butonuna tıklayın
3. Fotoğraf seçin (5MB max, jpg/png/gif)
4. Online olmanız gerekir (fotoğraflar sunucuya yüklenir)

### PDF Export

1. Tamamlanmış ankette **📄 PDF** butonuna tıklayın
2. PDF otomatik indirilir

### Yedekleme

- **💾 Yedek İndir**: Tüm verileri JSON olarak indirir
- **📤 Yedek Yükle**: JSON dosyasından veri geri yükler (dikkatli - tüm veriyi değiştirir)

### Offline Kullanım

1. Uygulama **Service Worker** ile çalışır
2. Offline olduğunuzda:
   - Anket doldurabilirsiniz ✅
   - localStorage'a kaydedilir ✅
   - Fotoğraf yükleyemezsiniz ❌ (online gerekli)
3. Online olunca:
   - Veriler otomatik senkronize edilir ✅

## 🛠️ DevTools

Geliştiriciler için localStorage inspector:

1. **Ctrl+Shift+D** tuş kombinasyonu ile **🛠️ DevTools** butonu görünür
2. Butona tıklayın
3. localStorage JSON'unu görebilir/düzenleyebilirsiniz
4. **💾 Kaydet**: JSON'u localStorage'a kaydeder ve sayfayı yeniler
5. **🗑️ Temizle**: Tüm veriyi siler (dikkatli!)
6. **🔄 Yenile**: Editörü yeniden yükler

## 🌍 İlçe Listesi

11 ilçe:
1. Karaman Merkez Köyleri
2. Karaman Ermenek
3. Karaman Başyayla
4. Karaman Sarıveliler
5. Konya Ahırlı
6. Konya Akören
7. Konya Bozkır
8. Konya Taşkent
9. Konya Hadim
10. Konya Yalıhüyük
11. Konya Güneysınır

## 🌾 IFAD Destek Türleri

19 destek türü:
- Badem
- Bağ
- Ceviz
- Çilek Bahçesi Kurulumu
- Elektrikli Çit
- Entegre Mücadele
- Feromon Çubuğu
- Fiğ Tohumu
- İyi Tarım Uygulamaları
- Mantar Serası
- Güneş Enerjili Sulama Sistemi
- Küçük Ölçekli Güneş Enerjili Sulama
- Macar Fiğ
- Mevcut Bağların İyileştirilmesi
- Meyve Fidanı
- Nohut Tohumu
- Sebze Serası
- Sözleşmeli Tarım (nohut)
- Tıbbi Aromatik Bitki Bahçeleri

## 🚢 Deployment

### Production Ortamı

1. **Environment Variables** (opsiyonel):
```bash
PORT=3000
NODE_ENV=production
```

2. **PM2 ile çalıştırma** (önerilir):
```bash
npm install -g pm2
pm2 start server.js --name goksu-anket
pm2 save
pm2 startup
```

3. **Nginx Reverse Proxy** (opsiyonel):
```nginx
server {
  listen 80;
  server_name anket.example.com;

  location / {
    proxy_pass http://localhost:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
  }
}
```

### HTTPS (SSL)

PWA'ların HTTPS gerektirdiğini unutmayın (localhost hariç). **Let's Encrypt** kullanabilirsiniz:

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d anket.example.com
```

## 🔒 Güvenlik

- ⚠️ **ÜRETİM ORTAMI İÇİN:**
  - Authentication ekleyin (JWT, session vb.)
  - Rate limiting uygulayın
  - Input validation yapın
  - CORS ayarlarını düzenleyin
  - Dosya upload limitlerini ayarlayın
  - HTTPS kullanın

- **Mevcut Korumalar:**
  - Multer file size limit (5MB)
  - File type validation (jpg, png, gif)
  - Express JSON body limit (10MB)
  - Türkçe karakter sanitization

## 📊 İstatistikler

Ana sayfada her status için sayaç gösterilir:
- 📋 Planlanan
- 🔄 Devam Eden
- ✅ Tamamlanan
- ❌ Başarısız

## 🐛 Sorun Giderme

### Anketler senkronize edilmiyor
- Internet bağlantınızı kontrol edin
- Profil e-postasını kontrol edin
- Browser console'da hata olup olmadığına bakın
- DevTools ile localStorage'ı kontrol edin

### Fotoğraf yüklenmiyor
- Online olduğunuzdan emin olun
- Dosya boyutu 5MB'dan küçük olmalı
- Dosya formatı jpg/png/gif olmalı
- Server'ın çalıştığından emin olun

### Service Worker güncellenmiyor
- Hard refresh yapın: `Ctrl+Shift+R` (Windows/Linux) veya `Cmd+Shift+R` (Mac)
- Browser cache'ini temizleyin
- DevTools > Application > Service Workers > Unregister

## 📝 Lisans

MIT License

## 👥 Katkıda Bulunanlar

Göksu Taşeli Havzası Projesi - IFAD

---

**Yapım:** 2025 | **Versiyon:** 1.0.0