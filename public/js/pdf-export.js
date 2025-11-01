/**
 * PDF EXPORT MANAGER
 * jsPDF ile anket sonuçlarını PDF'e dönüştür
 */

class PDFExportManager {
  constructor() {
    this.storage = null;
  }

  /**
   * Storage manager'ı set et
   */
  setStorage(storage) {
    this.storage = storage;
  }

  /**
   * Tek anket PDF'i oluştur
   */
  async exportSurvey(surveyId) {
    try {
      const survey = this.storage.getSurvey(surveyId);

      if (!survey) {
        throw new Error('Anket bulunamadı');
      }

      if (!survey.data) {
        throw new Error('Anket henüz tamamlanmamış');
      }

      const profile = this.storage.getProfile();

      // jsPDF instance (A4, portrait)
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();

      // Başlık
      doc.setFontSize(16);
      doc.text('Göksu Taşeli Havzası Tarım Anketi', 105, 20, { align: 'center' });

      doc.setFontSize(10);
      doc.text('IFAD Projesi Kapsamında', 105, 28, { align: 'center' });

      // Anket bilgileri
      let y = 45;

      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.text('Anket Bilgileri', 20, y);

      y += 10;
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');

      const info = [
        ['Anketör', survey.data.anketor || profile?.name || ''],
        ['Tarih', survey.data.tarih || ''],
        ['Görüşülen Kişi', survey.data.gorusulen || survey.farmer_name],
        ['TC Kimlik', survey.data.tc_kimlik || ''],
        ['Telefon', survey.data.telefon || survey.farmer_phone],
        ['İlçe', Array.isArray(survey.data.ilce) ? survey.data.ilce.join(', ') : survey.ilce],
        ['Mahalle/Köy', survey.data.mahalle_koy || ''],
        ['Adres', survey.data.adres || survey.farmer_address]
      ];

      info.forEach(([label, value]) => {
        if (value) {
          doc.text(`${label}:`, 20, y);
          doc.text(String(value), 70, y);
          y += 7;
        }
      });

      // IFAD Destekleri
      if (survey.data.ifad_destekler && survey.data.ifad_destekler.length > 0) {
        y += 10;

        doc.setFontSize(12);
        doc.setFont(undefined, 'bold');
        doc.text('IFAD Destekleri', 20, y);

        y += 10;

        // Tablo
        const tableData = survey.data.ifad_destekler.map((destek, index) => [
          index + 1,
          destek.destek_adi || '',
          destek.demo_yil || '',
          destek.hibe_yil || '',
          destek.hassas_yil || '',
          destek.notlar || ''
        ]);

        doc.autoTable({
          startY: y,
          head: [['#', 'Destek Türü', 'Demo', 'Hibe', 'Hassas', 'Notlar']],
          body: tableData,
          theme: 'grid',
          styles: { fontSize: 9, cellPadding: 3 },
          headStyles: { fillColor: [44, 95, 45] },
          margin: { left: 20, right: 20 }
        });

        y = doc.lastAutoTable.finalY + 10;
      } else {
        y += 10;
        doc.setFontSize(10);
        doc.setFont(undefined, 'italic');
        doc.text('IFAD desteği bulunmuyor.', 20, y);
        y += 10;
      }

      // Genel notlar
      if (survey.data.genel_notlar) {
        if (y > 250) {
          doc.addPage();
          y = 20;
        }

        doc.setFontSize(12);
        doc.setFont(undefined, 'bold');
        doc.text('Genel Notlar', 20, y);

        y += 8;
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');

        const notlar = doc.splitTextToSize(survey.data.genel_notlar, 170);
        doc.text(notlar, 20, y);
        y += notlar.length * 7;
      }

      // Anket notları
      if (survey.notes) {
        if (y > 250) {
          doc.addPage();
          y = 20;
        }

        y += 5;
        doc.setFontSize(12);
        doc.setFont(undefined, 'bold');
        doc.text('Planlama Notları', 20, y);

        y += 8;
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');

        const planNotes = doc.splitTextToSize(survey.notes, 170);
        doc.text(planNotes, 20, y);
        y += planNotes.length * 7;
      }

      // Fotoğraflar
      if (survey.photos && survey.photos.length > 0) {
        if (y > 250) {
          doc.addPage();
          y = 20;
        }

        y += 5;
        doc.setFontSize(12);
        doc.setFont(undefined, 'bold');
        doc.text(`Fotoğraflar (${survey.photos.length})`, 20, y);

        y += 8;
        doc.setFontSize(9);
        doc.setFont(undefined, 'normal');

        survey.photos.forEach((photo, index) => {
          doc.text(`${index + 1}. ${photo}`, 20, y);
          y += 6;
        });
      }

      // Footer
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(128);
        doc.text(
          `Sayfa ${i} / ${pageCount} - Oluşturulma: ${new Date().toLocaleString('tr-TR')}`,
          105,
          290,
          { align: 'center' }
        );
      }

      // Dosya adı oluştur
      const filename = this.createFilename(survey);

      // İndir
      doc.save(filename);

      console.log('✓ PDF oluşturuldu:', filename);
      return { success: true, filename };

    } catch (error) {
      console.error('❌ PDF oluşturma hatası:', error);
      throw error;
    }
  }

  /**
   * Tüm tamamlanmış anketleri PDF'e aktar
   */
  async exportAllCompleted() {
    try {
      const completed = this.storage.getSurveysByStatus('completed');

      if (completed.length === 0) {
        throw new Error('Tamamlanmış anket bulunamadı');
      }

      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();

      // Özet sayfa
      doc.setFontSize(18);
      doc.text('Göksu Taşeli Havzası', 105, 30, { align: 'center' });
      doc.setFontSize(14);
      doc.text('Tamamlanmış Anketler Özet Raporu', 105, 40, { align: 'center' });

      doc.setFontSize(10);
      doc.text(`Toplam Anket: ${completed.length}`, 105, 55, { align: 'center' });
      doc.text(`Oluşturulma: ${new Date().toLocaleString('tr-TR')}`, 105, 62, { align: 'center' });

      let y = 80;

      // Anket listesi
      const tableData = completed.map((s, i) => [
        i + 1,
        s.farmer_name,
        s.ilce,
        s.data?.tarih || '',
        s.data?.ifad_destekler?.length || 0,
        s.photos?.length || 0
      ]);

      doc.autoTable({
        startY: y,
        head: [['#', 'Çiftçi', 'İlçe', 'Tarih', 'Destekler', 'Fotoğraflar']],
        body: tableData,
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [44, 95, 45] },
        margin: { left: 20, right: 20 }
      });

      // Her anket için detay sayfası ekle
      for (let i = 0; i < completed.length; i++) {
        doc.addPage();
        // Bu kısımda her anketin detaylarını ekleyebiliriz
        // Şimdilik sadece özet bırakıyoruz
      }

      const filename = `goksu_anketler_rapor_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(filename);

      console.log('✓ Özet rapor oluşturuldu:', filename);
      return { success: true, filename };

    } catch (error) {
      console.error('❌ Rapor oluşturma hatası:', error);
      throw error;
    }
  }

  /**
   * Dosya adı oluştur
   */
  createFilename(survey) {
    const sanitize = (str) => {
      return str
        .replace(/[çÇ]/g, 'c')
        .replace(/[ğĞ]/g, 'g')
        .replace(/[ıİ]/g, 'i')
        .replace(/[öÖ]/g, 'o')
        .replace(/[şŞ]/g, 's')
        .replace(/[üÜ]/g, 'u')
        .replace(/[^a-zA-Z0-9]/g, '_')
        .toLowerCase();
    };

    const date = survey.data?.tarih || new Date().toISOString().split('T')[0];
    const farmer = sanitize(survey.farmer_name || 'anket');
    const ilce = sanitize(survey.ilce || 'bolgesi');

    return `anket_${ilce}_${farmer}_${date}.pdf`;
  }

  /**
   * İstatistiksel özet rapor
   */
  async exportStatistics() {
    try {
      const stats = this.storage.getStats();
      const surveys = this.storage.getAllSurveys();
      const completed = surveys.filter(s => s.status === 'completed');

      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();

      // Başlık
      doc.setFontSize(18);
      doc.text('Göksu Taşeli Havzası', 105, 30, { align: 'center' });
      doc.setFontSize(14);
      doc.text('İstatistiksel Özet Rapor', 105, 40, { align: 'center' });

      let y = 60;

      // Genel istatistikler
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.text('Genel Durum', 20, y);

      y += 10;
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');

      const statData = [
        ['Toplam Anket', stats.total],
        ['Planlanan', stats.planned],
        ['Devam Eden', stats.in_progress],
        ['Tamamlanan', stats.completed],
        ['Başarısız', stats.failed],
        ['Toplam Fotoğraf', stats.total_photos]
      ];

      statData.forEach(([label, value]) => {
        doc.text(`${label}:`, 30, y);
        doc.text(String(value), 100, y);
        y += 7;
      });

      // İlçe bazlı dağılım
      if (completed.length > 0) {
        y += 10;
        doc.setFontSize(12);
        doc.setFont(undefined, 'bold');
        doc.text('İlçe Bazlı Dağılım', 20, y);

        const ilceStats = {};
        completed.forEach(s => {
          const ilceler = Array.isArray(s.data?.ilce) ? s.data.ilce : [s.ilce];
          ilceler.forEach(ilce => {
            if (ilce) {
              ilceStats[ilce] = (ilceStats[ilce] || 0) + 1;
            }
          });
        });

        y += 10;
        const ilceTable = Object.entries(ilceStats).map(([ilce, count]) => [ilce, count]);

        doc.autoTable({
          startY: y,
          head: [['İlçe', 'Anket Sayısı']],
          body: ilceTable,
          theme: 'grid',
          styles: { fontSize: 10, cellPadding: 3 },
          headStyles: { fillColor: [44, 95, 45] },
          margin: { left: 20, right: 20 }
        });
      }

      const filename = `goksu_istatistikler_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(filename);

      console.log('✓ İstatistik raporu oluşturuldu:', filename);
      return { success: true, filename };

    } catch (error) {
      console.error('❌ İstatistik raporu hatası:', error);
      throw error;
    }
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PDFExportManager;
}
