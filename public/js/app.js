/**
 * MAIN APPLICATION
 * Ana uygulama orchestrator
 */

class App {
  constructor() {
    this.storage = new StorageManager();
    this.photoManager = new PhotoUploadManager();
    this.pdfManager = new PDFExportManager();

    this.photoManager.setStorage(this.storage);
    this.pdfManager.setStorage(this.storage);

    this.currentSurvey = null;
    this.surveyInstance = null;

    this.init();
  }

  /**
   * Uygulama başlatma
   */
  async init() {
    console.log('🚀 Uygulama başlatılıyor...');

    // Profil kontrolü
    if (!this.storage.hasProfile()) {
      console.log('⚠️ Profil yok - ayarlar açılıyor');
      this.showSettings(true); // required
    } else {
      console.log('✓ Profil bulundu:', this.storage.getProfile().name);
      this.renderMainView();
    }

    // Event listeners
    this.setupEventListeners();

    // Online/offline status
    this.updateOnlineStatus();

    // İlk sync dene
    setTimeout(() => {
      this.storage.syncToServer();
    }, 2000);

    console.log('✓ Uygulama hazır!');
  }

  /**
   * Event listener'ları kur
   */
  setupEventListeners() {
    // Settings
    document.getElementById('btnSettings')?.addEventListener('click', () => this.showSettings());
    document.getElementById('closeSettings')?.addEventListener('click', () => this.closeSettings());
    document.getElementById('settingsForm')?.addEventListener('submit', (e) => this.saveSettings(e));

    // New Survey
    document.getElementById('btnNewSurvey')?.addEventListener('click', () => this.showNewSurvey());
    document.getElementById('closeNewSurvey')?.addEventListener('click', () => this.closeNewSurvey());
    document.getElementById('newSurveyForm')?.addEventListener('submit', (e) => this.createSurvey(e));

    // Backup/Restore
    document.getElementById('btnBackup')?.addEventListener('click', () => this.backup());
    document.getElementById('btnRestore')?.addEventListener('click', () => this.showRestoreDialog());
    document.getElementById('restoreInput')?.addEventListener('change', (e) => this.restore(e));

    // DevTools
    document.getElementById('btnDevTools')?.addEventListener('click', () => {
      if (window.devtools) {
        window.devtools.toggle();
      }
    });

    // Survey cancel
    document.getElementById('btnCancelSurvey')?.addEventListener('click', () => this.cancelSurvey());

    // Photo modal
    document.getElementById('closePhotoModal')?.addEventListener('click', () => this.closePhotoModal());
    document.getElementById('photoInput')?.addEventListener('change', (e) => this.handlePhotoSelect(e));

    // Survey detail modal
    document.getElementById('closeSurveyDetail')?.addEventListener('click', () => this.closeSurveyDetail());

    // Online/offline
    window.addEventListener('online', () => this.updateOnlineStatus());
    window.addEventListener('offline', () => this.updateOnlineStatus());

    console.log('✓ Event listeners kuruldu');
  }

  // ===== SETTINGS =====

  /**
   * Ayarlar modalını göster
   */
  showSettings(required = false) {
    const modal = document.getElementById('settingsModal');
    const profile = this.storage.getProfile();

    // Form doldur
    if (profile) {
      document.getElementById('settingsName').value = profile.name || '';
      document.getElementById('settingsEmail').value = profile.email || '';
      document.getElementById('settingsPhone').value = profile.phone || '';

      // İlçe checkboxları
      const checkboxes = document.querySelectorAll('#ilceCheckboxes input[type="checkbox"]');
      checkboxes.forEach(cb => {
        cb.checked = profile.assigned_ilceler?.includes(cb.value) || false;
      });
    }

    modal.classList.add('active');

    // Kapatmayı engelle (required)
    if (required) {
      document.getElementById('closeSettings').style.display = 'none';
    }
  }

  /**
   * Ayarlar modalını kapat
   */
  closeSettings() {
    document.getElementById('settingsModal').classList.remove('active');
  }

  /**
   * Ayarları kaydet
   */
  saveSettings(e) {
    e.preventDefault();

    const formData = new FormData(e.target);
    const ilceler = formData.getAll('ilce');

    if (ilceler.length === 0) {
      alert('⚠️ En az bir ilçe seçmelisiniz!');
      return;
    }

    const profile = {
      name: formData.get('name'),
      email: formData.get('email'),
      phone: formData.get('phone'),
      assigned_ilceler: ilceler
    };

    this.storage.saveProfile(profile);
    this.closeSettings();
    this.renderMainView();
    this.showToast('✓ Profil kaydedildi', 'success');

    // İlçe dropdown'ını güncelle
    this.updateIlceDropdown();
  }

  /**
   * İlçe dropdown'ını güncelle (yeni anket formu)
   */
  updateIlceDropdown() {
    const profile = this.storage.getProfile();
    const select = document.getElementById('surveyIlce');

    if (!select || !profile) return;

    // Mevcut seçenekleri temizle
    select.innerHTML = '<option value="">-- Seçiniz --</option>';

    // Profildeki ilçeleri ekle
    profile.assigned_ilceler?.forEach(ilce => {
      const option = document.createElement('option');
      option.value = ilce;
      option.textContent = ilce;
      select.appendChild(option);
    });
  }

  // ===== NEW SURVEY =====

  /**
   * Yeni anket modalını göster
   */
  showNewSurvey() {
    const profile = this.storage.getProfile();

    if (!profile) {
      this.showToast('⚠️ Önce profil oluşturun', 'warning');
      this.showSettings(true);
      return;
    }

    this.updateIlceDropdown();
    document.getElementById('newSurveyModal').classList.add('active');
    document.getElementById('newSurveyForm').reset();
  }

  /**
   * Yeni anket modalını kapat
   */
  closeNewSurvey() {
    document.getElementById('newSurveyModal').classList.remove('active');
  }

  /**
   * Yeni anket oluştur
   */
  createSurvey(e) {
    e.preventDefault();

    const formData = new FormData(e.target);
    const surveyData = {
      farmer_name: formData.get('farmer_name'),
      farmer_phone: formData.get('farmer_phone') || '',
      farmer_address: formData.get('farmer_address') || '',
      ilce: formData.get('ilce'),
      scheduled_date: formData.get('scheduled_date') || null,
      notes: formData.get('notes') || ''
    };

    const surveyId = this.storage.createSurvey(surveyData);

    if (surveyId) {
      this.showToast('✓ Anket planlandı', 'success');
      this.closeNewSurvey();
      this.renderMainView();
    } else {
      this.showToast('❌ Anket oluşturulamadı', 'error');
    }
  }

  // ===== SURVEY OPERATIONS =====

  /**
   * Anketi başlat
   */
  startSurvey(surveyId) {
    const survey = this.storage.getSurvey(surveyId);

    if (!survey) {
      this.showToast('❌ Anket bulunamadı', 'error');
      return;
    }

    // Status güncelle
    this.storage.startSurvey(surveyId);

    // SurveyJS aç
    this.openSurveyJS(surveyId);
  }

  /**
   * Ankete devam et
   */
  continueSurvey(surveyId) {
    this.openSurveyJS(surveyId);
  }

  /**
   * SurveyJS'i aç ve render et
   */
  openSurveyJS(surveyId) {
    const survey = this.storage.getSurvey(surveyId);
    const profile = this.storage.getProfile();

    if (!survey) {
      this.showToast('❌ Anket bulunamadı', 'error');
      return;
    }

    this.currentSurvey = surveyId;

    // SurveyJS instance oluştur
    this.surveyInstance = createSurveyInstance(profile, survey);

    // Complete event
    this.surveyInstance.onComplete.add((sender) => {
      this.onSurveyComplete(sender);
    });

    // Main view gizle, survey container göster
    document.getElementById('mainView').style.display = 'none';
    document.getElementById('surveyContainer').style.display = 'block';

    // Title
    document.getElementById('surveyTitle').textContent = `📝 Anket: ${survey.farmer_name}`;

    // Render
    this.surveyInstance.render('surveyJS');

    console.log('✓ Anket açıldı:', surveyId);
  }

  /**
   * Anket tamamlandığında
   */
  onSurveyComplete(sender) {
    const result = sender.data;

    console.log('✓ Anket tamamlandı:', result);

    // Storage'a kaydet
    this.storage.completeSurvey(this.currentSurvey, result);

    // UI'ı güncelle
    this.closeSurvey();
    this.renderMainView();
    this.showToast('✅ Anket tamamlandı ve kaydedildi!', 'success');

    // PDF'e çevir mi sor
    setTimeout(() => {
      if (confirm('✅ Anket tamamlandı!\n\nPDF olarak indirmek ister misiniz?')) {
        this.exportSurveyPDF(this.currentSurvey);
      }
    }, 500);

    this.currentSurvey = null;
    this.surveyInstance = null;
  }

  /**
   * Anketi iptal et
   */
  cancelSurvey() {
    if (confirm('⚠️ Anketi iptal etmek istediğinize emin misiniz?\n\nGirilen veriler kaydedilecek.')) {
      // Mevcut veriyi kaydet (partial save)
      if (this.surveyInstance && this.currentSurvey) {
        const currentData = this.surveyInstance.data;
        this.storage.updateSurvey(this.currentSurvey, { data: currentData });
      }

      this.closeSurvey();
      this.renderMainView();
      this.showToast('Anket kaydedildi (tamamlanmadı)', 'info');
    }
  }

  /**
   * Anket görünümünü kapat
   */
  closeSurvey() {
    document.getElementById('surveyContainer').style.display = 'none';
    document.getElementById('mainView').style.display = 'block';
  }

  /**
   * Anketi görüntüle (tamamlanmış)
   */
  viewSurvey(surveyId) {
    const survey = this.storage.getSurvey(surveyId);

    if (!survey || !survey.data) {
      this.showToast('❌ Anket verisi bulunamadı', 'error');
      return;
    }

    // Modal ile göster
    const modal = document.getElementById('surveyDetailModal');
    const content = document.getElementById('surveyDetailContent');

    let html = '<div class="survey-detail">';

    // Temel bilgiler
    html += '<h3>📋 Temel Bilgiler</h3>';
    html += '<table class="detail-table">';
    html += `<tr><td><strong>Anketör:</strong></td><td>${survey.data.anketor || ''}</td></tr>`;
    html += `<tr><td><strong>Tarih:</strong></td><td>${survey.data.tarih || ''}</td></tr>`;
    html += `<tr><td><strong>Görüşülen:</strong></td><td>${survey.data.gorusulen || ''}</td></tr>`;
    html += `<tr><td><strong>TC Kimlik:</strong></td><td>${survey.data.tc_kimlik || ''}</td></tr>`;
    html += `<tr><td><strong>Telefon:</strong></td><td>${survey.data.telefon || ''}</td></tr>`;
    html += `<tr><td><strong>İlçe:</strong></td><td>${Array.isArray(survey.data.ilce) ? survey.data.ilce.join(', ') : survey.data.ilce || ''}</td></tr>`;
    html += '</table>';

    // IFAD Destekleri
    if (survey.data.ifad_destekler && survey.data.ifad_destekler.length > 0) {
      html += '<h3>🌾 IFAD Destekleri</h3>';
      survey.data.ifad_destekler.forEach((destek, i) => {
        html += `<div class="destek-item">`;
        html += `<h4>${i + 1}. ${destek.destek_adi || 'Bilinmiyor'}</h4>`;
        html += `<p><strong>Demo Yılı:</strong> ${destek.demo_yil || '-'}</p>`;
        html += `<p><strong>Hibe Yılı:</strong> ${destek.hibe_yil || '-'}</p>`;
        html += `<p><strong>Hassas Alan:</strong> ${destek.hassas_yil || '-'}</p>`;
        if (destek.notlar) html += `<p><strong>Notlar:</strong> ${destek.notlar}</p>`;
        html += `</div>`;
      });
    }

    // Genel notlar
    if (survey.data.genel_notlar) {
      html += '<h3>📝 Genel Notlar</h3>';
      html += `<p>${survey.data.genel_notlar}</p>`;
    }

    // Fotoğraflar
    if (survey.photos && survey.photos.length > 0) {
      html += `<h3>📷 Fotoğraflar (${survey.photos.length})</h3>`;
      html += '<div class="photo-gallery">';
      survey.photos.forEach(photo => {
        html += `<div class="photo-item">`;
        html += `<img src="/uploads/${photo}" alt="${photo}" onclick="window.open('/uploads/${photo}', '_blank')">`;
        html += `</div>`;
      });
      html += '</div>';
    }

    // PDF export button
    html += '<div style="margin-top: 2rem;">';
    html += `<button class="btn-primary" onclick="app.exportSurveyPDF('${surveyId}')">📄 PDF İndir</button>`;
    html += '</div>';

    html += '</div>';

    content.innerHTML = html;
    modal.classList.add('active');
  }

  /**
   * Survey detail modalını kapat
   */
  closeSurveyDetail() {
    document.getElementById('surveyDetailModal').classList.remove('active');
  }

  /**
   * Anketi sil
   */
  deleteSurvey(surveyId) {
    const survey = this.storage.getSurvey(surveyId);

    if (!survey) return;

    if (confirm(`⚠️ "${survey.farmer_name}" anketini silmek istediğinize emin misiniz?`)) {
      this.storage.deleteSurvey(surveyId);
      this.renderMainView();
      this.showToast('🗑️ Anket silindi', 'warning');
    }
  }

  /**
   * Anket statusunu değiştir
   */
  changeSurveyStatus(surveyId, newStatus) {
    const validStatuses = { planned: '📋', in_progress: '🔄', completed: '✅', failed: '❌' };

    if (!validStatuses[newStatus]) {
      this.showToast('❌ Geçersiz status', 'error');
      return;
    }

    this.storage.changeSurveyStatus(surveyId, newStatus);
    this.renderMainView();
    this.showToast(`${validStatuses[newStatus]} Status değiştirildi`, 'success');
  }

  // ===== PHOTO OPERATIONS =====

  /**
   * Fotoğraf modalını göster
   */
  showPhotoModal(surveyId) {
    this.currentSurvey = surveyId;

    const photos = this.photoManager.getSurveyPhotos(surveyId);
    const gallery = document.getElementById('photoGallery');

    // Galeriyi render et
    gallery.innerHTML = '';

    if (photos.length === 0) {
      gallery.innerHTML = '<p style="text-align: center; color: #999;">Henüz fotoğraf eklenmemiş</p>';
    } else {
      photos.forEach(photo => {
        const div = document.createElement('div');
        div.className = 'photo-item';
        div.innerHTML = `
          <img src="${photo.url}" alt="${photo.filename}" onclick="window.open('${photo.url}', '_blank')">
          <button class="remove-photo" onclick="app.deletePhoto('${surveyId}', '${photo.filename}')">🗑️</button>
        `;
        gallery.appendChild(div);
      });
    }

    document.getElementById('photoModal').classList.add('active');
  }

  /**
   * Fotoğraf modalını kapat
   */
  closePhotoModal() {
    document.getElementById('photoModal').classList.remove('active');
    this.currentSurvey = null;
  }

  /**
   * Fotoğraf seçildiğinde
   */
  async handlePhotoSelect(e) {
    const files = e.target.files;

    if (!files || files.length === 0) return;

    if (!this.currentSurvey) {
      this.showToast('❌ Anket seçilmedi', 'error');
      return;
    }

    // Online kontrolü
    if (!navigator.onLine) {
      this.showToast('⚠️ Fotoğraf yüklemek için internet bağlantısı gerekli', 'warning');
      return;
    }

    try {
      this.showToast('📤 Fotoğraflar yükleniyor...', 'info');

      const results = await this.photoManager.uploadMultiple(
        this.currentSurvey,
        Array.from(files),
        (percent, current, total) => {
          console.log(`📤 Yükleme: ${percent}% (${current}/${total})`);
        }
      );

      // Sonuçları göster
      const success = results.filter(r => r.success).length;
      const failed = results.filter(r => !r.success).length;

      if (failed === 0) {
        this.showToast(`✓ ${success} fotoğraf yüklendi`, 'success');
      } else {
        this.showToast(`⚠️ ${success} başarılı, ${failed} başarısız`, 'warning');
      }

      // Galeriyi güncelle
      this.showPhotoModal(this.currentSurvey);
      this.renderMainView();

    } catch (error) {
      console.error('❌ Fotoğraf yükleme hatası:', error);
      this.showToast('❌ Fotoğraf yüklenemedi', 'error');
    }

    // Input'u temizle
    e.target.value = '';
  }

  /**
   * Fotoğraf sil
   */
  async deletePhoto(surveyId, filename) {
    if (!confirm(`Fotoğrafı silmek istediğinize emin misiniz?\n\n${filename}`)) {
      return;
    }

    try {
      await this.photoManager.deletePhoto(surveyId, filename);
      this.showToast('🗑️ Fotoğraf silindi', 'success');
      this.showPhotoModal(surveyId);
      this.renderMainView();
    } catch (error) {
      console.error('❌ Fotoğraf silme hatası:', error);
      this.showToast('❌ Fotoğraf silinemedi', 'error');
    }
  }

  // ===== PDF EXPORT =====

  /**
   * Anket PDF'i oluştur
   */
  async exportSurveyPDF(surveyId) {
    try {
      await this.pdfManager.exportSurvey(surveyId);
      this.showToast('✓ PDF indirildi', 'success');
    } catch (error) {
      console.error('❌ PDF hatası:', error);
      this.showToast('❌ PDF oluşturulamadı: ' + error.message, 'error');
    }
  }

  // ===== BACKUP/RESTORE =====

  /**
   * JSON yedek al
   */
  backup() {
    this.storage.exportJSON();
    this.showToast('💾 Yedek indirildi', 'success');
  }

  /**
   * Yedek yükleme dialogunu göster
   */
  showRestoreDialog() {
    document.getElementById('restoreInput').click();
  }

  /**
   * Yedek yükle
   */
  async restore(e) {
    const file = e.target.files[0];

    if (!file) return;

    if (!confirm('⚠️ Mevcut tüm veriler yedekle değiştirilecek!\n\nDevam edilsin mi?')) {
      e.target.value = '';
      return;
    }

    try {
      this.showToast('📤 Yedek yükleniyor...', 'info');

      await this.storage.importJSON(file);

      this.showToast('✓ Yedek yüklendi! Sayfa yenileniyor...', 'success');

      setTimeout(() => {
        window.location.reload();
      }, 1500);

    } catch (error) {
      console.error('❌ Restore hatası:', error);
      this.showToast('❌ Yedek yüklenemedi: ' + error.message, 'error');
    }

    e.target.value = '';
  }

  // ===== UI RENDERING =====

  /**
   * Ana görünümü render et
   */
  renderMainView() {
    this.renderSurveyList('planned');
    this.renderSurveyList('in_progress');
    this.renderSurveyList('completed');
    this.renderSurveyList('failed');

    console.log('✓ UI güncellendi');
  }

  /**
   * Anket listesini render et
   */
  renderSurveyList(status) {
    const surveys = this.storage.getSurveysByStatus(status);
    const container = document.getElementById(`${status}Items`);
    const count = document.getElementById(`${status}Count`);

    // Sayıyı güncelle
    count.textContent = surveys.length;

    // Liste boşsa
    if (surveys.length === 0) {
      container.innerHTML = '<div class="empty-state">Anket yok</div>';
      return;
    }

    // Kartları render et
    container.innerHTML = surveys.map(s => this.renderSurveyCard(s)).join('');
  }

  /**
   * Anket kartı HTML
   */
  renderSurveyCard(survey) {
    const statusIcons = {
      planned: '📋',
      in_progress: '🔄',
      completed: '✅',
      failed: '❌'
    };

    const icon = statusIcons[survey.status] || '📋';

    let actions = '';

    if (survey.status === 'planned') {
      actions = `
        <button class="btn-primary btn-small" onclick="app.startSurvey('${survey.id}')">▶️ Başla</button>
      `;
    } else if (survey.status === 'in_progress') {
      actions = `
        <button class="btn-warning btn-small" onclick="app.continueSurvey('${survey.id}')">📝 Devam Et</button>
      `;
    } else if (survey.status === 'completed') {
      actions = `
        <button class="btn-success btn-small" onclick="app.viewSurvey('${survey.id}')">👁️ Görüntüle</button>
        <button class="btn-secondary btn-small" onclick="app.exportSurveyPDF('${survey.id}')">📄 PDF</button>
      `;
    }

    return `
      <div class="survey-card status-${survey.status}">
        <h3>${icon} ${survey.farmer_name}</h3>
        <p><strong>İlçe:</strong> ${survey.ilce}</p>
        ${survey.farmer_phone ? `<p><strong>Telefon:</strong> ${survey.farmer_phone}</p>` : ''}
        ${survey.scheduled_date ? `<p><strong>Tarih:</strong> ${survey.scheduled_date}</p>` : ''}
        ${survey.notes ? `<p class="notes">${survey.notes.substring(0, 100)}${survey.notes.length > 100 ? '...' : ''}</p>` : ''}

        <div class="meta">
          <span>📷 ${survey.photos?.length || 0} fotoğraf</span>
          <span>🕒 ${new Date(survey.created_at).toLocaleDateString('tr-TR')}</span>
        </div>

        <div class="actions">
          ${actions}
          <button class="btn-secondary btn-small" onclick="app.showPhotoModal('${survey.id}')">📷 Fotoğraf (${survey.photos?.length || 0})</button>
          <button class="btn-danger btn-small" onclick="app.deleteSurvey('${survey.id}')">🗑️</button>
        </div>
      </div>
    `;
  }

  // ===== UTILITIES =====

  /**
   * Online/offline durumu güncelle
   */
  updateOnlineStatus() {
    const statusEl = document.getElementById('status');

    if (navigator.onLine) {
      statusEl.textContent = 'Çevrimiçi';
      statusEl.className = 'online';
    } else {
      statusEl.textContent = 'Çevrimdışı';
      statusEl.className = 'offline';
    }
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
}

// Global app instance
let app;

// DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    app = new App();
  });
} else {
  app = new App();
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = App;
}
