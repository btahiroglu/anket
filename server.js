const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static dosyalar
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Dizinleri oluştur (yoksa)
const dataDir = path.join(__dirname, 'data');
const backupDir = path.join(dataDir, 'backups');
const uploadsDir = path.join(__dirname, 'uploads');

[dataDir, backupDir, uploadsDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`✓ Dizin oluşturuldu: ${dir}`);
  }
});

// Türkçe karakterleri temizle + dosya adı sanitize
function sanitizeFilename(str) {
  const turkishMap = {
    'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u',
    'Ç': 'C', 'Ğ': 'G', 'İ': 'I', 'Ö': 'O', 'Ş': 'S', 'Ü': 'U'
  };

  return str
    .replace(/[çğıöşüÇĞİÖŞÜ]/g, char => turkishMap[char] || char)
    .replace(/[^a-zA-Z0-9]/g, '_')
    .replace(/_+/g, '_')
    .toLowerCase();
}

// Multer yapılandırması (fotoğraf upload)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const { ilce, farmer_name } = req.body;
    const sanitized = sanitizeFilename(`${ilce}_${farmer_name}`);
    const timestamp = Date.now();
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${sanitized}_${timestamp}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Sadece resim dosyaları yüklenebilir (jpg, png, gif)'));
    }
  }
});

// ===== API ENDPOINTS =====

// 1. Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// 2. Sync - Veri yükleme (POST)
app.post('/api/sync', async (req, res) => {
  try {
    const { email, data } = req.body;

    if (!email || !data) {
      return res.status(400).json({
        success: false,
        error: 'Email ve data gerekli'
      });
    }

    // Email'i dosya adına çevir
    const filename = sanitizeFilename(email.replace('@', '_at_')) + '.json';
    const filepath = path.join(dataDir, filename);

    // Mevcut dosya varsa backup al
    if (fs.existsSync(filepath)) {
      const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
      const backupFilename = `${sanitizeFilename(email.replace('@', '_at_'))}_${timestamp}.json`;
      const backupPath = path.join(backupDir, backupFilename);

      fs.copyFileSync(filepath, backupPath);
      console.log(`✓ Backup oluşturuldu: ${backupFilename}`);
    }

    // Yeni veriyi kaydet
    fs.writeFileSync(filepath, JSON.stringify(data, null, 2), 'utf8');

    console.log(`✓ Senkronize edildi: ${email}`);

    res.json({
      success: true,
      synced_at: new Date().toISOString()
    });

  } catch (error) {
    console.error('Sync hatası:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 3. Sync - Veri indirme (GET)
app.get('/api/sync/:email', (req, res) => {
  try {
    const { email } = req.params;
    const filename = sanitizeFilename(email.replace('@', '_at_')) + '.json';
    const filepath = path.join(dataDir, filename);

    if (!fs.existsSync(filepath)) {
      return res.status(404).json({
        success: false,
        error: 'Veri bulunamadı'
      });
    }

    const data = JSON.parse(fs.readFileSync(filepath, 'utf8'));

    console.log(`✓ Veri indirildi: ${email}`);
    res.json(data);

  } catch (error) {
    console.error('Sync indirme hatası:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 4. Fotoğraf upload
app.post('/api/upload-photo', upload.single('photo'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Fotoğraf yüklenmedi'
      });
    }

    const { ilce, farmer_name, survey_id } = req.body;

    console.log(`✓ Fotoğraf yüklendi: ${req.file.filename} (Anket: ${survey_id})`);

    res.json({
      success: true,
      filename: req.file.filename,
      url: `/uploads/${req.file.filename}`,
      size: req.file.size,
      uploaded_at: new Date().toISOString()
    });

  } catch (error) {
    console.error('Fotoğraf upload hatası:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 5. Fotoğraf silme (opsiyonel - cleanup için)
app.delete('/api/photo/:filename', (req, res) => {
  try {
    const { filename } = req.params;
    const filepath = path.join(uploadsDir, filename);

    if (!fs.existsSync(filepath)) {
      return res.status(404).json({
        success: false,
        error: 'Dosya bulunamadı'
      });
    }

    fs.unlinkSync(filepath);
    console.log(`✓ Fotoğraf silindi: ${filename}`);

    res.json({
      success: true,
      deleted_at: new Date().toISOString()
    });

  } catch (error) {
    console.error('Fotoğraf silme hatası:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint bulunamadı'
  });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error('Sunucu hatası:', err);
  res.status(500).json({
    success: false,
    error: err.message
  });
});

// Sunucuyu başlat
app.listen(PORT, () => {
  console.clear();
  console.log('\n' + '='.repeat(60));
  console.log('🌱  GÖKSU TAŞELİ HAVZASI ANKET SİSTEMİ');
  console.log('='.repeat(60));
  console.log(`📡  Server: http://localhost:${PORT}`);
  console.log(`📂  Data: ${dataDir}`);
  console.log(`📷  Uploads: ${uploadsDir}`);
  console.log(`🔄  Endpoints:`);
  console.log(`    GET  /api/health`);
  console.log(`    POST /api/sync`);
  console.log(`    GET  /api/sync/:email`);
  console.log(`    POST /api/upload-photo`);
  console.log(`    DEL  /api/photo/:filename`);
  console.log('='.repeat(60));
  console.log(`✓  Hazır! Tarayıcınızda http://localhost:${PORT} adresini açın\n`);
});
