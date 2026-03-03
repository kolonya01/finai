'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'classnames';
import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { logout } from '@/app/actions';
import { useLanguage } from '@/context/LanguageContext';

export default function Sidebar() {
    const pathname = usePathname();
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const { t } = useLanguage();

    useEffect(() => {
        const supabase = createClient();

        const fetchUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                setUserEmail(user.email ?? null);
            }
        };
        fetchUser();

        // Listen for OAuth login to capture the provider_token for Google APIs
        const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
            if (session?.provider_token) {
                // Store Google Drive access token
                localStorage.setItem('google_provider_token', session.provider_token);
            }
            if (event === 'SIGNED_OUT') {
                localStorage.removeItem('google_provider_token');
            }
        });

        return () => {
            authListener.subscription.unsubscribe();
        };
    }, []);

    const navLinks = [
        { key: 'dashboard', href: '/', icon: 'dashboard' },
        { key: 'memory', href: '/memory', icon: 'psychology' },
        { key: 'summaries', href: '/summaries', icon: 'description' },
        { key: 'critique', href: '/critique', icon: 'chat_bubble' },
        { key: 'thesis', href: '/thesis', icon: 'psychology_alt' },
    ];

    return (
        <aside className="w-64 md:w-72 neo-border border-t-0 border-l-0 border-b-0 bg-white dark:bg-background-dark p-6 flex flex-col gap-6 lg:gap-8 h-full z-20 shrink-0 overflow-y-auto transition-colors">
            <div className="flex items-center gap-3 p-2">
                <h2 className="text-3xl font-black tracking-tighter dark:text-white">FINAI</h2>
            </div>

            <nav className="flex flex-col gap-4 grow">
                {navLinks.map((link) => {
                    const isActive = pathname === link.href;
                    return (
                        <Link
                            key={link.key}
                            href={link.href}
                            className={clsx(
                                "flex items-center gap-4 p-4 neo-border transition-colors group neo-button",
                                {
                                    "bg-primary text-white neo-shadow-sm": isActive,
                                    "bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100": !isActive,
                                }
                            )}
                        >
                            <span className={clsx("material-symbols-outlined", { "fill-1": isActive })}>
                                {link.icon}
                            </span>
                            <span className="font-bold uppercase tracking-tight">{t(link.key)}</span>
                        </Link>
                    );
                })}
            </nav>

            <div className="mt-auto flex flex-col gap-4">
                <Link
                    href="/about"
                    className={clsx(
                        "flex items-center gap-4 p-4 neo-border transition-colors group neo-button",
                        {
                            "bg-primary text-white neo-shadow-sm": pathname === '/about',
                            "bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100": pathname !== '/about',
                        }
                    )}
                >
                    <span className="material-symbols-outlined">info</span>
                    <span className="font-bold uppercase tracking-tight">{t('about')}</span>
                </Link>
                <Link
                    href="/contact"
                    className={clsx(
                        "flex items-center gap-4 p-4 neo-border transition-colors group neo-button",
                        {
                            "bg-primary text-white neo-shadow-sm": pathname === '/contact',
                            "bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100": pathname !== '/contact',
                        }
                    )}
                >
                    <span className="material-symbols-outlined">mail</span>
                    <span className="font-bold uppercase tracking-tight">{t('contact')}</span>
                </Link>
                <div className="relative">
                    <button
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                        className="w-full p-4 neo-border bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center justify-between gap-3 group"
                    >
                        <div className="flex items-center gap-3 overflow-hidden">
                            <div className="w-10 h-10 neo-border bg-primary flex items-center justify-center text-white shrink-0">
                                <span className="material-symbols-outlined">person</span>
                            </div>
                            <div className="overflow-hidden text-left flex-1 dark:text-white">
                                <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 truncate">{t('architect')}</p>
                                <p className="text-sm font-bold truncate" title={userEmail || "Loading..."}>
                                    {userEmail || "Loading..."}
                                </p>
                            </div>
                        </div>
                        <span className={`material-symbols-outlined text-slate-400 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`}>
                            expand_more
                        </span>
                    </button>

                    {isProfileOpen && (
                        <div className="absolute bottom-full left-0 w-full mb-2 bg-white dark:bg-slate-800 neo-border neo-shadow-sm flex flex-col z-50">
                            <button className="flex items-center gap-3 p-3 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-left font-bold text-sm border-b border-black dark:border-slate-600 dark:text-white">
                                <span className="material-symbols-outlined text-[20px]">settings</span>
                                {t('settings')}
                            </button>
                            <form action={logout} className="w-full">
                                <button type="submit" className="w-full flex items-center gap-3 p-3 hover:bg-red-50 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 transition-colors text-left font-bold text-sm">
                                    <span className="material-symbols-outlined text-[20px]">logout</span>
                                    {t('logout')}
                                </button>
                            </form>
                        </div>
                    )}
                </div>
            </div>
        </aside>
    );
}
