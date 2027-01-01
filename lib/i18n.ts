export type LangCode = "en" | "ar" | "ta" | "es" | "fr" | "hi" | "de" | "pt";

export interface LangMeta {
  code: LangCode;
  nativeName: string;
  englishName: string;
  dir: "ltr" | "rtl";
  badge: string;
}

export const LANGUAGES: LangMeta[] = [
  { code: "en", nativeName: "English", englishName: "English", dir: "ltr", badge: "EN" },
  { code: "ar", nativeName: "العربية", englishName: "Arabic", dir: "rtl", badge: "AR" },
  { code: "ta", nativeName: "தமிழ்", englishName: "Tamil", dir: "ltr", badge: "TA" },
  { code: "es", nativeName: "Español", englishName: "Spanish", dir: "ltr", badge: "ES" },
  { code: "fr", nativeName: "Français", englishName: "French", dir: "ltr", badge: "FR" },
  { code: "hi", nativeName: "हिन्दी", englishName: "Hindi", dir: "ltr", badge: "HI" },
  { code: "de", nativeName: "Deutsch", englishName: "German", dir: "ltr", badge: "DE" },
  { code: "pt", nativeName: "Português", englishName: "Portuguese", dir: "ltr", badge: "PT" },
];

export interface UiDictionary {
  nav: {
    pdfConverter: string;
    features: string;
    faq: string;
    blogs: string;
    feedback: string;
    support: string;
    contact: string;
    language: string;
  };
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    cta: string;
    privacyNote: string;
    quickStart: string;
    statTools: string;
    statLocal: string;
    statFree: string;
    quickTasks: Record<string, string>;
  };
  explorer: {
    heading: string;
    toolSingular: string;
    toolPlural: string;
    searchPlaceholder: string;
    allTools: string;
    noMatches: string;
    noMatchesHint: string;
    showAll: string;
    groups: Record<string, string>;
  };
  howItWorks: {
    localTitle: string;
    localDesc: string;
    noAccountTitle: string;
    noAccountDesc: string;
    mobileTitle: string;
    mobileDesc: string;
  };
  sections: {
    guidesTitle: string;
    guidesSubtitle: string;
    viewAllGuides: string;
    faqTitle: string;
    seeAllQuestions: string;
  };
  footer: {
    tagline: string;
    popularTools: string;
    helpGuides: string;
    project: string;
    privacy: string;
    terms: string;
    disclaimer: string;
    adChoices: string;
  };
}

export const DICTIONARIES: Record<LangCode, UiDictionary> = {
  en: {
    nav: {
      pdfConverter: "All Tools",
      features: "Features",
      faq: "FAQ",
      blogs: "Guides",
      feedback: "Feedback",
      support: "Support",
      contact: "Contact",
      language: "Language",
    },
    hero: {
      badge: "100% Browser-Only · Zero Server Uploads",
      title: "Private PDF, Document & AI Tools",
      subtitle:
        "Merge, compress, convert to Excel or Word, scrub metadata, edit bookmarks, convert audio, and enhance photos—fast and completely private in your browser.",
      cta: "Explore all tools",
      privacyNote: "Files never leave your device",
      quickStart: "Quick start",
      statTools: "Free Pro Tools",
      statLocal: "Local Privacy",
      statFree: "No Signup",
      quickTasks: {
        "merge-pdf": "Combine files",
        "pdf-to-excel": "Bank PDF → Excel",
        "compress-pdf": "Reduce file size",
        "sanitize-pdf": "Scrub hidden data",
      },
    },
    explorer: {
      heading: "Find a tool",
      toolSingular: "tool",
      toolPlural: "tools",
      searchPlaceholder: "Search by tool or task, e.g. bank statement to excel, compress, audio, OCR...",
      allTools: "All tools",
      noMatches: "No matching tools",
      noMatchesHint: "Try a different search or clear the filters.",
      showAll: "Show all tools",
      groups: {
        organize: "Organize PDFs",
        convert: "Convert files",
        edit: "Edit, sign & privacy",
        scan: "Scan & OCR",
        create: "Create & study",
        developer: "Developer & AI tools",
      },
    },
    howItWorks: {
      localTitle: "100% Local processing",
      localDesc: "Your files are processed directly inside your browser—zero server uploads.",
      noAccountTitle: "No account or limits",
      noAccountDesc: "Open any tool and start immediately with no signup or watermarks.",
      mobileTitle: "Works on any device",
      mobileDesc: "Fast, responsive experience on desktop, tablet, and mobile phones.",
    },
    sections: {
      guidesTitle: "PDF guides & tutorials",
      guidesSubtitle: "Practical step-by-step guides for everyday document work.",
      viewAllGuides: "View all guides",
      faqTitle: "Quick answers",
      seeAllQuestions: "See all questions",
    },
    footer: {
      tagline: "Private PDF, document & developer tools that run 100% in your browser.",
      popularTools: "Popular Tools",
      helpGuides: "Help & Guides",
      project: "Project",
      privacy: "Privacy",
      terms: "Terms",
      disclaimer: "Disclaimer",
      adChoices: "Advertising choices",
    },
  },
  ar: {
    nav: {
      pdfConverter: "جميع الأدوات",
      features: "المميزات",
      faq: "الأسئلة الشائعة",
      blogs: "الأدلة",
      feedback: "ملاحظات",
      support: "الدعم",
      contact: "اتصل بنا",
      language: "اللغة",
    },
    hero: {
      badge: "100% داخل المتصفح · بدون رفع ملفات للخادم",
      title: "أدوات PDF والمستندات والذكاء الاصطناعي بخصوصية تامة",
      subtitle:
        "ادمج واضغط وحوّل ملفات PDF إلى Excel وWord، امسح البيانات المخفية، عدّل الفهارس، حوّل الصوتيات، وحسّن الصور القديمة مباشرة في متصفحك.",
      cta: "تصفح جميع الأدوات",
      privacyNote: "ملفاتك لا تغادر جهازك أبداً",
      quickStart: "ابدأ بسرعة",
      statTools: "أداة احترافية مجانية",
      statLocal: "خصوصية محلية",
      statFree: "بدون تسجيل",
      quickTasks: {
        "merge-pdf": "دمج الملفات",
        "pdf-to-excel": "كشف حساب → Excel",
        "compress-pdf": "تقليل حجم الملف",
        "sanitize-pdf": "تنظيف البيانات المخفية",
      },
    },
    explorer: {
      heading: "ابحث عن أداة",
      toolSingular: "أداة",
      toolPlural: "أدوات",
      searchPlaceholder: "ابحث عن أداة أو مهمة، مثل: دمج، ضغط، Excel، صوت، OCR...",
      allTools: "جميع الأدوات",
      noMatches: "لا توجد أدوات مطابقة",
      noMatchesHint: "جرّب كلمة بحث أخرى أو امسح الفلاتر.",
      showAll: "عرض جميع الأدوات",
      groups: {
        organize: "تنظيم ملفات PDF",
        convert: "تحويل الملفات",
        edit: "تعديل وتوقيع وخصوصية",
        scan: "المسح الضوئي و OCR",
        create: "إنشاء مستندات ودراسة",
        developer: "أدوات المطورين والذكاء الاصطناعي",
      },
    },
    howItWorks: {
      localTitle: "معالجة محلية 100%",
      localDesc: "تتم معالجة ملفاتك مباشرة داخل متصفحك دون رفعها إلى أي خادم.",
      noAccountTitle: "بدون حساب أو قيود",
      noAccountDesc: "افتح أي أداة وابدأ فوراً بدون تسجيل أو علامات مائية.",
      mobileTitle: "يعمل على جميع الأجهزة",
      mobileDesc: "تجربة سريعة ومتجاوبة على الكمبيوتر والهاتف والتابلت.",
    },
    sections: {
      guidesTitle: "أدلة وشروحات PDF",
      guidesSubtitle: "شروحات عملية ونصائح لإنجاز أعمال المستندات اليومية.",
      viewAllGuides: "عرض جميع الأدلة",
      faqTitle: "إجابات سريعة",
      seeAllQuestions: "عرض جميع الأسئلة",
    },
    footer: {
      tagline: "أدوات PDF ومستندات ومطورين آمنة تعمل 100% داخل متصفحك.",
      popularTools: "الأدوات الشائعة",
      helpGuides: "المساعدة والأدلة",
      project: "المشروع",
      privacy: "الخصوصية",
      terms: "الشروط",
      disclaimer: "إخلاء المسؤولية",
      adChoices: "خيارات الإعلانات",
    },
  },
  ta: {
    nav: {
      pdfConverter: "அனைத்து டூல்கள்",
      features: "சிறப்பம்சங்கள்",
      faq: "கேள்விகள்",
      blogs: "வழிகாட்டிகள்",
      feedback: "கருத்து",
      support: "ஆதரவு",
      contact: "தொடர்பு",
      language: "மொழி",
    },
    hero: {
      badge: "100% பிரவுசரிலேயே இயங்கும் · Server Upload இல்லை",
      title: "பாதுகாப்பான PDF, ஆவண & AI டூல்கள்",
      subtitle:
        "PDF இணைப்பு, சுருக்குதல், Excel/Word மாற்றம், Metadata நீக்கம், Audio மாற்றி மற்றும் பழைய புகைப்படங்களை HD ஆக்குதல் — அனைத்தும் இலவசமாக உங்கள் பிரவுசரிலேயே.",
      cta: "அனைத்து டூல்களையும் பார்க்க",
      privacyNote: "உங்கள் ஃபைல்கள் உங்கள் சாதனத்தை விட்டு வெளியேறாது",
      quickStart: "விரைவுத் தொடக்கம்",
      statTools: "இலவச Pro டூல்கள்",
      statLocal: "முழுப் பாதுகாப்பு",
      statFree: "Sign up தேவையில்லை",
      quickTasks: {
        "merge-pdf": "PDF-களை இணைக்க",
        "pdf-to-excel": "Bank PDF → Excel",
        "compress-pdf": "அளவைக் குறைக்க",
        "sanitize-pdf": "மறைந்த தரவு நீக்க",
      },
    },
    explorer: {
      heading: "டூலைத் தேடுங்கள்",
      toolSingular: "டூல்",
      toolPlural: "டூல்கள்",
      searchPlaceholder: "தேடுங்கள்: merge, compress, excel, audio, OCR...",
      allTools: "அனைத்து டூல்கள்",
      noMatches: "பொருந்தும் டூல்கள் இல்லை",
      noMatchesHint: "வேறு வார்த்தையைத் தேடுங்கள் அல்லது filter-ஐ நீக்குங்கள்.",
      showAll: "அனைத்தையும் காட்டு",
      groups: {
        organize: "PDF ஒழுங்கமைப்பு",
        convert: "ஃபைல் மாற்றிகள்",
        edit: "எடிட், கையொப்பம் & பாதுகாப்பு",
        scan: "ஸ்கேன் & OCR",
        create: "ஆவணம் & படிப்பு",
        developer: "டெவலப்பர் & AI டூல்கள்",
      },
    },
    howItWorks: {
      localTitle: "100% உங்கள் சாதனத்திலேயே",
      localDesc: "எந்த ஃபைலும் சர்வருக்கோ கிளவுடுக்கோ upload ஆகாது.",
      noAccountTitle: "அக்கவுண்ட் தேவையில்லை",
      noAccountDesc: "உடனே பயன்படுத்தலாம் — watermark அல்லது தினசரி வரம்பு இல்லை.",
      mobileTitle: "மொபைலிலும் வேகமாக இயங்கும்",
      mobileDesc: "கணினி, டேப்லெட் மற்றும் மொபைல் அனைத்திலும் எளிதாக வேலை செய்யும்.",
    },
    sections: {
      guidesTitle: "PDF வழிகாட்டிகள்",
      guidesSubtitle: "தினசரி ஆவணப் பணிகளுக்கான எளிய வழிகாட்டிகள்.",
      viewAllGuides: "அனைத்து வழிகாட்டிகள்",
      faqTitle: "விரைவு பதில்கள்",
      seeAllQuestions: "அனைத்து கேள்விகள்",
    },
    footer: {
      tagline: "100% பிரவுசரிலேயே பாதுகாப்பாக இயங்கும் இலவச PDF & டெவலப்பர் டூல்கள்.",
      popularTools: "பிரபல டூல்கள்",
      helpGuides: "உதவி & வழிகாட்டிகள்",
      project: "திட்டம்",
      privacy: "தனியுரிமை",
      terms: "விதிமுறைகள்",
      disclaimer: "பொறுப்புத்துறப்பு",
      adChoices: "விளம்பரத் தேர்வுகள்",
    },
  },
  es: {
    nav: {
      pdfConverter: "Herramientas",
      features: "Funciones",
      faq: "Preguntas",
      blogs: "Guías",
      feedback: "Opiniones",
      support: "Apoyar",
      contact: "Contacto",
      language: "Idioma",
    },
    hero: {
      badge: "100% en tu navegador · Sin subir archivos",
      title: "Herramientas Privadas de PDF, Documentos e IA",
      subtitle:
        "Une, comprime, convierte PDF a Excel o Word, limpia metadatos, edita marcadores, convierte audio y mejora fotos directamente en tu navegador.",
      cta: "Explorar herramientas",
      privacyNote: "Tus archivos nunca salen de tu dispositivo",
      quickStart: "Inicio rápido",
      statTools: "Herramientas Pro",
      statLocal: "Privacidad local",
      statFree: "Sin registro",
      quickTasks: {
        "merge-pdf": "Unir archivos",
        "pdf-to-excel": "PDF bancario → Excel",
        "compress-pdf": "Reducir tamaño",
        "sanitize-pdf": "Limpiar metadatos",
      },
    },
    explorer: {
      heading: "Encuentra una herramienta",
      toolSingular: "herramienta",
      toolPlural: "herramientas",
      searchPlaceholder: "Buscar herramienta o tarea, ej. excel, comprimir, audio, OCR...",
      allTools: "Todas",
      noMatches: "No hay herramientas coincidentes",
      noMatchesHint: "Prueba otra búsqueda o limpia los filtros.",
      showAll: "Mostrar todas",
      groups: {
        organize: "Organizar PDFs",
        convert: "Convertir archivos",
        edit: "Editar, firmar y privacidad",
        scan: "Escanear y OCR",
        create: "Crear y estudiar",
        developer: "Desarrolladores e IA",
      },
    },
    howItWorks: {
      localTitle: "Procesamiento 100% local",
      localDesc: "Tus archivos se procesan en tu navegador sin subirse a ningún servidor.",
      noAccountTitle: "Sin cuenta ni límites",
      noAccountDesc: "Abre cualquier herramienta y úsala gratis sin registro ni marcas de agua.",
      mobileTitle: "Funciona en móviles",
      mobileDesc: "Rápido y adaptable en ordenador, tablet y teléfono.",
    },
    sections: {
      guidesTitle: "Guías de PDF",
      guidesSubtitle: "Guías prácticas paso a paso para tus documentos diarios.",
      viewAllGuides: "Ver todas las guías",
      faqTitle: "Respuestas rápidas",
      seeAllQuestions: "Ver todas las preguntas",
    },
    footer: {
      tagline: "Herramientas privadas de PDF y desarrollo que funcionan 100% en tu navegador.",
      popularTools: "Populares",
      helpGuides: "Ayuda y guías",
      project: "Proyecto",
      privacy: "Privacidad",
      terms: "Términos",
      disclaimer: "Aviso legal",
      adChoices: "Publicidad",
    },
  },
  fr: {
    nav: {
      pdfConverter: "Tous les outils",
      features: "Fonctions",
      faq: "FAQ",
      blogs: "Guides",
      feedback: "Avis",
      support: "Soutenir",
      contact: "Contact",
      language: "Langue",
    },
    hero: {
      badge: "100% dans le navigateur · Aucun envoi serveur",
      title: "Outils PDF, Documents & IA 100% Privés",
      subtitle:
        "Fusionnez, compressez, convertissez en Excel ou Word, nettoyez les métadonnées, éditez les signets, convertissez l'audio et restaurez vos photos localement.",
      cta: "Explorer les outils",
      privacyNote: "Vos fichiers restent sur votre appareil",
      quickStart: "Accès rapide",
      statTools: "Outils Pro Gratuits",
      statLocal: "100% Local",
      statFree: "Sans inscription",
      quickTasks: {
        "merge-pdf": "Fusionner PDF",
        "pdf-to-excel": "Relevé PDF → Excel",
        "compress-pdf": "Réduire la taille",
        "sanitize-pdf": "Nettoyer métadonnées",
      },
    },
    explorer: {
      heading: "Trouver un outil",
      toolSingular: "outil",
      toolPlural: "outils",
      searchPlaceholder: "Rechercher un outil, ex. excel, compresser, audio, OCR...",
      allTools: "Tous les outils",
      noMatches: "Aucun outil trouvé",
      noMatchesHint: "Essayez un autre mot-clé ou réinitialisez les filtres.",
      showAll: "Tout afficher",
      groups: {
        organize: "Organiser les PDF",
        convert: "Convertir des fichiers",
        edit: "Éditer, signer & confidentialité",
        scan: "Scanner & OCR",
        create: "Créer & étudier",
        developer: "Développeurs & IA",
      },
    },
    howItWorks: {
      localTitle: "Traitement 100% local",
      localDesc: "Vos fichiers sont traités directement dans votre navigateur.",
      noAccountTitle: "Sans compte",
      noAccountDesc: "Utilisez tous les outils gratuitement sans inscription ni filigrane.",
      mobileTitle: "Compatible mobile",
      mobileDesc: "Fluide sur ordinateur, tablette et smartphone.",
    },
    sections: {
      guidesTitle: "Guides PDF",
      guidesSubtitle: "Conseils pratiques pour vos documents au quotidien.",
      viewAllGuides: "Voir tous les guides",
      faqTitle: "Réponses rapides",
      seeAllQuestions: "Voir toutes les questions",
    },
    footer: {
      tagline: "Outils PDF et développeurs privés qui fonctionnent 100% dans votre navigateur.",
      popularTools: "Outils populaires",
      helpGuides: "Aide & Guides",
      project: "Projet",
      privacy: "Confidentialité",
      terms: "Conditions",
      disclaimer: "Mentions",
      adChoices: "Publicité",
    },
  },
  hi: {
    nav: {
      pdfConverter: "सभी टूल्स",
      features: "फीचर्स",
      faq: "सवाल-जवाब",
      blogs: "गाइड्स",
      feedback: "फीडबैक",
      support: "सपोर्ट",
      contact: "संपर्क",
      language: "भाषा",
    },
    hero: {
      badge: "100% ब्राउज़र में · कोई सर्वर अपलोड नहीं",
      title: "प्राइवेट PDF, डॉक्यूमेंट और AI टूल्स",
      subtitle:
        "PDF मर्ज, कंप्रेस, Excel या Word में बदलें, छुपा डेटा साफ करें, बुकमार्क जोड़ें, ऑडियो कन्वर्ट करें और पुरानी फोटो को HD बनाएं — बिल्कुल फ्री।",
      cta: "सभी टूल्स देखें",
      privacyNote: "आपकी फाइलें आपके डिवाइस से बाहर नहीं जातीं",
      quickStart: "त्वरित शुरुआत",
      statTools: "फ्री प्रो टूल्स",
      statLocal: "लोकल प्राइवेसी",
      statFree: "बिना साइनअप",
      quickTasks: {
        "merge-pdf": "फाइलें जोड़ें",
        "pdf-to-excel": "बैंक PDF → Excel",
        "compress-pdf": "साइज कम करें",
        "sanitize-pdf": "मेटाडेटा हटाएं",
      },
    },
    explorer: {
      heading: "टूल खोजें",
      toolSingular: "टूल",
      toolPlural: "टूल्स",
      searchPlaceholder: "टूल खोजें: excel, compress, audio, OCR...",
      allTools: "सभी टूल्स",
      noMatches: "कोई टूल नहीं मिला",
      noMatchesHint: "दूसरा शब्द खोजें या फिल्टर हटाएं।",
      showAll: "सभी टूल्स दिखाएं",
      groups: {
        organize: "PDF व्यवस्थित करें",
        convert: "फाइल कन्वर्ट करें",
        edit: "एडिट, साइन और प्राइवेसी",
        scan: "स्कैन और OCR",
        create: "डॉक्यूमेंट और पढ़ाई",
        developer: "डेवलपर और AI टूल्स",
      },
    },
    howItWorks: {
      localTitle: "100% लोकल प्रोसेसिंग",
      localDesc: "आपकी फाइलें सीधे आपके ब्राउज़र में प्रोसेस होती हैं।",
      noAccountTitle: "कोई अकाउंट नहीं",
      noAccountDesc: "बिना लॉगिन और बिना वॉटरमार्क के तुरंत इस्तेमाल करें।",
      mobileTitle: "फोन पर भी तेज",
      mobileDesc: "कंप्यूटर, टैबलेट और मोबाइल सभी पर शानदार काम करता है।",
    },
    sections: {
      guidesTitle: "PDF गाइड्स",
      guidesSubtitle: "रोजमर्रा के डॉक्यूमेंट काम के लिए आसान गाइड।",
      viewAllGuides: "सभी गाइड देखें",
      faqTitle: "त्वरित उत्तर",
      seeAllQuestions: "सभी सवाल देखें",
    },
    footer: {
      tagline: "100% ब्राउज़र में चलने वाले सुरक्षित और फ्री PDF टूल्स।",
      popularTools: "लोकप्रिय टूल्स",
      helpGuides: "मदद और गाइड",
      project: "प्रोजेक्ट",
      privacy: "प्राइवेसी",
      terms: "शर्तें",
      disclaimer: "डिस्क्लेमर",
      adChoices: "विज्ञापन विकल्प",
    },
  },
  de: {
    nav: {
      pdfConverter: "Alle Tools",
      features: "Funktionen",
      faq: "FAQ",
      blogs: "Ratgeber",
      feedback: "Feedback",
      support: "Support",
      contact: "Kontakt",
      language: "Sprache",
    },
    hero: {
      badge: "100% im Browser · Kein Server-Upload",
      title: "Private PDF-, Dokument- & KI-Tools",
      subtitle:
        "PDFs zusammenführen, komprimieren, in Excel/Word umwandeln, Metadaten bereinigen, Lesezeichen bearbeiten, Audio konvertieren & Fotos verbessern—direkt lokal.",
      cta: "Alle Tools entdecken",
      privacyNote: "Dateien verlassen niemals Ihr Gerät",
      quickStart: "Schnellstart",
      statTools: "Gratis Pro-Tools",
      statLocal: "Lokaler Datenschutz",
      statFree: "Ohne Anmeldung",
      quickTasks: {
        "merge-pdf": "PDFs verbinden",
        "pdf-to-excel": "Kontoauszug → Excel",
        "compress-pdf": "Größe reduzieren",
        "sanitize-pdf": "Metadaten löschen",
      },
    },
    explorer: {
      heading: "Tool finden",
      toolSingular: "Tool",
      toolPlural: "Tools",
      searchPlaceholder: "Nach Tool suchen, z.B. Excel, komprimieren, Audio, OCR...",
      allTools: "Alle Tools",
      noMatches: "Keine passenden Tools",
      noMatchesHint: "Anderen Suchbegriff testen oder Filter zurücksetzen.",
      showAll: "Alle Tools anzeigen",
      groups: {
        organize: "PDFs organisieren",
        convert: "Dateien konvertieren",
        edit: "Bearbeiten, Signieren & Datenschutz",
        scan: "Scannen & OCR",
        create: "Erstellen & Lernen",
        developer: "Entwickler & KI-Tools",
      },
    },
    howItWorks: {
      localTitle: "100% lokale Verarbeitung",
      localDesc: "Ihre Dateien werden direkt im Browser verarbeitet—ohne Upload.",
      noAccountTitle: "Kein Konto nötig",
      noAccountDesc: "Sofort kostenlos nutzbar, ohne Anmeldung und ohne Wasserzeichen.",
      mobileTitle: "Mobilfreundlich",
      mobileDesc: "Schnell und übersichtlich auf PC, Tablet und Smartphone.",
    },
    sections: {
      guidesTitle: "PDF-Ratgeber",
      guidesSubtitle: "Praktische Anleitungen für den täglichen Dokumenten-Workflow.",
      viewAllGuides: "Alle Ratgeber",
      faqTitle: "Schnelle Antworten",
      seeAllQuestions: "Alle Fragen anzeigen",
    },
    footer: {
      tagline: "Private PDF- und Entwickler-Tools, die 100% in Ihrem Browser laufen.",
      popularTools: "Beliebte Tools",
      helpGuides: "Hilfe & Ratgeber",
      project: "Projekt",
      privacy: "Datenschutz",
      terms: "AGB",
      disclaimer: "Haftungsausschluss",
      adChoices: "Werbeeinstellungen",
    },
  },
  pt: {
    nav: {
      pdfConverter: "Ferramentas",
      features: "Recursos",
      faq: "FAQ",
      blogs: "Guias",
      feedback: "Feedback",
      support: "Apoiar",
      contact: "Contato",
      language: "Idioma",
    },
    hero: {
      badge: "100% no navegador · Zero uploads",
      title: "Ferramentas Privadas de PDF, Documentos e IA",
      subtitle:
        "Junte, comprima, converta PDF para Excel ou Word, limpe metadados, edite marcadores, converta áudio e restaure fotos diretamente no seu navegador.",
      cta: "Explorar ferramentas",
      privacyNote: "Seus arquivos nunca saem do dispositivo",
      quickStart: "Início rápido",
      statTools: "Ferramentas Pro",
      statLocal: "Privacidade local",
      statFree: "Sem cadastro",
      quickTasks: {
        "merge-pdf": "Juntar arquivos",
        "pdf-to-excel": "Extrato PDF → Excel",
        "compress-pdf": "Reduzir tamanho",
        "sanitize-pdf": "Limpar metadados",
      },
    },
    explorer: {
      heading: "Encontre uma ferramenta",
      toolSingular: "ferramenta",
      toolPlural: "ferramentas",
      searchPlaceholder: "Buscar ferramenta, ex: excel, comprimir, áudio, OCR...",
      allTools: "Todas",
      noMatches: "Nenhuma ferramenta encontrada",
      noMatchesHint: "Tente outra busca ou limpe os filtros.",
      showAll: "Mostrar todas",
      groups: {
        organize: "Organizar PDFs",
        convert: "Converter arquivos",
        edit: "Editar, assinar e privacidade",
        scan: "Digitalizar e OCR",
        create: "Criar e estudar",
        developer: "Desenvolvedor e IA",
      },
    },
    howItWorks: {
      localTitle: "Processamento 100% local",
      localDesc: "Seus arquivos são processados no seu navegador sem envio ao servidor.",
      noAccountTitle: "Sem conta",
      noAccountDesc: "Use gratuitamente agora mesmo, sem login e sem marcas d'água.",
      mobileTitle: "Funciona no celular",
      mobileDesc: "Experiência rápida no computador, tablet e smartphone.",
    },
    sections: {
      guidesTitle: "Guias de PDF",
      guidesSubtitle: "Dicas práticas para o seu trabalho diário com documentos.",
      viewAllGuides: "Ver todos os guias",
      faqTitle: "Respostas rápidas",
      seeAllQuestions: "Ver todas as perguntas",
    },
    footer: {
      tagline: "Ferramentas privadas de PDF e desenvolvimento que rodam 100% no navegador.",
      popularTools: "Populares",
      helpGuides: "Ajuda e Guias",
      project: "Projeto",
      privacy: "Privacidade",
      terms: "Termos",
      disclaimer: "Aviso",
      adChoices: "Anúncios",
    },
  },
};

export function getLangMeta(code: LangCode): LangMeta {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}
