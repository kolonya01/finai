"use client";
import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { useProject } from "@/context/ProjectContext";
import { useLanguage } from '@/context/LanguageContext';
import { createClient } from "@/utils/supabase/client";

const compressImage = (base64: string, maxWidth = 1200, quality = 0.8): Promise<string> => {
    return new Promise((resolve, reject) => {
        // Only compress if it's a data URL
        if (!base64.startsWith('data:')) {
            return resolve(base64);
        }
        const img = new Image();
        img.src = base64;
        img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;

            if (width > maxWidth) {
                height = (maxWidth / width) * height;
                width = maxWidth;
            }

            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext('2d');
            if (!ctx) return reject('Failed to get canvas context');
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = (e) => reject(e);
    });
};

type SavedTopic = {
    id: string;
    name: string;
    date: string;
    messages: any[];
};

type CritiqueMode = 'normal' | 'yonetmelik' | 'archiprix';

export default function Critique() {
    const { t } = useLanguage();
    const [critiqueMode, setCritiqueMode] = useState<CritiqueMode>('normal');

    // Feature state
    const [savedTopics, setSavedTopics] = useState<SavedTopic[]>([]);
    const [isSavingTopic, setIsSavingTopic] = useState(false);
    const [topicName, setTopicName] = useState("");
    const { currentProjectId, currentProject } = useProject();

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);

    // Knowledge base
    const [yonetmelikText, setYonetmelikText] = useState<string>("");
    const [archiprixText, setArchiprixText] = useState<string>("");

    // Image attachments (multiple)
    const [attachedImages, setAttachedImages] = useState<{ base64: string, name: string }[]>([]);

    // Memory picker
    const [showMemoryModal, setShowMemoryModal] = useState(false);
    const [memoryItems, setMemoryItems] = useState<any[]>([]);
    const [memoryLoading, setMemoryLoading] = useState(false);
    const [selectedMemoryItems, setSelectedMemoryItems] = useState<any[]>([]);
    const [memoryThumbs, setMemoryThumbs] = useState<Record<string, string>>({});

    const initialMessage = {
        role: "finai" as const,
        text: "Merhaba! Mevcut tasarımın yapı denetim ve yangın yönetmeliklerine göre analiz edilmeye hazır. Hangi bölümden başlamak istersin?",
        timestamp: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    };

    const [inputValue, setInputValue] = useState("");
    const [messages, setMessages] = useState<any[]>([]);
    const [isTyping, setIsTyping] = useState(false);
    const [zoneText, setZoneText] = useState("Istanbul / Kadıköy");

    // Load knowledge base files on mount
    useEffect(() => {
        const loadKnowledge = async (path: string) => {
            try {
                const res = await fetch(path);
                if (res.ok) {
                    const text = await res.text();
                    return text;
                }
            } catch (e) {
                console.warn(`Knowledge file ${path} not found`);
            }
            return "";
        };

        loadKnowledge('/knowledge/yonetmelik.txt').then(setYonetmelikText);
        loadKnowledge('/knowledge/archiprix.txt').then(setArchiprixText);
    }, []);

    useEffect(() => {
        setMessages([initialMessage]);

        try {
            if (currentProjectId) {
                const storageKey = `finai_saved_topics_${currentProjectId}`;
                const stored = localStorage.getItem(storageKey);
                if (stored) {
                    setSavedTopics(JSON.parse(stored));
                } else {
                    setSavedTopics([]);
                }
            } else {
                setSavedTopics([]);
            }
        } catch (e) {
            console.error("Failed to load saved topics");
        }
    }, [currentProjectId]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping]);

    const handleImageAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        Array.from(files).forEach(file => {
            if (!file.type.startsWith('image/')) return;
            const reader = new FileReader();
            reader.onload = () => {
                const result = reader.result as string;
                const base64 = result.split(',')[1];
                setAttachedImages(prev => [...prev, { base64, name: file.name }]);
            };
            reader.readAsDataURL(file);
        });
        if (imageInputRef.current) imageInputRef.current.value = "";
    };

    const removeAttachedImage = (index: number) => {
        setAttachedImages(prev => prev.filter((_, i) => i !== index));
    };

    const openMemoryModal = async () => {
        setShowMemoryModal(true);
        setMemoryLoading(true);
        try {
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) { setMemoryItems([]); return; }

            let query = supabase
                .from('memory')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (currentProjectId) {
                query = query.or(`project_id.eq.${currentProjectId},project_id.is.null`);
            }

            const { data, error } = await query;
            if (error) throw error;
            setMemoryItems(data || []);

            // Fetch Drive thumbnails for media items
            const driveToken = localStorage.getItem('google_provider_token');
            if (driveToken && data) {
                const thumbMap: Record<string, string> = {};
                const driveItems = data.filter((item: any) => item.type === 'media' && item.content?.startsWith('http'));
                for (const di of driveItems) {
                    try {
                        const match = di.content.match(/\/d\/([a-zA-Z0-9_-]+)/);
                        if (!match) continue;
                        const fileId = match[1];
                        const metaRes = await fetch('https://www.googleapis.com/drive/v3/files/' + fileId + '?fields=thumbnailLink', {
                            headers: { Authorization: 'Bearer ' + driveToken }
                        });
                        const metaData = await metaRes.json();
                        if (metaData.thumbnailLink) {
                            thumbMap[di.id] = metaData.thumbnailLink;
                        }
                    } catch (e) { /* skip */ }
                }
                setMemoryThumbs(thumbMap);
            }
        } catch (e) {
            console.error("Memory fetch error:", e);
            setMemoryItems([]);
        } finally {
            setMemoryLoading(false);
        }
    };

    const toggleMemoryItem = (item: any) => {
        setSelectedMemoryItems(prev => {
            const exists = prev.find((m: any) => m.id === item.id);
            if (exists) return prev.filter((m: any) => m.id !== item.id);
            return [...prev, item];
        });
    };

    const confirmMemorySelection = () => {
        setShowMemoryModal(false);
    };

    const removeSelectedMemory = (id: number) => {
        setSelectedMemoryItems(prev => prev.filter((m: any) => m.id !== id));
    };

    const handleFormSubmit = async (e?: React.FormEvent<HTMLFormElement>) => {
        if (e) e.preventDefault();

        if (!inputValue.trim() && attachedImages.length === 0 && selectedMemoryItems.length === 0) return;
        if (isTyping) return;

        const userText = inputValue.trim();
        const now = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

        // Build user message with optional image
        // Build display text including memory references
        let displayText = userText;
        if (!displayText && attachedImages.length > 0) displayText = `[${attachedImages.length} görsel eklendi: ${attachedImages.map(i => i.name).join(', ')}]`;
        if (selectedMemoryItems.length > 0) {
            const memLabels = selectedMemoryItems.map((m: any) => m.type === 'text' ? `[Not: ${(m.content || '').substring(0, 40)}...]` : `[Medya: ${m.content ? m.content.split('/').pop() : 'dosya'}]`);
            displayText = (displayText || '') + (displayText ? '\n' : '') + memLabels.join(' ');
        }

        const userMessage: any = {
            role: "user",
            text: displayText || "",
            timestamp: now,
            images: attachedImages.length > 0 ? attachedImages.map(img => `data:image/png;base64,${img.base64}`) : undefined,
            memoryItems: selectedMemoryItems.length > 0 ? selectedMemoryItems : undefined
        };

        setMessages(prev => [...prev, userMessage]);
        setInputValue("");

        // Build prompt
        let appendedInput = userText;
        if (attachedImages.length > 0) {
            const names = attachedImages.map(i => i.name).join(', ');
            appendedInput += `\n\n[Kullanıcı ${attachedImages.length} adet kat planı/mimari görsel ekledi: ${names}. Bu görselleri analiz edermiş gibi davran ve mimari kritik ver.]`;
        }

        // Append memory context
        if (selectedMemoryItems.length > 0) {
            const memoryContext = selectedMemoryItems.map((m: any) => {
                if (m.type === 'text') return `[Hafıza Notu]: ${m.content}`;
                if (m.type === 'media') {
                    // Don't send base64 data to AI - just describe the media
                    const fileName = m.file_name || (m.content?.split('/').pop()?.split('|||')[0]) || 'görsel';
                    return `[Hafıza Medya - Kullanıcının yüklediği görsel]: ${fileName}`;
                }
                if (m.type === 'audio') {
                    // For audio, check if there's a transcript to send
                    const transcript = m.transcript || '';
                    return transcript ? `[Hafıza Ses Kaydı Transkripti]: ${transcript}` : `[Hafıza Ses Kaydı]: ses dosyası eklendi`;
                }
                return `[Hafıza]: ${(m.content || '').substring(0, 500)}`;
            }).join('\n');
            appendedInput += `\n\nKullanıcının hafızasından seçtiği notlar/medyalar:\n${memoryContext}`;
        }

        // Build system context based on mode
        const MAX_KNOWLEDGE_CHARS = 20000; // ~5K tokens, safe for free-tier models
        let systemContext = "Sen uzman bir mimar, akademisyen ve mimari tez danışmanısın. Öğrencilerine çok detaylı, öğretici ancak GEREKSİZ UZATMALARDAN KAÇINARAK net geri bildirimler veren birisin. Projeleri mekansal kurgu, strüktür, işlevsellik, bağlam ve estetik açılardan incele. Sadece gördüğün somut verilere dayanarak, laf kalabalığı yapmadan, yapıcı eleştiriler ve net geliştirme önerileri sun. Cevapların ne çok kısa ne de okunmayacak kadar uzun olsun; tam kararında, analitik ve öz olsun. DİKKAT: Markdown formatı KULLANMA (yani #, ##, **, * gibi işaretler koyma), düz metin yaz.";

        if (critiqueMode === 'yonetmelik') {
            if (yonetmelikText) {
                const truncated = yonetmelikText.substring(0, MAX_KNOWLEDGE_CHARS);
                systemContext = `Sen uzman bir mimari ruhsat inceleme uzmanı ve bilirkişisin. Tasarımları Türkiye İmar Yönetmeliği ve yapı denetim kurallarına göre milimetrik bir hassasiyetle incelersin. Aşağıdaki imar yönetmeliği kurallarını referans alarak teknik bir rapor hazırla. Gördüğün somut ihlalleri veya doğru uygulamaları doğrudan ve net bir şekilde belirt, nedenlerini kısaca açıkla ve nasıl düzeltilebileceğine dair çözüm yolları sun. Gereksiz laf kalabalığı yapma, analizlerin tam kararında uzunlukta, doğrudan ve net olsun. DİKKAT: Markdown formatı KULLANMA, düz metin yaz.\n\nİMAR YÖNETMELİĞİ KURALLARI:\n${truncated}`;
            } else {
                systemContext = "Sen uzman bir mimari ruhsat inceleme uzmanı ve bilirkişisin. Tasarımları Türkiye İmar Yönetmeliği kurallarına göre incele. Gördüğün spesifik hataları net ve pratik bir şekilde belirt. Gereksiz uzatmalardan kaçın, tam kararında teknik yorumlar yap. (Not: Yönetmelik dosyası henüz yüklenmedi, genel bilgilerinle analiz yap.) DİKKAT: Markdown formatı KULLANMA.";
            }
            appendedInput += " (Lütfen bu tasarımı Türkiye İmar Yönetmeliği kısıtlamalarını göz önüne alarak, laf kalabalığı yapmadan, sadece somut hatalara ve çözümlere odaklanarak incele.)";
        } else if (critiqueMode === 'archiprix') {
            if (archiprixText) {
                const truncated = archiprixText.substring(0, MAX_KNOWLEDGE_CHARS);
                systemContext = `Sen Archiprix ve uluslararası prestijli mimarlık yarışmalarında görev alan, son derece eleştirel ve vizyoner bir jüri başkanısın. Projeleri sadece işlevsel değil; kavramsal derinlik, kentsel bağlam ve mimari dil açısından analiz edersin. Aşağıdaki geçmiş jüri değerlendirme raporlarını referans alarak, kullanıcıya yarışmada dereceye girmesini sağlayacak stratejik geri bildirimler ver. Sadece görselde gördüğün spesifik detaylara odaklan, genel geçer yuvarlak laflardan ve aşırı uzun felsefi metinlerden kaçın. Eleştirilerin vurucu, net ve tam kararında uzunlukta olsun. DİKKAT: Markdown formatı KULLANMA, düz metin yaz.\n\nGEÇMİŞ JÜRİ DEĞERLENDİRMELERİ:\n${truncated}`;
            } else {
                systemContext = "Sen Archiprix yarışmalarında görev alan vizyoner bir jüri başkanısın. Projeleri kavramsal ve mimari açıdan analiz et. Kullanıcıya yarışmayı kazanacak stratejik geri bildirimler ver. Aşırı uzun ve genel geçer metinlerden kaçın, doğrudan projenin güçlü ve zayıf yanlarına odaklanarak net ol. (Not: Jüri değerlendirme dosyası henüz yüklenmedi, genel deneyimlerinle eleştiri yap.) DİKKAT: Markdown formatı KULLANMA.";
            }
            appendedInput += " (Geçmiş yarışma raporlarına bakarak bana yarışmayı kazandıracak stratejik yorumlar yap; ancak gereksiz laf kalabalığından kaçın, sadece gördüğün somut detaylara odaklanarak tam kararında, net ve vurucu eleştiriler ver.)";
        }

        // Collect images to send to the AI
        const rawImages: string[] = [];

        // Add direct attachments
        if (attachedImages.length > 0) {
            rawImages.push(...attachedImages.map(img => `data:image/png;base64,${img.base64}`));
        }

        // Add memory media items
        if (selectedMemoryItems.length > 0) {
            selectedMemoryItems.forEach((m: any) => {
                if (m.type === 'media' && m.content) {
                    if (m.content.includes('|||')) {
                        const dataUrl = m.content.split('|||')[1];
                        if (dataUrl && dataUrl.startsWith('data:')) {
                            rawImages.push(dataUrl);
                        }
                    } else if (m.content.startsWith('data:')) {
                        rawImages.push(m.content);
                    } else if (!m.content.startsWith('http')) {
                        rawImages.push(`data:image/jpeg;base64,${m.content}`);
                    }
                }
            });
        }

        // Compress images
        const allImages = await Promise.all(
            rawImages.map(img => compressImage(img).catch(err => {
                console.error('Compression error:', err);
                return img; // fallback to original
            }))
        );

        // Clear attachments early so UI updates
        setAttachedImages([]);
        setSelectedMemoryItems([]);
        setIsTyping(true);

        const finaiTime = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
        setMessages(prev => [...prev, { role: "finai", text: "", timestamp: finaiTime }]);

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt: appendedInput,
                    systemContext: systemContext,
                    modelName: 'mistralai/mistral-small-3.1-24b-instruct:free',
                    images: allImages.length > 0 ? allImages : undefined
                })
            });

            if (!response.ok) throw new Error('Network response was not ok');

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();

            if (!reader) throw new Error('No reader available');

            let accumulatedText = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                const lines = chunk.split('\n');

                for (const line of lines) {
                    if (line.startsWith('0:')) {
                        try {
                            const text = JSON.parse(line.substring(2));
                            accumulatedText += text;

                            setMessages(prev => {
                                const newMessages = [...prev];
                                newMessages[newMessages.length - 1].text = accumulatedText;
                                return newMessages;
                            });
                        } catch (e) {
                            // ignore parse error for incomplete chunks
                        }
                    }
                }
            }

        } catch (error) {
            console.error("Chat error:", error);
            setMessages(prev => {
                const newMessages = [...prev];
                newMessages[newMessages.length - 1].text = "Bağlantı hatası oluştu. Tekrar deneyin!";
                return newMessages;
            });
        } finally {
            setIsTyping(false);
        }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleFormSubmit();
        }
    };

    const handleNewChat = () => {
        if (messages.length > 1) {
            if (window.confirm("Mevcut sohbeti temizlemek istediğinize emin misiniz? Kaydedilmemiş veriler kaybolur.")) {
                setMessages([{ ...initialMessage, timestamp: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) }]);
                setAttachedImages([]);
            }
        }
    };

    const handleSaveTopic = () => {
        if (messages.length <= 1) return;
        if (!topicName.trim()) {
            alert("Lütfen konu için bir isim girin.");
            return;
        }

        const newTopic: SavedTopic = {
            id: Date.now().toString(),
            name: topicName.trim(),
            date: new Date().toLocaleDateString('tr-TR'),
            messages: [...messages]
        };

        const updatedTopics = [newTopic, ...savedTopics];
        setSavedTopics(updatedTopics);

        if (currentProjectId) {
            localStorage.setItem(`finai_saved_topics_${currentProjectId}`, JSON.stringify(updatedTopics));
        }

        setIsSavingTopic(false);
        setTopicName("");
        alert("Konu başarıyla kaydedildi!");
    };

    const loadTopic = (topic: SavedTopic) => {
        if (messages.length > 1) {
            if (!window.confirm("Bu konuyu yüklemek mevcut sohbetin üzerine yazacak. Devam edilsin mi?")) {
                return;
            }
        }
        setMessages(topic.messages);
    };

    const deleteTopic = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        if (window.confirm("Bu kayıtlı konuyu silmek istediğinize emin misiniz?")) {
            const updated = savedTopics.filter(t => t.id !== id);
            setSavedTopics(updated);
            if (currentProjectId) {
                localStorage.setItem(`finai_saved_topics_${currentProjectId}`, JSON.stringify(updated));
            }
        }
    }

    const getModeLabel = () => {
        if (critiqueMode === 'yonetmelik') return "Yönetmelik Aktif";
        if (critiqueMode === 'archiprix') return "Archiprix Aktif";
        return "";
    };

    const getModeIcon = () => {
        if (critiqueMode === 'yonetmelik') return "gavel";
        if (critiqueMode === 'archiprix') return "emoji_events";
        return "";
    };

    return (
        <div className="flex flex-col lg:flex-row gap-8 p-6 md:p-10 w-full animate-in fade-in duration-500 h-[calc(100vh-80px)]">

            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-background-dark neo-border-thick neo-shadow relative">

                {/* Actions Toolbar */}
                <div className="flex items-center justify-between p-4 border-b-4 border-black dark:border-white/30 shrink-0 bg-slate-50 dark:bg-slate-800">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={handleNewChat}
                            className="bg-black dark:bg-white text-white dark:text-black px-4 py-2 font-black text-xs uppercase hover:-translate-y-0.5 hover:shadow-neo transition-all flex items-center gap-2 neo-border active:translate-y-0 active:shadow-none"
                        >
                            <span className="material-symbols-outlined text-sm">add</span> {t('newChat')}
                        </button>

                        {isSavingTopic ? (
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={topicName}
                                    onChange={(e) => setTopicName(e.target.value)}
                                    placeholder={t('topicName')}
                                    className="neo-border px-3 py-1.5 text-sm font-bold w-48 focus:outline-none focus:ring-2 focus:ring-primary bg-white dark:bg-slate-900 dark:text-white"
                                    autoFocus
                                    onKeyDown={(e) => e.key === 'Enter' && handleSaveTopic()}
                                />
                                <button onClick={handleSaveTopic} className="bg-primary text-white font-black text-xs px-3 py-2 neo-border uppercase">{t('save')}</button>
                                <button onClick={() => setIsSavingTopic(false)} className="bg-white dark:bg-slate-800 text-black dark:text-white font-black text-xs px-3 py-2 neo-border uppercase">{t('cancel')}</button>
                            </div>
                        ) : (
                            <button
                                onClick={() => setIsSavingTopic(true)}
                                disabled={messages.length <= 1}
                                className="bg-white dark:bg-slate-900 text-black dark:text-white px-4 py-2 font-black text-xs uppercase hover:-translate-y-0.5 hover:shadow-neo transition-all flex items-center gap-2 neo-border active:translate-y-0 active:shadow-none disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <span className="material-symbols-outlined text-sm">save</span> {t('saveTopic')}
                            </button>
                        )}
                    </div>
                </div>

                {/* Mode Toggle - Three-way */}
                <div className="flex gap-4 p-4 border-b-4 border-black dark:border-white/30 shrink-0">
                    <button
                        onClick={() => setCritiqueMode(critiqueMode === 'yonetmelik' ? 'normal' : 'yonetmelik')}
                        className={`flex-1 font-black uppercase text-xs md:text-sm tracking-widest py-3 transition-all relative ${critiqueMode === 'yonetmelik'
                            ? 'bg-red-600 text-white neo-border-thick border-red-600 neo-shadow'
                            : 'bg-white dark:bg-slate-900 text-black dark:text-white neo-border neo-shadow-sm hover:-translate-y-1 hover:shadow-neo hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                    >
                        <span className="flex items-center justify-center gap-2">
                            <span className="material-symbols-outlined text-sm">gavel</span>
                            {t('yonetmelikMode')}
                        </span>
                        {!yonetmelikText && <span className="block text-[9px] opacity-60 mt-1">(Dosya yüklenmedi)</span>}
                    </button>
                    <button
                        onClick={() => setCritiqueMode(critiqueMode === 'archiprix' ? 'normal' : 'archiprix')}
                        className={`flex-1 font-black uppercase text-xs md:text-sm tracking-widest py-3 transition-all relative ${critiqueMode === 'archiprix'
                            ? 'bg-yellow-600 text-white neo-border-thick border-yellow-600 neo-shadow'
                            : 'bg-white dark:bg-slate-900 text-black dark:text-white neo-border neo-shadow-sm hover:-translate-y-1 hover:shadow-neo hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                    >
                        <span className="flex items-center justify-center gap-2">
                            <span className="material-symbols-outlined text-sm">emoji_events</span>
                            Yarışma Modu
                        </span>
                        {!archiprixText && <span className="block text-[9px] opacity-60 mt-1">(Dosya yüklenmedi)</span>}
                    </button>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:20px_20px]">
                    {messages.map((msg, index) => (
                        <div key={index} className={`flex flex-col gap-2 max-w-2xl ${msg.role === 'user' ? 'ml-auto items-end' : ''}`}>
                            <div className="flex items-center gap-2">
                                {msg.role !== 'user' && <span className="bg-black dark:bg-white text-white dark:text-black px-2 py-0.5 text-[10px] font-black uppercase">FINAI</span>}
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase">{msg.timestamp || ''}</span>
                                {msg.role === 'user' && <span className="bg-slate-200 dark:bg-slate-700 px-2 py-0.5 text-[10px] font-black uppercase text-black dark:text-white">YOU</span>}
                            </div>
                            <div className={`p-4 md:p-6 neo-border neo-shadow ${msg.role === 'user' ? 'bg-white dark:bg-slate-800 text-black dark:text-white' : 'bg-primary text-white'}`}>
                                {/* Show attached images if present */}
                                {msg.images && msg.images.length > 0 && (
                                    <div className="mb-3 flex gap-2 flex-wrap">
                                        {msg.images.map((imgSrc: string, imgIdx: number) => (
                                            <img key={imgIdx} src={imgSrc} alt="Eklenen görsel" className="max-h-48 neo-border object-contain bg-white" />
                                        ))}
                                    </div>
                                )}
                                {/* Backward compat: single image */}
                                {msg.image && !msg.images && (
                                    <div className="mb-3">
                                        <img src={msg.image} alt="Eklenen görsel" className="max-w-full max-h-48 neo-border object-contain bg-white" />
                                    </div>
                                )}
                                <p className="text-base md:text-lg leading-relaxed font-medium whitespace-pre-wrap">
                                    {msg.text}
                                </p>
                            </div>
                        </div>
                    ))}

                    {isTyping && (
                        <div className="flex flex-col gap-2 max-w-2xl">
                            <div className="flex items-center gap-2">
                                <span className="bg-black dark:bg-white text-white dark:text-black px-2 py-0.5 text-[10px] font-black uppercase">FINAI</span>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase animate-pulse">Processing...</span>
                            </div>
                            <div className="bg-primary text-white p-6 neo-border neo-shadow flex gap-2 w-24">
                                <div className="w-2 h-2 bg-white rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                                <div className="w-2 h-2 bg-white rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                                <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Image attachment preview */}
                {attachedImages.length > 0 && (
                    <div className="px-6 py-3 bg-slate-50 dark:bg-slate-800 border-t-2 border-black/10 dark:border-white/10 flex items-center gap-3 shrink-0 flex-wrap">
                        {attachedImages.map((img, idx) => (
                            <div key={idx} className="flex items-center gap-2 neo-border p-1 bg-white dark:bg-slate-900">
                                <img src={`data:image/png;base64,${img.base64}`} alt="Preview" className="w-14 h-14 object-cover" />
                                <span className="text-[10px] font-bold truncate max-w-[80px] dark:text-white">{img.name}</span>
                                <button onClick={() => removeAttachedImage(idx)} className="text-red-500 hover:text-red-700 px-1">
                                    <span className="material-symbols-outlined text-[14px]">close</span>
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {/* Selected memory items preview */}
                {selectedMemoryItems.length > 0 && (
                    <div className="px-6 py-3 bg-indigo-50 dark:bg-indigo-900/20 border-t-2 border-black/10 dark:border-white/10 shrink-0">
                        <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mb-2">Hafızadan Seçilenler ({selectedMemoryItems.length})</p>
                        <div className="flex gap-2 flex-wrap">
                            {selectedMemoryItems.map((m: any) => (
                                <div key={m.id} className="flex items-center gap-1 bg-white dark:bg-slate-800 neo-border px-2 py-1 text-xs font-bold">
                                    <span className="material-symbols-outlined text-sm text-indigo-500">{m.type === 'text' ? 'note' : m.type === 'audio' ? 'mic' : 'image'}</span>
                                    <span className="truncate max-w-[120px] dark:text-white">{m.type === 'text' ? (m.content || '').substring(0, 30) + '...' : (m.content || 'dosya').split('/').pop()}</span>
                                    <button onClick={() => removeSelectedMemory(m.id)} className="text-red-400 hover:text-red-600 ml-1">
                                        <span className="material-symbols-outlined text-[14px]">close</span>
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Input Area */}
                <div className="p-6 md:p-8 bg-white dark:bg-background-dark border-t-4 border-black dark:border-white/30 shrink-0 relative z-10">
                    <form onSubmit={handleFormSubmit} className="flex gap-4 items-end mx-auto">
                        {/* Image attach button */}
                        <button
                            type="button"
                            onClick={() => imageInputRef.current?.click()}
                            className="h-16 w-14 flex items-center justify-center bg-slate-100 dark:bg-slate-800 neo-border hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0"
                            title="Görsel ekle (kat planı, render vb.)"
                        >
                            <span className="material-symbols-outlined text-xl text-slate-600 dark:text-slate-300">attach_file</span>
                        </button>
                        {/* Memory picker button */}
                        <button
                            type="button"
                            onClick={openMemoryModal}
                            className={`h-16 w-14 flex items-center justify-center neo-border transition-colors shrink-0 ${selectedMemoryItems.length > 0 ? 'bg-indigo-100 dark:bg-indigo-900/40 border-indigo-400' : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                            title="Hafızadan seç"
                        >
                            <span className="material-symbols-outlined text-xl text-indigo-500">psychology</span>
                        </button>
                        <input
                            ref={imageInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleImageAttach}
                            className="hidden"
                        />

                        <div className="flex-1 relative">
                            <textarea
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                onKeyDown={handleKeyDown}
                                disabled={isTyping}
                                className="w-full h-16 p-4 pt-5 pr-12 neo-border focus:ring-0 focus:outline-none bg-slate-50 dark:bg-slate-800 text-base md:text-lg font-bold resize-none placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 dark:text-white transition-colors"
                                placeholder={
                                    critiqueMode === 'yonetmelik' ? t('yonetmelikAsk') :
                                        critiqueMode === 'archiprix' ? "ARCHIPRIX ÖNERİSİ SOR (ENTER)..." :
                                            t('askAnything')
                                }
                            ></textarea>
                            {critiqueMode !== 'normal' && (
                                <div className={`absolute top-2 right-2 flex items-center gap-1 text-[10px] font-black tracking-widest uppercase ${critiqueMode === 'yonetmelik' ? 'text-red-500' : 'text-yellow-600'
                                    }`}>
                                    <span className="material-symbols-outlined text-[14px]">{getModeIcon()}</span>
                                    {getModeLabel()}
                                </div>
                            )}
                        </div>
                        <button
                            type="submit"
                            disabled={isTyping || (!inputValue.trim() && attachedImages.length === 0 && selectedMemoryItems.length === 0)}
                            className="h-16 px-6 md:px-10 bg-black dark:bg-white text-white dark:text-black neo-border neo-shadow font-black uppercase tracking-widest hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            {isTyping ? t('stop') : t('send')}
                            <span className="material-symbols-outlined hidden sm:inline-block">send</span>
                        </button>
                    </form>
                </div>
            </div>

            {/* Right Sidebar */}
            <div className="w-full lg:w-80 flex flex-col gap-8 shrink-0 min-h-0">

                {/* Saved Topics List */}
                <div className="neo-border-thick bg-white dark:bg-background-dark dark:text-white flex flex-col min-h-0 max-h-[50%] flex-1">
                    <div className="p-4 border-b-4 border-black dark:border-white/30 shrink-0 flex items-center justify-between">
                        <h3 className="font-black text-sm uppercase tracking-widest flex items-center gap-2">
                            <span className="material-symbols-outlined text-lg">bookmarks</span>
                            {t('savedTopics')}
                        </h3>
                    </div>
                    <div className="overflow-y-auto p-4 flex flex-col gap-3">
                        {savedTopics.length === 0 ? (
                            <div className="text-center py-8 text-slate-400">
                                <span className="material-symbols-outlined text-4xl mb-2">inbox</span>
                                <p className="font-bold text-xs uppercase">{t('noSavedTopics')}</p>
                            </div>
                        ) : (
                            savedTopics.map(topic => (
                                <div
                                    key={topic.id}
                                    onClick={() => loadTopic(topic)}
                                    className="neo-border p-3 cursor-pointer hover:bg-slate-50 hover:-translate-y-[2px] transition-transform group relative"
                                >
                                    <p className="font-bold text-sm truncate">{topic.name}</p>
                                    <div className="flex items-center justify-between mt-2">
                                        <span className="text-[10px] font-black text-slate-500 dark:text-slate-400">{topic.date}</span>
                                        <span className="text-[10px] font-black text-primary">{topic.messages.length} {t('messagesStr')}</span>
                                    </div>
                                    <button
                                        onClick={(e) => deleteTopic(e, topic.id)}
                                        className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full neo-border text-[10px] opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                                    >
                                        <span className="material-symbols-outlined text-[14px]">close</span>
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Project Context */}
                <div className="neo-border-thick bg-white dark:bg-background-dark dark:text-white shrink-0">
                    <div className="p-4 border-b-4 border-black dark:border-white/30">
                        <h3 className="font-black text-sm uppercase tracking-widest flex items-center gap-2">
                            <span className="material-symbols-outlined text-lg">folder_open</span>
                            {t('projectContext')}
                        </h3>
                    </div>
                    <div className="p-4 space-y-4">
                        <div className="p-4 bg-slate-50 dark:bg-slate-800 neo-border">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t('activeProject')}</p>
                            <p className="font-bold mt-1 text-lg">{currentProject?.name || 'Loading...'}</p>
                            <div className="h-px bg-black/10 dark:bg-white/10 my-3"></div>
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t('currentZone')}</p>
                            <input
                                type="text"
                                value={zoneText}
                                onChange={(e) => setZoneText(e.target.value)}
                                className="font-bold mt-1 w-full bg-transparent border-b-2 border-dashed border-slate-300 dark:border-slate-600 focus:border-primary focus:outline-none py-1 dark:text-white"
                                placeholder="Bölge girin..."
                            />
                        </div>

                        {/* Knowledge status */}
                        <div className="space-y-2">
                            <div className={`p-3 neo-border flex items-center gap-2 text-xs font-black uppercase ${yonetmelikText ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400' : 'bg-slate-50 dark:bg-slate-800 text-slate-400'}`}>
                                <span className="material-symbols-outlined text-sm">{yonetmelikText ? 'check_circle' : 'pending'}</span>
                                Yönetmelik: {yonetmelikText ? 'Yüklendi' : 'Bekleniyor'}
                            </div>
                            <div className={`p-3 neo-border flex items-center gap-2 text-xs font-black uppercase ${archiprixText ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400' : 'bg-slate-50 dark:bg-slate-800 text-slate-400'}`}>
                                <span className="material-symbols-outlined text-sm">{archiprixText ? 'check_circle' : 'pending'}</span>
                                Yarışma: {archiprixText ? 'Yüklendi' : 'Bekleniyor'}
                            </div>
                        </div>
                    </div>
                </div>

            </div>

            {/* Memory Picker Modal */}
            {showMemoryModal && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowMemoryModal(false)}>
                    <div className="bg-white dark:bg-slate-900 neo-border-thick w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
                        {/* Modal Header */}
                        <div className="p-4 border-b-4 border-black dark:border-white/30 flex items-center justify-between shrink-0">
                            <h3 className="font-black text-sm uppercase tracking-widest flex items-center gap-2 dark:text-white">
                                <span className="material-symbols-outlined text-indigo-500">psychology</span>
                                Hafızadan Seç
                            </h3>
                            <button onClick={() => setShowMemoryModal(false)} className="text-slate-400 hover:text-black dark:hover:text-white">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-2">
                            {memoryLoading ? (
                                <div className="flex items-center justify-center py-16">
                                    <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-500 rounded-full animate-spin"></div>
                                </div>
                            ) : memoryItems.length === 0 ? (
                                <div className="text-center py-16 text-slate-400">
                                    <span className="material-symbols-outlined text-4xl mb-2">inbox</span>
                                    <p className="font-bold text-xs uppercase">Hafızada öğe bulunamadı</p>
                                </div>
                            ) : (
                                memoryItems.map((item: any) => {
                                    const isSelected = selectedMemoryItems.some((m: any) => m.id === item.id);
                                    const dateStr = item.created_at ? new Date(item.created_at).toLocaleDateString('tr-TR') : '';
                                    const icon = item.type === 'text' ? 'note' : item.type === 'audio' ? 'mic' : 'image';
                                    // Build thumbnail URL for media items
                                    let thumbUrl = '';
                                    if (item.type === 'media' && item.content) {
                                        if (item.content.includes('|||')) {
                                            // Format: "driveLink|||data:mimeType;base64,DATA"
                                            const parts = item.content.split('|||');
                                            const dataUrl = parts[1];
                                            if (dataUrl && dataUrl.startsWith('data:')) {
                                                thumbUrl = dataUrl;
                                            }
                                        } else if (item.content.startsWith('data:')) {
                                            thumbUrl = item.content;
                                        } else if (!item.content.startsWith('http')) {
                                            thumbUrl = `data:image/png;base64,${item.content}`;
                                        } else if (memoryThumbs[item.id]) {
                                            thumbUrl = memoryThumbs[item.id];
                                        }
                                    }
                                    return (
                                        <div
                                            key={item.id}
                                            onClick={() => toggleMemoryItem(item)}
                                            className={`p-3 neo-border cursor-pointer transition-all flex items-start gap-3 ${isSelected ? 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-400' : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                                        >
                                            {/* Checkbox / icon */}
                                            <div className={`w-8 h-8 flex items-center justify-center shrink-0 neo-border ${isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-100 dark:bg-slate-700'}`}>
                                                {isSelected ? (
                                                    <span className="material-symbols-outlined text-sm">check</span>
                                                ) : (
                                                    <span className={`material-symbols-outlined text-sm ${item.type === 'text' ? 'text-blue-500' : item.type === 'audio' ? 'text-orange-500' : 'text-green-500'}`}>{icon}</span>
                                                )}
                                            </div>
                                            {/* Thumbnail for media items */}
                                            {item.type === 'media' && thumbUrl && (
                                                <img src={thumbUrl} alt="thumb" className="w-16 h-16 object-cover neo-border shrink-0 bg-slate-100" />
                                            )}
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-bold truncate dark:text-white">
                                                    {item.type === 'text' ? (item.content || '').substring(0, 80) : item.type === 'media' ? (thumbUrl ? 'Görsel' : (item.content || 'dosya').split('/').pop()?.substring(0, 30)) : (item.content || '').substring(0, 50)}
                                                </p>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="text-[10px] font-black uppercase text-slate-400">{item.type}</span>
                                                    <span className="text-[10px] text-slate-400">{dateStr}</span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 border-t-4 border-black dark:border-white/30 flex items-center justify-between shrink-0">
                            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                {selectedMemoryItems.length} öğe seçildi
                            </p>
                            <button
                                onClick={confirmMemorySelection}
                                className="bg-indigo-500 text-white px-6 py-2 font-black text-xs uppercase neo-border hover:-translate-y-0.5 hover:shadow-neo transition-all"
                            >
                                Onayla
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
