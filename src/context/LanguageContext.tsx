"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Language = 'EN' | 'TR';

type Translations = {
    [key in Language]: {
        [key: string]: string;
    };
};

const translations: Translations = {
    EN: {
        dashboard: "Dashboard",
        memory: "Memory",
        summaries: "Summaries",
        critique: "Critique",
        thesis: "Thesis",
        about: "About Y.ools",
        contact: "Contact",
        newProject: "New Project",
        projectName: "Project Name...",
        logout: "Logout",
        settings: "Settings",
        toggleTheme: "Toggle Theme",
        switchLanguage: "Switch Language",
        // Dashboard Page
        dashSubtitle: "NEO-BRUTALIST ARCHITECTURE ASSISTANT & KNOWLEDGE BASE",
        memoryCardDesc: "Enter project parameters and site data to the FINAI neural network.",
        summariesCardDesc: "Synthesize complex architectural documents and theoretical texts.",
        critiqueCardDesc: "Interact with the AI assistant for regulatory checks and design feedback.",
        thesisCardDesc: "Generate academic texts, abstracts, and conceptual frameworks for your diploma project using advanced language models.",
        proModule: "PRO MODULE",
        launchModule: "Launch Module",
        // Memory Page
        memoryTitle: "DATA ENTRY",
        memoryDesc: "Architectural Data Input & Neural Synthesis System",
        archNotes: "Architectural Notes",
        addNote: "Add Note",
        addedNotes: "Added Notes",
        mediaUpload: "Media Upload",
        dropFiles: "Drop architectural drawings or renders",
        supports: "Supports Multiple PDF, DWG, PNG, JPG",
        browseFiles: "Browse Files",
        saveAll: "BATCH SAVE",
        saving: "SAVING...",
        archiveTitle: "FINAI ARCHIVE",
        clearArchive: "CLEAR ARCHIVE",
        deleting: "DELETING...",
        refresh: "REFRESH",
        loading: "Loading Data...",
        noData: "No data available yet.",
        date: "Date",
        // Summaries Page
        summariesTitle: "FINAI ACADEMIC",
        summariesSubtitle: "SUMMARIES",
        summariesDesc: "Select notes from your memory and generate AI-powered summaries.",
        synthesisComplete: "NEURAL SYNTHESIS COMPLETE",
        summarizing: "GENERATING SUMMARY...",
        noNotesToSummarize: "NO NOTES TO SUMMARIZE",
        summarizeAll: "SUMMARIZE ALL NOTES",
        selectNotes: "SELECT NOTES TO SUMMARIZE",
        createSummary: "CREATE SUMMARY",
        yourSummaries: "YOUR SUMMARIES",
        downloadPdf: "DOWNLOAD PDF",
        saveToDrive: "SAVE TO DRIVE",
        noSummaries: "No summaries yet.\nSelect notes and generate your first summary.",
        selectedCount: "selected",
        saveSummary: "SAVE SUMMARY",
        deleteSummary: "DELETE",
        selectNotesDesc: "Choose which notes to include in the summary",
        filter: "Filter",
        all: "All",
        fetchingData: "Fetching Network Data...",
        noTextNotes: "No text notes available yet.\nAdd notes from Memory tab.",
        totalRecords: "Total Records Sync",
        // Critique Page
        newChat: "NEW CHAT",
        topicName: "Topic Name...",
        saveTopic: "SAVE TOPIC",
        save: "SAVE",
        cancel: "CANCEL",
        yonetmelikMode: "REGULATION MODE",
        archiprixMode: "ARCHIPRIX MODE",
        askAnything: "ASK FINAI ANYTHING (ENTER)...",
        yonetmelikAsk: "REGULATION FOCUSED QUESTION (ENTER)...",
        yonetmelikActive: "Regulation Active",
        stop: "STOP",
        send: "SEND",
        savedTopics: "Saved Topics",
        noSavedTopics: "No saved topics",
        messagesStr: "messages",
        projectContext: "Project Context",
        activeProject: "Active Project",
        currentZone: "Current Zone",
        // Thesis Page
        thesisOrbit: "FINAI ORBIT",
        orbitDesc: "Input Parameters & Architecture Logic",
        thesisTitleInput: "Thesis Title / Project Name",
        archContextInput: "Architectural Context / Location",
        primaryKeywords: "Primary Keywords",
        kw1: "Keyword 1",
        kw2: "Keyword 2",
        theoreticalFramework: "Theoretical Framework",
        complexityLevel: "Complexity Level",
        academicTone: "Academic Tone",
        lightTone: "Light",
        deepTone: "Deep",
        generating: "GENERATING...",
        generateText: "GENERATE TEXT",
        thesisOutput: "FINAI ACADEMIC OUTPUT",
        outputDesc: "Generated Thesis Text & Bibliography",
        copy: "COPY",
        exportPdf: "EXPORT PDF",
        enterParams: "Enter orbit parameters\nand generate text.",
        // About Page
        aboutTitle1: "ABOUT",
        aboutTitle2: "FINAI",
        aboutDesc1: "Ecosystem of generative AI tools for architects. Speed up your design process.",
        aboutDesc2: "FINAI is a comprehensive platform developed to provide the speed and precision needed by modern architectural offices. We automate the most tedious parts of the design process.",
        vision: "Our Vision",
        visionDesc: "We position technology not as an obstacle that restricts the architect's creativity, but as a catalyst that frees it.",
        tech: "Our Technology",
        techDesc: "We produce highly accurate outputs by blending the latest Generative AI models with architectural principles.",
        aboutEnding: "The practice of architecture is evolving and FINAI is at the forefront of this change.",
        contactUsBtn: "CONTACT US",
        // Contact Page
        contactTitle: "CONTACT",
        contactUs: "US",
        contactSubtitle: "DO YOU HAVE ANY QUESTIONS OR FEEDBACK? YOU CAN CONTACT US USING THE FORM BELOW.",
        nameInput: "NAME",
        namePlaceholder: "Name Surname",
        emailInput: "EMAIL",
        messageInput: "YOUR MESSAGE",
        messagePlaceholder: "Tell us how we can help...",
        sendBtn: "SEND",
        location: "LOCATION",
        locationVal: "Istanbul, Turkey",
    },
    TR: {
        dashboard: "Kontrol Paneli",
        memory: "Hafıza",
        summaries: "Özetler",
        critique: "Kritik",
        thesis: "Tez",
        about: "Y.ools Hakkında",
        contact: "İletişim",
        newProject: "Yeni Proje",
        projectName: "Proje Adı...",
        logout: "Çıkış Yap",
        settings: "Ayarlar",
        toggleTheme: "Temayı Değiştir",
        switchLanguage: "Dili Değiştir",
        // Dashboard Page
        dashSubtitle: "NEO-BRUTALİST MİMARİ ASİSTAN & BİLGİ BANKASI",
        memoryCardDesc: "Proje parametrelerini ve saha verilerini FINAI sinir ağına girin.",
        summariesCardDesc: "Karmaşık mimari dokümanları ve teorik metinleri sentezleyin.",
        critiqueCardDesc: "Yönetmelik kontrolleri ve tasarım geri bildirimi için yapay zeka asistanıyla etkileşime geçin.",
        thesisCardDesc: "Gelişmiş dil modellerini kullanarak diploma projeniz için akademik metinler, özetler ve kavramsal çerçeveler oluşturun.",
        proModule: "PRO MODÜL",
        launchModule: "Modülü Başlat",
        // Memory Page
        memoryTitle: "VERİ GİRİŞİ",
        memoryDesc: "Mimari Veri Girişi ve Nöral Sentez Sistemi",
        archNotes: "Mimari Notlar",
        addNote: "Notu Ekle",
        addedNotes: "Eklenmiş Notlar",
        mediaUpload: "Medya Yükle",
        dropFiles: "Mimari çizimleri veya renderları sürükleyin",
        supports: "Çoklu PDF, DWG, PNG, JPG Destekler",
        browseFiles: "Dosyalara Göz At",
        saveAll: "TÜMÜNÜ KAYDET",
        saving: "KAYDEDİLİYOR...",
        archiveTitle: "FINAI ARŞİVİ",
        clearArchive: "ARŞİVİ TEMİZLE",
        deleting: "SİLİNİYOR...",
        refresh: "YENİLE",
        loading: "Veriler Yükleniyor...",
        noData: "Henüz veri bulunmuyor.",
        date: "Tarih",
        // Summaries Page
        summariesTitle: "FINAI AKADEMİK",
        summariesSubtitle: "ÖZETLER",
        summariesDesc: "Hafızadaki notlarınızı seçin ve AI destekli özetler oluşturun.",
        synthesisComplete: "NÖRAL SENTEZ TAMAMLANDI",
        summarizing: "ÖZET OLUŞTURULUYOR...",
        noNotesToSummarize: "ÖZETLENECEK NOT YOK",
        summarizeAll: "TÜM NOTLARI ÖZETLE",
        selectNotes: "ÖZETLENECEK NOTLARI SEÇ",
        createSummary: "ÖZET OLUŞTUR",
        yourSummaries: "ÖZETLERİNİZ",
        downloadPdf: "PDF İNDİR",
        saveToDrive: "DRIVE'A KAYDET",
        noSummaries: "Henüz özet yok.\nNotları seçip ilk özetinizi oluşturun.",
        selectedCount: "seçili",
        saveSummary: "ÖZETİ KAYDET",
        deleteSummary: "SİL",
        selectNotesDesc: "Özete dahil edilecek notları seçin",
        filter: "Filtrele",
        all: "Tümü",
        fetchingData: "Ağdan Veriler Çekiliyor...",
        noTextNotes: "Henüz metin notu bulunmuyor.\nMemory sekmesinden not ekleyin.",
        totalRecords: "Toplam Kayıt",
        // Critique Page
        newChat: "YENİ SOHBET",
        topicName: "Konu Adı...",
        saveTopic: "KONUYU KAYDET",
        save: "KAYDET",
        cancel: "İPTAL",
        yonetmelikMode: "YÖNETMELİK MODU",
        archiprixMode: "ARCHIPRIX MODU",
        askAnything: "FINAI'A İSTEDİĞİNİ SOR (ENTER)...",
        yonetmelikAsk: "YÖNETMELİK ODAKLI SORU (ENTER)...",
        yonetmelikActive: "Yönetmelik Aktif",
        stop: "DURDUR",
        send: "GÖNDER",
        savedTopics: "Kayıtlı Konular",
        noSavedTopics: "Kayıtlı konu yok",
        messagesStr: "mesaj",
        projectContext: "Proje Bağlamı",
        activeProject: "Aktif Proje",
        currentZone: "Mevcut Bölge",
        // Thesis Page
        thesisOrbit: "FINAI YÖRÜNGE",
        orbitDesc: "Girdi Parametreleri & Mimari Mantık",
        thesisTitleInput: "Tez Başlığı / Proje Adı",
        archContextInput: "Mimari Bağlam / Lokasyon",
        primaryKeywords: "Anahtar Kelimeler",
        kw1: "Kelime 1",
        kw2: "Kelime 2",
        theoreticalFramework: "Teorik Çerçeve",
        complexityLevel: "Karmaşıklık Seviyesi",
        academicTone: "Akademik Ton",
        lightTone: "Hafif",
        deepTone: "Derin",
        generating: "ÜRETİLİYOR...",
        generateText: "METİN ÜRET",
        thesisOutput: "FINAI AKADEMİK ÇIKTI",
        outputDesc: "Üretilmiş Tez Metni & Kaynakça",
        copy: "KOPYALA",
        exportPdf: "PDF AKTAR",
        enterParams: "Yörünge parametrelerini\ngirin ve metin üretin.",
        // About Page
        aboutTitle1: "FINAI",
        aboutTitle2: "HAKKINDA",
        aboutDesc1: "Mimarlar için üretken yapay zeka araçları ekosistemi. Tasarım sürecinizi hızlandırın.",
        aboutDesc2: "FINAI, modern mimari ofislerin ihtiyaç duyduğu hızı ve hassasiyeti sağlamak amacıyla geliştirilmiş kapsamlı bir platformdur. Tasarım sürecinin en zahmetli kısımlarını otomatikleştiriyoruz.",
        vision: "Vizyonumuz",
        visionDesc: "Teknolojiyi mimarın yaratıcılığını kısıtlayan bir engel değil, onu özgürleştiren bir katalizör olarak konumlandırıyoruz.",
        tech: "Teknolojimiz",
        techDesc: "En son Generative AI modellerini mimari prensiplerle harmanlayarak yüksek doğruluk payına sahip çıktılar üretiyoruz.",
        aboutEnding: "Mimarlık pratiği evriliyor ve FINAI bu değişimin ön saflarında yer alıyor.",
        contactUsBtn: "BİZİMLE İLETİŞİME GEÇİN",
        // Contact Page
        contactTitle: "BİZE",
        contactUs: "ULAŞIN",
        contactSubtitle: "HERHANGİ BİR SORUNUZ VEYA GERİ BİLDİRİMİNİZ Mİ VAR? AŞAĞIDAKİ FORMU KULLANARAK BİZİMLE İLETİŞİME GEÇEBİLİRSİNİZ.",
        nameInput: "İSİM",
        namePlaceholder: "Adınız Soyadınız",
        emailInput: "E-POSTA",
        messageInput: "MESAJINIZ",
        messagePlaceholder: "Bize nasıl yardımcı olabileceğimizi anlatın...",
        sendBtn: "GÖNDER",
        location: "KONUM",
        locationVal: "İstanbul, Türkiye",
    }
};

interface LanguageContextType {
    language: Language;
    toggleLanguage: () => void;
    t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
    const [language, setLanguage] = useState<Language>('EN');
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
        const savedLang = localStorage.getItem('finai_language') as Language;
        if (savedLang && (savedLang === 'EN' || savedLang === 'TR')) {
            setLanguage(savedLang);
        }
    }, []);

    const toggleLanguage = () => {
        const newLang = language === 'EN' ? 'TR' : 'EN';
        setLanguage(newLang);
        localStorage.setItem('finai_language', newLang);
    };

    const t = (key: string): string => {
        // If we're during SSR, default to English to prevent hydration mismatches
        // Alternatively, we could read headers, but this is simpler for static exports.
        const activeLang = isClient ? language : 'EN';
        return translations[activeLang][key] || key;
    };

    return (
        <LanguageContext.Provider value={{ language, toggleLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (context === undefined) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
}
