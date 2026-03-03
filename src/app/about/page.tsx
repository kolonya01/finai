"use client";

import Link from "next/link";
import { useLanguage } from '@/context/LanguageContext';

export default function About() {
    const { t } = useLanguage();
    return (
        <div className="flex flex-col lg:flex-row gap-8 p-6 md:p-10 w-full animate-in fade-in duration-500 min-h-[calc(100vh-80px)] bg-[#f5f6f8] dark:bg-slate-900">

            {/* Container simulating the document page */}
            <div className="flex-1 max-w-4xl mx-auto bg-white dark:bg-background-dark neo-border-thick neo-shadow-lg p-8 md:p-16 relative">
                {/* Decorative Square top left */}
                <div className="absolute top-0 left-0 w-8 h-8 bg-red-500 border-b-4 border-r-4 border-black"></div>

                <div className="space-y-6 md:space-y-10">
                    <h1 className="text-6xl md:text-8xl font-black italic tracking-tighter uppercase leading-[0.85] mb-8 dark:text-white">
                        {t('aboutTitle1')} <br />
                        {t('aboutTitle2')}
                    </h1>

                    <div className="h-2 w-32 bg-primary mb-8"></div>

                    <h2 className="text-2xl md:text-3xl font-bold leading-snug text-slate-800 dark:text-slate-200">
                        {t('aboutDesc1')}
                    </h2>

                    <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                        {t('aboutDesc2')}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 my-10">
                        <div className="neo-border p-8 bg-white dark:bg-slate-800 flex flex-col gap-4">
                            <h3 className="text-2xl font-black dark:text-white">{t('vision')}</h3>
                            <p className="text-slate-600 dark:text-slate-400 font-medium">
                                {t('visionDesc')}
                            </p>
                        </div>

                        <div className="neo-border p-8 bg-white dark:bg-slate-800 flex flex-col gap-4">
                            <h3 className="text-2xl font-black dark:text-white">{t('tech')}</h3>
                            <p className="text-slate-600 dark:text-slate-400 font-medium">
                                {t('techDesc')}
                            </p>
                        </div>
                    </div>

                    <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed font-medium mb-12">
                        {t('aboutEnding')}
                    </p>

                    <div className="border-t-4 border-black dark:border-white/30 pt-12 flex flex-col sm:flex-row items-center gap-6 justify-between">
                        <Link href="/contact" className="neo-border-thick bg-red-500 text-white px-8 py-5 font-black text-xl flex items-center gap-3 neo-shadow-sm hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all w-full sm:w-auto justify-center">
                            {t('contactUsBtn')}
                            <span className="material-symbols-outlined shrink-0">mail</span>
                        </Link>

                        <div className="flex gap-4">
                            <a href="#" className="w-12 h-12 neo-border flex items-center justify-center neo-shadow-sm hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all font-black text-xl bg-white dark:bg-slate-800 dark:text-white">
                                <span className="sr-only">Instagram</span>
                                IG
                            </a>
                            <a href="#" className="w-12 h-12 neo-border flex items-center justify-center neo-shadow-sm hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all font-black text-xl bg-white dark:bg-slate-800 dark:text-white">
                                <span className="sr-only">Twitter X</span>
                                X
                            </a>
                        </div>
                    </div>

                </div>
            </div>

        </div>
    );
}
