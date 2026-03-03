"use client";

import { useLanguage } from '@/context/LanguageContext';

export default function Contact() {
    const { t } = useLanguage();
    return (
        <div className="flex flex-col gap-8 p-6 md:p-10 w-full animate-in fade-in duration-500 min-h-[calc(100vh-80px)] bg-[#f5f6f8] dark:bg-background-dark items-center justify-center">

            <div className="w-full max-w-4xl space-y-8 md:space-y-12 mb-10 text-center">
                <h1 className="text-6xl md:text-8xl lg:text-[120px] font-black italic tracking-tighter uppercase leading-[0.8] text-primary">
                    {t('contactTitle')} <span className="text-black dark:text-white">{t('contactUs')}</span>
                </h1>
                <p className="text-lg md:text-xl font-bold max-w-2xl mx-auto uppercase dark:text-slate-300">
                    {t('contactSubtitle')}
                </p>
            </div>

            {/* Form Container */}
            <div className="w-full max-w-3xl">
                <form className="flex flex-col gap-8">

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="flex flex-col gap-2">
                            <label className="font-black uppercase text-sm tracking-widest dark:text-white">{t('nameInput')}</label>
                            <input
                                type="text"
                                className="neo-border-thick p-4 focus:ring-0 focus:outline-none bg-white dark:bg-slate-800 dark:text-white text-lg font-bold placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                placeholder={t('namePlaceholder')}
                            />
                        </div>
                        <div className="flex flex-col gap-2">
                            <label className="font-black uppercase text-sm tracking-widest dark:text-white">{t('emailInput')}</label>
                            <input
                                type="email"
                                className="neo-border-thick p-4 focus:ring-0 focus:outline-none bg-white dark:bg-slate-800 dark:text-white text-lg font-bold placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                placeholder="example@mail.com"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="font-black uppercase text-sm tracking-widest dark:text-white">{t('messageInput')}</label>
                        <textarea
                            className="neo-border-thick p-6 focus:ring-0 focus:outline-none bg-white dark:bg-slate-800 dark:text-white min-h-[250px] resize-none text-lg font-bold placeholder:text-slate-400 dark:placeholder:text-slate-500"
                            placeholder={t('messagePlaceholder')}
                        ></textarea>
                    </div>

                    <div className="flex justify-center mt-4">
                        <button type="button" className="bg-primary text-white neo-border-thick neo-shadow px-16 py-6 text-2xl font-black uppercase tracking-widest flex items-center gap-3 hover:-translate-y-1 hover:-translate-x-1 hover:shadow-neo-lg transition-all active:translate-x-0 active:translate-y-0 active:shadow-none">
                            {t('sendBtn')}
                            <span className="material-symbols-outlined text-3xl shrink-0">send</span>
                        </button>
                    </div>
                </form>

                {/* Footer Info */}
                <div className="mt-20 pt-10 border-t-4 border-black dark:border-white/30 grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div>
                        <h4 className="font-black uppercase text-sm text-slate-500 dark:text-slate-400 mb-2">{t('location')}</h4>
                        <p className="font-black italic dark:text-white">{t('locationVal')}</p>
                    </div>
                    <div className="md:text-center">
                        <h4 className="font-black uppercase text-sm text-slate-500 dark:text-slate-400 mb-2">{t('emailInput')}</h4>
                        <a href="mailto:support@yools.ai" className="font-black italic dark:text-white border-b-2 border-black dark:border-white pb-0.5 hover:text-primary dark:hover:text-primary dark:hover:border-primary transition-colors">
                            support@yools.ai
                        </a>
                    </div>
                    <div className="md:text-right">
                        <h4 className="font-black uppercase text-sm text-slate-500 dark:text-slate-400 mb-2">SOSYAL MEDYA</h4>
                        <div className="flex gap-4 md:justify-end font-black dark:text-white">
                            <a href="#" className="hover:text-primary transition-colors">X</a>
                            <a href="#" className="hover:text-primary transition-colors">IG</a>
                            <a href="#" className="hover:text-primary transition-colors">LI</a>
                        </div>
                    </div>
                </div>
            </div>

        </div>
    );
}
