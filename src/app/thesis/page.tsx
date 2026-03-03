"use client";
import { useState } from "react";
import { useCompletion } from '@ai-sdk/react';
import { useLanguage } from '@/context/LanguageContext';

export default function ThesisGenerator() {
    const { t } = useLanguage();
    const [title, setTitle] = useState("");
    const [context, setContext] = useState("");
    const [keyword1, setKeyword1] = useState("");
    const [keyword2, setKeyword2] = useState("");
    const [framework, setFramework] = useState("Parametricism");
    const [complexity, setComplexity] = useState("50");

    const { completion, complete, isLoading } = useCompletion({
        api: '/api/chat',
        body: {
            modelName: 'qwen/qwen-2.5-72b-instruct:free',
            systemContext: "Sen kıdemli bir mimari tez danışmanısın. Verilen başlık doğrultusunda, belirlediğim yörüngeden çıkmadan profesyonel bir tez bölümü yaz. Akademik, ağır ve inandırıcı bir dil kullan."
        }
    });

    const handleGenerate = async () => {
        if (!title.trim()) {
            alert("Lütfen en azından bir Tez Başlığı giriniz.");
            return;
        }

        const promptText = `
            Tez Başlığı: ${title}
            Bağlam/Lokasyon: ${context || 'Belirtilmedi'}
            Anahtar Kelimeler: ${keyword1}, ${keyword2}
            Teorik Çerçeve: ${framework}
            Karmaşıklık Seviyesi: ${complexity}/100
            
            Lütfen bu yörüngeye bağlı kalarak profesyonel, akademik bir tez bölümü (Özet, Giriş ve Metodoloji dahil) yaz ve sonuna uydurma akademik kaynakçalar (Bibliography) ekle. Metni okunabilir İngilizce veya Türkçe olarak, Markdown (veya düz metin formatında paragraflandırarak) yaz.
        `;

        try {
            await complete(promptText);
        } catch (error) {
            console.error("Thesis generation error:", error);
            alert("Bağlantı hatası oluştu.");
        }
    };

    const handleCopy = () => {
        if (completion) {
            navigator.clipboard.writeText(completion);
            alert("Metin kopyalandı!");
        }
    };

    return (
        <div className="flex flex-col lg:flex-row gap-8 p-6 md:p-10 w-full animate-in fade-in duration-500 min-h-[calc(100vh-80px)] bg-slate-50 dark:bg-slate-900">

            {/* Left Block: FINAI YÖRÜNGE (Input) */}
            <section className="flex-1 neo-border-thick bg-white dark:bg-background-dark p-6 md:p-8 neo-shadow flex flex-col h-full group">
                <div className="border-b-4 border-black dark:border-white/30 pb-4 mb-6">
                    <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight italic text-primary group-hover:translate-x-1 transition-transform">
                        {t('thesisOrbit')}
                    </h2>
                    <p className="text-xs md:text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">
                        {t('orbitDesc')}
                    </p>
                </div>

                <div className="flex-1 flex flex-col gap-6">
                    <div className="flex flex-col gap-2">
                        <label className="font-black uppercase text-xs md:text-sm italic tracking-widest dark:text-white">{t('thesisTitleInput')}</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            disabled={isLoading}
                            className="p-4 text-base md:text-lg font-bold bg-slate-50 dark:bg-slate-800 dark:text-white neo-border focus:bg-white dark:focus:bg-slate-900 transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600"
                            placeholder="e.g. Kinetic Facades in Arid Climates"
                        />
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="font-black uppercase text-xs md:text-sm italic tracking-widest dark:text-white">{t('archContextInput')}</label>
                        <input
                            type="text"
                            value={context}
                            onChange={(e) => setContext(e.target.value)}
                            disabled={isLoading}
                            className="p-4 text-base md:text-lg font-bold bg-slate-50 dark:bg-slate-800 dark:text-white neo-border focus:bg-white dark:focus:bg-slate-900 transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600"
                            placeholder="Enter city, district or specific site..."
                        />
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="font-black uppercase text-xs md:text-sm italic tracking-widest dark:text-white">{t('primaryKeywords')}</label>
                        <div className="grid grid-cols-2 gap-4">
                            <input
                                type="text"
                                value={keyword1}
                                onChange={(e) => setKeyword1(e.target.value)}
                                disabled={isLoading}
                                className="p-4 font-bold bg-slate-50 dark:bg-slate-800 dark:text-white neo-border focus:bg-white dark:focus:bg-slate-900 transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600"
                                placeholder={t('kw1')}
                            />
                            <input
                                type="text"
                                value={keyword2}
                                onChange={(e) => setKeyword2(e.target.value)}
                                disabled={isLoading}
                                className="p-4 font-bold bg-slate-50 dark:bg-slate-800 dark:text-white neo-border focus:bg-white dark:focus:bg-slate-900 transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600"
                                placeholder={t('kw2')}
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="font-black uppercase text-xs md:text-sm italic tracking-widest dark:text-white">{t('theoreticalFramework')}</label>
                        <select
                            value={framework}
                            onChange={(e) => setFramework(e.target.value)}
                            disabled={isLoading}
                            className="p-4 font-bold bg-slate-50 dark:bg-slate-800 dark:text-white neo-border focus:bg-white dark:focus:bg-slate-900 transition-colors appearance-none cursor-pointer"
                        >
                            <option>Parametricism</option>
                            <option>Neo-Brutalism</option>
                            <option>Critical Regionalism</option>
                            <option>Deconstructivism</option>
                            <option>Sustainable Metabolism</option>
                            <option>Biophilic Urbanism</option>
                        </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                        <div className="p-4 neo-border bg-slate-50 dark:bg-slate-800 border-dashed relative">
                            <p className="text-[10px] font-black uppercase mb-3 tracking-widest text-slate-500 dark:text-slate-400">{t('complexityLevel')}</p>
                            <input
                                type="range"
                                value={complexity}
                                onChange={(e) => setComplexity(e.target.value)}
                                disabled={isLoading}
                                className="w-full accent-primary cursor-pointer"
                            />
                        </div>
                        <div className="p-4 neo-border bg-slate-50 dark:bg-slate-800 border-dashed">
                            <p className="text-[10px] font-black uppercase mb-3 tracking-widest text-slate-500 dark:text-slate-400">{t('academicTone')}</p>
                            <div className="flex justify-between font-bold text-xs uppercase">
                                <span className={parseInt(complexity) < 50 ? "text-primary underline decoration-2 underline-offset-4" : "text-slate-400"}>{t('lightTone')}</span>
                                <span className={parseInt(complexity) >= 50 ? "text-primary underline decoration-2 underline-offset-4" : "text-slate-400"}>{t('deepTone')}</span>
                            </div>
                        </div>
                    </div>

                    <div className="mt-auto pt-8">
                        <button
                            onClick={handleGenerate}
                            disabled={isLoading || !title.trim()}
                            className="w-full neo-border-thick bg-primary text-white py-5 md:py-6 text-xl md:text-2xl font-black uppercase tracking-widest neo-shadow hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all flex items-center justify-center gap-4 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? t('generating') : t('generateText')}
                            {!isLoading && <span className="material-symbols-outlined text-3xl animate-pulse">bolt</span>}
                            {isLoading && <span className="material-symbols-outlined text-3xl animate-spin">refresh</span>}
                        </button>
                    </div>
                </div>
            </section>

            {/* Right Block: FINAI AKADEMİK ÇIKTI (Output) */}
            <section className="flex-1 neo-border-thick bg-white dark:bg-background-dark p-6 md:p-8 neo-shadow flex flex-col h-full relative group">
                <div className="border-b-4 border-black dark:border-white/30 pb-4 mb-6 flex justify-between items-end">
                    <div>
                        <h2 className="text-3xl md:text-4xl font-black italic uppercase tracking-tight group-hover:translate-x-1 transition-transform dark:text-white">
                            {t('thesisOutput')}
                        </h2>
                        <p className="text-xs md:text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">
                            {t('outputDesc')}
                        </p>
                    </div>
                    <button
                        onClick={handleCopy}
                        disabled={!completion}
                        className="neo-border bg-white dark:bg-slate-800 dark:text-white px-3 md:px-4 py-2 font-bold neo-shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 transition-all active:translate-y-1 active:shadow-none text-xs uppercase tracking-widest disabled:opacity-50"
                    >
                        <span className="material-symbols-outlined text-sm md:text-base">content_copy</span>
                        <span className="hidden sm:inline-block">{t('copy')}</span>
                    </button>
                </div>

                <div className="flex-1 flex flex-col h-[500px] lg:h-auto">
                    <div className="neo-border bg-slate-50 dark:bg-slate-800 p-6 md:p-8 flex-1 overflow-y-auto">
                        <div className="prose max-w-none">
                            {completion || isLoading ? (
                                <>
                                    <h3 className="font-black text-xl md:text-2xl mb-6 uppercase border-l-8 border-primary pl-4 py-1 italic tracking-tight dark:text-white">
                                        {title}
                                    </h3>
                                    <div className="font-medium text-slate-800 dark:text-slate-200 leading-relaxed mb-6 text-base md:text-lg whitespace-pre-wrap">
                                        {completion}
                                    </div>
                                </>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 opacity-50 relative">
                                    <span className="material-symbols-outlined text-7xl mb-4">history_edu</span>
                                    <p className="font-black uppercase tracking-widest text-center whitespace-pre-wrap">
                                        {t('enterParams')}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="mt-6 flex flex-col sm:flex-row gap-4">
                        <button className="flex-1 neo-border bg-white dark:bg-slate-900 dark:text-white p-3 md:p-4 font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors neo-shadow-sm hover:-translate-y-1 hover:shadow-neo active:translate-y-0 active:shadow-none opacity-50 cursor-not-allowed">
                            <span className="material-symbols-outlined">picture_as_pdf</span>
                            {t('exportPdf')}
                        </button>
                        <button className="flex-1 neo-border bg-black dark:bg-white text-white dark:text-black p-3 md:p-4 font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors neo-shadow-sm hover:-translate-y-1 hover:shadow-neo active:translate-y-0 active:shadow-none opacity-50 cursor-not-allowed">
                            <span className="material-symbols-outlined">save</span>
                            {t('saveProject')}
                        </button>
                    </div>
                </div>
            </section>

        </div>
    );
}
