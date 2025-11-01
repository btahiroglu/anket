/**
 * PHOTO UPLOAD MANAGER
 * Fotoğraf yükleme ve yönetimi
 */

class PhotoUploadManager {
  constructor(apiUrl = '/api') {
    this.apiUrl = apiUrl;
    this.storage = null; // App tarafından set edilecek
    this.maxFileSize = 5 * 1024 * 1024; // 5MB
    this.allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
  }

  /**
   * Storage manager'ı set et
   */
  setStorage(storage) {
    this.storage = storage;
  }

  /**
   * Fotoğraf yükle (multipart)
   */
  async uploadPhoto(surveyId, photoFile, onProgress = null) {
    try {
      // Validasyon
      if (!this.validateFile(photoFile)) {
        throw new Error('Geçersiz dosya formatı veya boyutu');
      }

      const survey = this.storage.getSurvey(surveyId);
      if (!survey) {
        throw new Error('Anket bulunamadı');
      }

      // FormData oluştur
      const formData = new FormData();
      formData.append('photo', photoFile);
      formData.append('ilce', survey.ilce || 'bilinmeyen');
      formData.append('farmer_name', survey.farmer_name || 'bilinmeyen');
      formData.append('survey_id', surveyId);

      console.log('📤 Fotoğraf yükleniyor:', photoFile.name);

      // XMLHttpRequest ile progress tracking
      const result = await this.uploadWithProgress(formData, onProgress);

      if (result.success) {
        // localStorage'a ekle
        this.storage.addPhoto(surveyId, result.filename);
        console.log('✓ Fotoğraf yüklendi:', result.filename);
        return result;
      } else {
        throw new Error(result.error || 'Yükleme başarısız');
      }

    } catch (error) {
      console.error('❌ Fotoğraf yükleme hatası:', error);
      throw error;
    }
  }

  /**
   * Progress tracking ile upload
   */
  uploadWithProgress(formData, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      // Progress event
      if (onProgress && xhr.upload) {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const percent = Math.round((e.loaded / e.total) * 100);
            onProgress(percent);
          }
        });
      }

      // Load event
      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          try {
            const result = JSON.parse(xhr.responseText);
            resolve(result);
          } catch (error) {
            reject(new Error('Geçersiz sunucu yanıtı'));
          }
        } else {
          reject(new Error(`HTTP ${xhr.status}: ${xhr.statusText}`));
        }
      });

      // Error event
      xhr.addEventListener('error', () => {
        reject(new Error('Ağ hatası'));
      });

      // Abort event
      xhr.addEventListener('abort', () => {
        reject(new Error('Yükleme iptal edildi'));
      });

      // Send
      xhr.open('POST', `${this.apiUrl}/upload-photo`);
      xhr.send(formData);
    });
  }

  /**
   * Fotoğraf sil
   */
  async deletePhoto(surveyId, filename) {
    try {
      console.log('🗑️ Fotoğraf siliniyor:', filename);

      // Sunucudan sil
      const response = await fetch(`${this.apiUrl}/photo/${encodeURIComponent(filename)}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        // localStorage'dan sil
        this.storage.removePhoto(surveyId, filename);
        console.log('✓ Fotoğraf silindi:', filename);
        return true;
      } else {
        throw new Error('Silme başarısız');
      }

    } catch (error) {
      console.error('❌ Fotoğraf silme hatası:', error);
      // localStorage'dan yine de sil (offline durum)
      this.storage.removePhoto(surveyId, filename);
      throw error;
    }
  }

  /**
   * Dosya validasyonu
   */
  validateFile(file) {
    // Tip kontrolü
    if (!this.allowedTypes.includes(file.type)) {
      alert('❌ Sadece resim dosyaları (JPG, PNG, GIF) yüklenebilir');
      return false;
    }

    // Boyut kontrolü
    if (file.size > this.maxFileSize) {
      alert(`❌ Dosya boyutu çok büyük (Max: ${this.maxFileSize / 1024 / 1024}MB)`);
      return false;
    }

    return true;
  }

  /**
   * Fotoğraf önizleme oluştur
   */
  createPreview(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        resolve(e.target.result);
      };

      reader.onerror = () => {
        reject(new Error('Dosya okunamadı'));
      };

      reader.readAsDataURL(file);
    });
  }

  /**
   * Fotoğraf URL'i oluştur
   */
  getPhotoUrl(filename) {
    return `/uploads/${filename}`;
  }

  /**
   * Tüm fotoğrafları al
   */
  getSurveyPhotos(surveyId) {
    const survey = this.storage.getSurvey(surveyId);
    if (!survey || !survey.photos) {
      return [];
    }

    return survey.photos.map(filename => ({
      filename,
      url: this.getPhotoUrl(filename)
    }));
  }

  /**
   * Fotoğraf sayısını al
   */
  getPhotoCount(surveyId) {
    const survey = this.storage.getSurvey(surveyId);
    return survey?.photos?.length || 0;
  }

  /**
   * Çoklu fotoğraf yükle
   */
  async uploadMultiple(surveyId, files, onProgress = null) {
    const results = [];
    const total = files.length;

    for (let i = 0; i < total; i++) {
      const file = files[i];

      try {
        const result = await this.uploadPhoto(surveyId, file, (percent) => {
          if (onProgress) {
            const overallPercent = Math.round(((i + percent / 100) / total) * 100);
            onProgress(overallPercent, i + 1, total);
          }
        });

        results.push({ success: true, filename: result.filename, file: file.name });
      } catch (error) {
        results.push({ success: false, error: error.message, file: file.name });
      }
    }

    return results;
  }

  /**
   * Fotoğraf sıkıştır (opsiyonel - canvas kullanarak)
   */
  async compressImage(file, maxWidth = 1920, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        const img = new Image();

        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Resize
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          // Blob'a çevir
          canvas.toBlob(
            (blob) => {
              if (blob) {
                // File object oluştur
                const compressedFile = new File([blob], file.name, {
                  type: 'image/jpeg',
                  lastModified: Date.now()
                });
                resolve(compressedFile);
              } else {
                reject(new Error('Sıkıştırma başarısız'));
              }
            },
            'image/jpeg',
            quality
          );
        };

        img.onerror = () => reject(new Error('Resim yüklenemedi'));
        img.src = e.target.result;
      };

      reader.onerror = () => reject(new Error('Dosya okunamadı'));
      reader.readAsDataURL(file);
    });
  }

  /**
   * Format dosya boyutunu (human-readable)
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PhotoUploadManager;
}
