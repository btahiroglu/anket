/**
 * STORAGE MANAGER
 * Unified localStorage yönetimi - CRUD operations + Sync
 */

class StorageManager {
  constructor(apiUrl = '/api') {
    this.apiUrl = apiUrl;
    this.storageKey = 'anketor_data';
    this.syncQueue = [];
    this.isSyncing = false;
    this.init();
  }

  /**
   * İlk başlatma - varsayılan yapı oluştur
   */
  init() {
    try {
      const data = localStorage.getItem(this.storageKey);

      if (!data) {
        console.log('📦 localStorage boş - varsayılan yapı oluşturuluyor...');
        this.resetData();
      } else {
        // Versiyon kontrolü yapılabilir
        const parsed = JSON.parse(data);
        console.log('📦 localStorage yüklendi:', {
          surveys: parsed.surveys?.length || 0,
          profile: parsed.anketor_profile?.name || 'Yok'
        });
      }

      this.setupSyncListeners();
    } catch (error) {
      console.error('❌ localStorage init hatası:', error);
      this.resetData();
    }
  }

  /**
   * Varsayılan veri yapısını oluştur
   */
  resetData() {
    const defaultData = {
      version: "1.0",
      anketor_profile: null,
      surveys: [],
      last_updated: new Date().toISOString()
    };
    localStorage.setItem(this.storageKey, JSON.stringify(defaultData, null, 2));
    console.log('✓ Varsayılan veri yapısı oluşturuldu');
  }

  /**
   * Tüm veriyi al
   */
  getData() {
    try {
      const data = localStorage.getItem(this.storageKey);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('❌ getData hatası:', error);
      return null;
    }
  }

  /**
   * Tüm veriyi kaydet
   */
  saveData(data) {
    try {
      data.last_updated = new Date().toISOString();
      localStorage.setItem(this.storageKey, JSON.stringify(data, null, 2));
      this.queueSync();
      return true;
    } catch (error) {
      console.error('❌ saveData hatası:', error);
      return false;
    }
  }

  // ===== PROFILE OPERATIONS =====

  /**
   * Profil kaydet
   */
  saveProfile(profileData) {
    const data = this.getData();
    data.anketor_profile = {
      ...profileData,
      created_at: data.anketor_profile?.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    this.saveData(data);
    console.log('✓ Profil kaydedildi:', profileData.name);
  }

  /**
   * Profil al
   */
  getProfile() {
    const data = this.getData();
    return data?.anketor_profile || null;
  }

  /**
   * Profil var mı kontrol et
   */
  hasProfile() {
    return this.getProfile() !== null;
  }

  // ===== SURVEY OPERATIONS =====

  /**
   * Yeni anket oluştur (planned status)
   */
  createSurvey(surveyData) {
    try {
      const data = this.getData();
      const survey = {
        id: 'survey_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        status: 'planned',
        farmer_name: surveyData.farmer_name || '',
        farmer_phone: surveyData.farmer_phone || '',
        farmer_address: surveyData.farmer_address || '',
        ilce: surveyData.ilce || '',
        notes: surveyData.notes || '',
        photos: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        scheduled_date: surveyData.scheduled_date || null,
        started_at: null,
        completed_at: null,
        data: null
      };

      data.surveys.push(survey);
      this.saveData(data);
      console.log('✓ Anket oluşturuldu:', survey.id);
      return survey.id;
    } catch (error) {
      console.error('❌ createSurvey hatası:', error);
      return null;
    }
  }

  /**
   * Anket güncelle
   */
  updateSurvey(id, updates) {
    try {
      const data = this.getData();
      const survey = data.surveys.find(s => s.id === id);

      if (!survey) {
        console.error('❌ Anket bulunamadı:', id);
        return false;
      }

      Object.assign(survey, updates);
      survey.updated_at = new Date().toISOString();

      this.saveData(data);
      console.log('✓ Anket güncellendi:', id);
      return true;
    } catch (error) {
      console.error('❌ updateSurvey hatası:', error);
      return false;
    }
  }

  /**
   * Anket sil
   */
  deleteSurvey(id) {
    try {
      const data = this.getData();
      const index = data.surveys.findIndex(s => s.id === id);

      if (index === -1) {
        console.error('❌ Anket bulunamadı:', id);
        return false;
      }

      data.surveys.splice(index, 1);
      this.saveData(data);
      console.log('✓ Anket silindi:', id);
      return true;
    } catch (error) {
      console.error('❌ deleteSurvey hatası:', error);
      return false;
    }
  }

  /**
   * Anket al
   */
  getSurvey(id) {
    const data = this.getData();
    return data?.surveys.find(s => s.id === id) || null;
  }

  /**
   * Tüm anketleri al
   */
  getAllSurveys() {
    const data = this.getData();
    return data?.surveys || [];
  }

  /**
   * Status'e göre anketleri filtrele
   */
  getSurveysByStatus(status) {
    return this.getAllSurveys().filter(s => s.status === status);
  }

  /**
   * Anket başlat (status: planned -> in_progress)
   */
  startSurvey(id) {
    return this.updateSurvey(id, {
      status: 'in_progress',
      started_at: new Date().toISOString()
    });
  }

  /**
   * Anketi tamamla (status: in_progress -> completed)
   */
  completeSurvey(id, surveyResult) {
    return this.updateSurvey(id, {
      status: 'completed',
      completed_at: new Date().toISOString(),
      data: surveyResult
    });
  }

  /**
   * Anketi başarısız işaretle
   */
  failSurvey(id, reason = '') {
    return this.updateSurvey(id, {
      status: 'failed',
      notes: this.getSurvey(id)?.notes + '\n[BAŞARISIZ] ' + reason
    });
  }

  /**
   * Anket statusunu değiştir
   */
  changeSurveyStatus(id, newStatus) {
    const validStatuses = ['planned', 'in_progress', 'completed', 'failed'];

    if (!validStatuses.includes(newStatus)) {
      console.error('❌ Geçersiz status:', newStatus);
      return false;
    }

    return this.updateSurvey(id, { status: newStatus });
  }

  // ===== PHOTO OPERATIONS =====

  /**
   * Anket'e fotoğraf ekle
   */
  addPhoto(surveyId, filename) {
    const survey = this.getSurvey(surveyId);

    if (!survey) {
      console.error('❌ Anket bulunamadı:', surveyId);
      return false;
    }

    if (!survey.photos.includes(filename)) {
      survey.photos.push(filename);
      return this.updateSurvey(surveyId, { photos: survey.photos });
    }

    return true;
  }

  /**
   * Anket'ten fotoğraf sil
   */
  removePhoto(surveyId, filename) {
    const survey = this.getSurvey(surveyId);

    if (!survey) {
      console.error('❌ Anket bulunamadı:', surveyId);
      return false;
    }

    const index = survey.photos.indexOf(filename);
    if (index > -1) {
      survey.photos.splice(index, 1);
      return this.updateSurvey(surveyId, { photos: survey.photos });
    }

    return true;
  }

  // ===== SYNC OPERATIONS =====

  /**
   * Sunucuya senkronize et
   */
  async syncToServer() {
    const profile = this.getProfile();

    if (!profile || !profile.email) {
      console.log('⚠️ Profil yok, senkronizasyon atlanıyor');
      return { success: false, reason: 'no_profile' };
    }

    if (this.isSyncing) {
      console.log('⚠️ Senkronizasyon devam ediyor...');
      return { success: false, reason: 'already_syncing' };
    }

    try {
      this.isSyncing = true;
      const data = this.getData();

      console.log('🔄 Sunucuya senkronize ediliyor...', profile.email);

      const response = await fetch(`${this.apiUrl}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: profile.email,
          data: data
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('✓ Senkronizasyon başarılı:', result.synced_at);
        return { success: true, result };
      } else {
        const error = await response.text();
        console.error('❌ Senkronizasyon hatası:', error);
        return { success: false, error };
      }
    } catch (error) {
      console.error('❌ Senkronizasyon ağ hatası:', error);
      return { success: false, error: error.message };
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Sunucudan veri indir
   */
  async syncFromServer(email) {
    try {
      console.log('⬇️ Sunucudan veri indiriliyor...', email);

      const response = await fetch(`${this.apiUrl}/sync/${encodeURIComponent(email)}`);

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem(this.storageKey, JSON.stringify(data, null, 2));
        console.log('✓ Veri indirildi ve yüklendi');
        return { success: true, data };
      } else if (response.status === 404) {
        console.log('⚠️ Sunucuda veri bulunamadı');
        return { success: false, reason: 'not_found' };
      } else {
        const error = await response.text();
        console.error('❌ İndirme hatası:', error);
        return { success: false, error };
      }
    } catch (error) {
      console.error('❌ İndirme ağ hatası:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Senkronizasyon kuyruğu
   */
  queueSync() {
    if (!navigator.onLine) {
      console.log('📴 Çevrimdışı - senkronizasyon bekliyor');
      return;
    }

    // Debounce: 2 saniye sonra sync
    clearTimeout(this.syncTimeout);
    this.syncTimeout = setTimeout(() => {
      this.syncToServer();
    }, 2000);
  }

  /**
   * Online/offline event listeners
   */
  setupSyncListeners() {
    window.addEventListener('online', () => {
      console.log('🌐 Çevrimiçi olundu - senkronize ediliyor...');
      setTimeout(() => this.syncToServer(), 1000);
    });

    window.addEventListener('offline', () => {
      console.log('📴 Çevrimdışı');
    });
  }

  // ===== BACKUP/RESTORE =====

  /**
   * JSON export (yedek al)
   */
  exportJSON() {
    try {
      const data = this.getData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const timestamp = new Date().toISOString().split('T')[0];
      const profile = this.getProfile();
      const filename = `anketor_backup_${profile?.email || 'user'}_${timestamp}.json`;

      a.href = url;
      a.download = filename;
      a.click();

      URL.revokeObjectURL(url);
      console.log('✓ Yedek indirildi:', filename);
      return true;
    } catch (error) {
      console.error('❌ Export hatası:', error);
      return false;
    }
  }

  /**
   * JSON import (yedek yükle)
   */
  async importJSON(file) {
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      // Validasyon
      if (!data.version || !Array.isArray(data.surveys)) {
        throw new Error('Geçersiz yedek dosyası formatı');
      }

      localStorage.setItem(this.storageKey, JSON.stringify(data, null, 2));
      console.log('✓ Yedek yüklendi:', {
        surveys: data.surveys.length,
        profile: data.anketor_profile?.name
      });

      // Sunucuya sync et
      await this.syncToServer();

      return true;
    } catch (error) {
      console.error('❌ Import hatası:', error);
      throw error;
    }
  }

  /**
   * Tüm veriyi sil (dikkatli!)
   */
  clearAllData() {
    if (confirm('⚠️ TÜM VERİLER SİLİNECEK! Emin misiniz?')) {
      localStorage.removeItem(this.storageKey);
      this.resetData();
      console.log('🗑️ Tüm veriler silindi');
      return true;
    }
    return false;
  }

  // ===== STATISTICS =====

  /**
   * İstatistikler
   */
  getStats() {
    const surveys = this.getAllSurveys();
    return {
      total: surveys.length,
      planned: surveys.filter(s => s.status === 'planned').length,
      in_progress: surveys.filter(s => s.status === 'in_progress').length,
      completed: surveys.filter(s => s.status === 'completed').length,
      failed: surveys.filter(s => s.status === 'failed').length,
      total_photos: surveys.reduce((acc, s) => acc + (s.photos?.length || 0), 0)
    };
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = StorageManager;
}
