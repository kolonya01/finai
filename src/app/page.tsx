"use client";
import Link from "next/link";
import Image from "next/image";
import { useLanguage } from '@/context/LanguageContext';

export default function Home() {
  const { t } = useLanguage();

  return (
    <div className="p-6 md:p-10 space-y-10 w-full animate-in fade-in duration-500">
      <div className="space-y-4">
        <h1 className="text-5xl md:text-7xl font-black uppercase tracking-tighter leading-none italic dark:text-white">
          FINAI <br className="hidden md:block" />
          <span className="text-primary">{t('dashboard')}</span>
        </h1>
        <p className="text-lg md:text-xl font-bold bg-black dark:bg-slate-800 text-white p-2 inline-block">
          {t('dashSubtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
        <Link href="/memory" className="bg-white dark:bg-background-dark neo-border-thick neo-shadow p-6 flex flex-col gap-4 group neo-button hover:neo-shadow-lg">
          <div className="h-40 bg-slate-100 dark:bg-slate-800 flex items-center justify-center neo-border">
            <span className="material-symbols-outlined text-6xl text-primary group-hover:scale-110 transition-transform">psychology</span>
          </div>
          <div>
            <h3 className="text-2xl font-black uppercase italic mb-2 dark:text-white">{t('memory')}</h3>
            <p className="font-medium text-slate-600 dark:text-slate-300">{t('memoryCardDesc')}</p>
          </div>
        </Link>

        <Link href="/summaries" className="bg-primary text-white neo-border-thick neo-shadow p-6 flex flex-col gap-4 group neo-button hover:neo-shadow-lg">
          <div className="h-40 bg-blue-600 flex items-center justify-center neo-border border-white">
            <span className="material-symbols-outlined text-6xl text-white group-hover:scale-110 transition-transform">description</span>
          </div>
          <div>
            <h3 className="text-2xl font-black uppercase italic mb-2">{t('summaries')}</h3>
            <p className="font-medium text-white/90">{t('summariesCardDesc')}</p>
          </div>
        </Link>

        <Link href="/critique" className="bg-white dark:bg-background-dark neo-border-thick neo-shadow p-6 flex flex-col gap-4 group neo-button hover:neo-shadow-lg">
          <div className="h-40 bg-slate-100 dark:bg-slate-800 flex items-center justify-center neo-border">
            <span className="material-symbols-outlined text-6xl text-primary group-hover:scale-110 transition-transform">forum</span>
          </div>
          <div>
            <h3 className="text-2xl font-black uppercase italic mb-2 dark:text-white">{t('critique')}</h3>
            <p className="font-medium text-slate-600 dark:text-slate-300">{t('critiqueCardDesc')}</p>
          </div>
        </Link>

        <Link href="/thesis" className="bg-white dark:bg-background-dark neo-border-thick neo-shadow p-6 flex flex-col gap-4 group neo-button hover:neo-shadow-lg lg:col-span-3 lg:grid lg:grid-cols-3 lg:items-center">
          <div className="h-40 lg:h-full lg:col-span-1 bg-yellow-300 flex items-center justify-center neo-border flex-col p-4 text-center">
            <span className="material-symbols-outlined text-6xl text-black mb-2 animate-pulse">rocket_launch</span>
            <span className="font-black uppercase text-xs tracking-widest bg-white dark:bg-black dark:text-white neo-border px-2 py-1">{t('proModule')}</span>
          </div>
          <div className="lg:col-span-2 lg:pl-6">
            <h3 className="text-3xl font-black uppercase italic mb-2 dark:text-white">{t('thesis')}</h3>
            <p className="font-medium text-slate-600 dark:text-slate-300 text-lg mb-4">{t('thesisCardDesc')}</p>
            <span className="inline-flex items-center gap-2 bg-black dark:bg-slate-800 text-white font-black uppercase text-sm px-4 py-2 neo-border">
              {t('launchModule')} <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
}
