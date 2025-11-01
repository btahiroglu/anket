/**
 * GÖKSU TAŞELİ HAVZASI ANKET TANIMI
 * SurveyJS JSON Schema - 3 Sayfa
 */

const ILCE_CHOICES = [
  "Karaman Merkez Köyleri",
  "Karaman Ermenek",
  "Karaman Başyayla",
  "Karaman Sarıveliler",
  "Konya Ahırlı",
  "Konya Akören",
  "Konya Bozkır",
  "Konya Taşkent",
  "Konya Hadim",
  "Konya Yalıhüyük",
  "Konya Güneysınır"
];

const DESTEK_CHOICES = [
  "Badem",
  "Bağ",
  "Ceviz",
  "Çilek Bahçesi Kurulumu",
  "Elektrikli Çit",
  "Entegre Mücadele",
  "Feromon Çubuğu",
  "Fiğ Tohumu",
  "İyi Tarım Uygulamaları",
  "Mantar Serası",
  "Güneş Enerjili Sulama Sistemi",
  "Küçük Ölçekli Güneş Enerjili Sulama",
  "Macar Fiğ",
  "Mevcut Bağların İyileştirilmesi",
  "Meyve Fidanı",
  "Nohut Tohumu",
  "Sebze Serası",
  "Sözleşmeli Tarım (nohut)",
  "Tıbbi Aromatik Bitki Bahçeleri"
];

// SurveyJS anket yapısı
const surveyJSON = {
  title: "Göksu Taşeli Havzası Tarım Anketi",
  description: "IFAD Projesi Kapsamında Tarımsal Destek Anketi",
  showProgressBar: "top",
  progressBarType: "buttons",
  showQuestionNumbers: "on",
  completeText: "✅ Anketi Tamamla",
  pageNextText: "İleri ➡️",
  pagePrevText: "⬅️ Geri",

  pages: [
    // ===== SAYFA 1: Temel Bilgiler =====
    {
      name: "page1",
      title: "Temel Bilgiler",
      elements: [
        {
          type: "text",
          name: "anketor",
          title: "Anketör Adı",
          isRequired: true,
          readOnly: true,
          description: "Otomatik doldurulur"
        },
        {
          type: "text",
          name: "tarih",
          title: "Anket Tarihi",
          inputType: "date",
          isRequired: true,
          defaultValueExpression: "today()"
        },
        {
          type: "text",
          name: "gorusulen",
          title: "Görüşülen Kişi Adı Soyadı",
          isRequired: true,
          placeHolder: "Mehmet Demir"
        },
        {
          type: "text",
          name: "tc_kimlik",
          title: "TC Kimlik Numarası",
          inputType: "number",
          isRequired: true,
          placeHolder: "12345678901",
          validators: [
            {
              type: "regex",
              regex: "^[0-9]{11}$",
              text: "TC Kimlik numarası 11 haneli olmalıdır"
            }
          ]
        },
        {
          type: "text",
          name: "telefon",
          title: "Telefon Numarası",
          inputType: "tel",
          placeHolder: "5551234567",
          validators: [
            {
              type: "regex",
              regex: "^[0-9]{10}$",
              text: "Telefon numarası 10 haneli olmalıdır (5XXXXXXXXX)"
            }
          ]
        }
      ]
    },

    // ===== SAYFA 2: Konum Bilgisi =====
    {
      name: "page2",
      title: "Konum Bilgileri",
      elements: [
        {
          type: "checkbox",
          name: "ilce",
          title: "Anketin Yapıldığı İl-İlçe (Birden fazla seçebilirsiniz)",
          isRequired: true,
          colCount: 2,
          choices: ILCE_CHOICES
        },
        {
          type: "text",
          name: "mahalle_koy",
          title: "Mahalle/Köy",
          placeHolder: "Merkez Mahallesi"
        },
        {
          type: "comment",
          name: "adres",
          title: "Detaylı Adres",
          placeHolder: "Cadde, sokak, bina no vb.",
          rows: 2
        }
      ]
    },

    // ===== SAYFA 3: IFAD Destekleri =====
    {
      name: "page3",
      title: "IFAD Destekleri",
      description: "Aldığınız veya başvurduğunuz destekleri lütfen belirtiniz",
      elements: [
        {
          type: "paneldynamic",
          name: "ifad_destekler",
          title: "IFAD Destekleri",
          templateTitle: "Destek #{panelIndex}",
          renderMode: "progressTop",
          panelCount: 0,
          minPanelCount: 0,
          panelAddText: "➕ Destek Ekle",
          panelRemoveText: "🗑️ Sil",
          confirmDelete: true,
          confirmDeleteText: "Bu desteği silmek istediğinize emin misiniz?",

          templateElements: [
            {
              type: "dropdown",
              name: "destek_adi",
              title: "Destek Türü",
              isRequired: true,
              choices: DESTEK_CHOICES,
              choicesOrder: "asc"
            },
            {
              type: "text",
              name: "demo_yil",
              title: "Demo Yılı",
              inputType: "number",
              min: 2015,
              max: 2030,
              placeHolder: "Örn: 2023"
            },
            {
              type: "text",
              name: "hibe_yil",
              title: "Hibe Yılı",
              inputType: "number",
              min: 2015,
              max: 2030,
              placeHolder: "Örn: 2021"
            },
            {
              type: "text",
              name: "hassas_yil",
              title: "Hassas Alan Yılı",
              inputType: "number",
              min: 2015,
              max: 2030,
              placeHolder: "Örn: 2022"
            },
            {
              type: "comment",
              name: "notlar",
              title: "Notlar",
              placeHolder: "Ek bilgiler...",
              rows: 2
            }
          ]
        },
        {
          type: "comment",
          name: "genel_notlar",
          title: "Genel Notlar ve Gözlemler",
          placeHolder: "Anket sırasında dikkat çeken özel durumlar, ek bilgiler...",
          rows: 3
        }
      ]
    }
  ],

  // Show/Complete messages
  completedHtml: "<h3>✅ Anket başarıyla tamamlandı!</h3><p>Teşekkür ederiz. Anket kaydedildi ve internet bağlantısı olduğunda otomatik olarak senkronize edilecektir.</p>",

  showCompletedPage: true,

  // Locale (Turkish)
  locale: "tr",

  // Question title pattern
  questionTitlePattern: "numTitle",

  // Required text
  requiredText: "*"
};

// Helper: Anket'i profil ve survey verileriyle özelleştir
function createSurveyInstance(profileData, surveyData) {
  const survey = new Survey.Model(surveyJSON);

  // Otomatik doldurma
  const defaultData = {
    anketor: profileData?.name || '',
    gorusulen: surveyData?.farmer_name || '',
    ilce: surveyData?.ilce ? [surveyData.ilce] : []
  };

  // Eğer survey'de data varsa (devam durumu), onu yükle
  if (surveyData?.data) {
    survey.data = surveyData.data;
  } else {
    survey.data = defaultData;
  }

  return survey;
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { surveyJSON, createSurveyInstance, ILCE_CHOICES, DESTEK_CHOICES };
}
