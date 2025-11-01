/**
 * DEVELOPER TOOLS
 * localStorage Inspector - Development & Debug
 */

class DevTools {
  constructor() {
    this.panel = null;
    this.editor = null;
    this.isOpen = false;
    this.storageKey = 'anketor_data';

    this.init();
  }

  /**
   * İlk başlatma
   */
  init() {
    this.panel = document.getElementById('devtools');
    this.editor = document.getElementById('devtoolsEditor');

    // Keyboard shortcut: Ctrl+Shift+D
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'D') {
        e.preventDefault();
        this.showButton();
      }
    });

    // Buttons
    document.getElementById('btnSaveDevtools')?.addEventListener('click', () => this.save());
    document.getElementById('btnClearDevtools')?.addEventListener('click', () => this.clear());
    document.getElementById('btnReloadDevtools')?.addEventListener('click', () => this.reload());
    document.getElementById('btnCloseDevtools')?.addEventListener('click', () => this.close());

    console.log('🛠️ DevTools hazır - Ctrl+Shift+D ile aktif edin');
  }

  /**
   * DevTools butonunu göster
   */
  showButton() {
    const btn = document.getElementById('btnDevTools');
    if (btn) {
      btn.style.display = 'block';
      this.showToast('🛠️ DevTools aktif! Butona tıklayın.', 'info');
    }
  }

  /**
   * Panel aç/kapat
   */
  toggle() {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  /**
   * Panel aç
   */
  open() {
    this.isOpen = true;
    this.panel.style.display = 'flex';
    this.load();
    console.log('🛠️ DevTools açıldı');
  }

  /**
   * Panel kapat
   */
  close() {
    this.isOpen = false;
    this.panel.style.display = 'none';
    console.log('🛠️ DevTools kapandı');
  }

  /**
   * localStorage'dan veriyi yükle
   */
  load() {
    try {
      const data = localStorage.getItem(this.storageKey);

      if (data) {
        // Pretty print JSON
        const parsed = JSON.parse(data);
        this.editor.value = JSON.stringify(parsed, null, 2);
      } else {
        this.editor.value = '// localStorage boş';
      }

      console.log('✓ localStorage yüklendi');
    } catch (error) {
      console.error('❌ Load hatası:', error);
      this.editor.value = `// HATA: ${error.message}\n\n${localStorage.getItem(this.storageKey)}`;
    }
  }

  /**
   * Veriyi localStorage'a kaydet
   */
  save() {
    try {
      const content = this.editor.value;

      // JSON validasyon
      const parsed = JSON.parse(content);

      // localStorage'a kaydet
      localStorage.setItem(this.storageKey, JSON.stringify(parsed, null, 2));

      this.showToast('✓ Kaydedildi! Sayfa yenileniyor...', 'success');

      // Sayfayı yenile
      setTimeout(() => {
        window.location.reload();
      }, 1000);

    } catch (error) {
      console.error('❌ Save hatası:', error);
      this.showToast(`❌ Geçersiz JSON: ${error.message}`, 'error');
    }
  }

  /**
   * Tüm veriyi temizle
   */
  clear() {
    if (confirm('⚠️ TÜM VERİLER SİLİNECEK!\n\nBu işlem geri alınamaz. Emin misiniz?')) {
      if (confirm('⚠️ SON UYARI!\n\nTüm anketler, profil ve fotoğraf bilgileri silinecek. Devam edilsin mi?')) {
        localStorage.removeItem(this.storageKey);
        this.showToast('🗑️ Tüm veriler silindi. Sayfa yenileniyor...', 'warning');

        setTimeout(() => {
          window.location.reload();
        }, 1000);
      }
    }
  }

  /**
   * Editörü yenile
   */
  reload() {
    this.load();
    this.showToast('🔄 Yenilendi', 'info');
  }

  /**
   * Toast mesajı göster
   */
  showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    if (!toast) return;

    toast.textContent = message;
    toast.className = `show ${type}`;

    setTimeout(() => {
      toast.className = '';
    }, 3000);
  }

  /**
   * JSON format (pretty print)
   */
  formatJSON() {
    try {
      const parsed = JSON.parse(this.editor.value);
      this.editor.value = JSON.stringify(parsed, null, 2);
      this.showToast('✓ Formatlandı', 'success');
    } catch (error) {
      this.showToast(`❌ Geçersiz JSON: ${error.message}`, 'error');
    }
  }

  /**
   * JSON validasyon
   */
  validateJSON() {
    try {
      JSON.parse(this.editor.value);
      this.showToast('✓ JSON geçerli', 'success');
      return true;
    } catch (error) {
      this.showToast(`❌ JSON hatası: ${error.message}`, 'error');
      return false;
    }
  }

  /**
   * İstatistik göster
   */
  showStats() {
    try {
      const data = JSON.parse(localStorage.getItem(this.storageKey));

      if (!data) {
        alert('Veri bulunamadı');
        return;
      }

      const stats = {
        'Versiyon': data.version,
        'Profil': data.anketor_profile?.name || 'Yok',
        'Email': data.anketor_profile?.email || 'Yok',
        'Toplam Anket': data.surveys?.length || 0,
        'Planlanan': data.surveys?.filter(s => s.status === 'planned').length || 0,
        'Devam Eden': data.surveys?.filter(s => s.status === 'in_progress').length || 0,
        'Tamamlanan': data.surveys?.filter(s => s.status === 'completed').length || 0,
        'Başarısız': data.surveys?.filter(s => s.status === 'failed').length || 0,
        'Toplam Fotoğraf': data.surveys?.reduce((acc, s) => acc + (s.photos?.length || 0), 0) || 0,
        'Son Güncelleme': data.last_updated || 'Bilinmiyor',
        'Storage Boyutu': this.getStorageSize()
      };

      const message = Object.entries(stats)
        .map(([key, value]) => `${key}: ${value}`)
        .join('\n');

      alert('📊 İstatistikler\n\n' + message);

    } catch (error) {
      alert('❌ Hata: ' + error.message);
    }
  }

  /**
   * localStorage boyutu
   */
  getStorageSize() {
    const data = localStorage.getItem(this.storageKey);
    if (!data) return '0 B';

    const bytes = new Blob([data]).size;
    const kb = (bytes / 1024).toFixed(2);
    return `${kb} KB`;
  }

  /**
   * Export to console
   */
  exportToConsole() {
    try {
      const data = JSON.parse(localStorage.getItem(this.storageKey));
      console.log('📦 localStorage Data:', data);
      this.showToast('✓ Console\'a yazıldı', 'success');
    } catch (error) {
      console.error('❌ Export hatası:', error);
    }
  }

  /**
   * Snapshot al (timestamp ile kaydet)
   */
  takeSnapshot() {
    try {
      const data = localStorage.getItem(this.storageKey);
      const timestamp = new Date().toISOString();
      const key = `anketor_snapshot_${timestamp}`;

      localStorage.setItem(key, data);
      console.log('📸 Snapshot alındı:', key);
      this.showToast(`📸 Snapshot: ${timestamp}`, 'success');

      // Snapshot listesi
      this.listSnapshots();

    } catch (error) {
      console.error('❌ Snapshot hatası:', error);
      this.showToast('❌ Snapshot hatası', 'error');
    }
  }

  /**
   * Snapshot listesi
   */
  listSnapshots() {
    const snapshots = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('anketor_snapshot_')) {
        snapshots.push(key);
      }
    }

    if (snapshots.length > 0) {
      console.log('📸 Snapshot Listesi:', snapshots);
      return snapshots;
    } else {
      console.log('📸 Snapshot bulunamadı');
      return [];
    }
  }

  /**
   * Snapshot geri yükle
   */
  restoreSnapshot(key) {
    try {
      const snapshot = localStorage.getItem(key);

      if (!snapshot) {
        throw new Error('Snapshot bulunamadı');
      }

      localStorage.setItem(this.storageKey, snapshot);
      this.showToast('✓ Snapshot geri yüklendi', 'success');

      setTimeout(() => {
        window.location.reload();
      }, 1000);

    } catch (error) {
      console.error('❌ Restore hatası:', error);
      this.showToast('❌ Geri yükleme hatası', 'error');
    }
  }
}

// Global instance
let devtools;

// DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    devtools = new DevTools();
  });
} else {
  devtools = new DevTools();
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DevTools;
}
