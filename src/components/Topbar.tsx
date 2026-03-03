'use client';

import { usePathname } from 'next/navigation';
import { useProject } from '@/context/ProjectContext';
import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { useLanguage } from '@/context/LanguageContext';

export default function Topbar() {
    const pathname = usePathname();
    const { projects, currentProject, currentProjectId, switchProject, addProject, deleteProject } = useProject();
    const [isCreating, setIsCreating] = useState(false);
    const [newProjectName, setNewProjectName] = useState("");
    const { theme, setTheme } = useTheme();
    const { language, toggleLanguage, t } = useLanguage();
    const [mounted, setMounted] = useState(false);

    useEffect(() => setMounted(true), []);

    // Format pathname for display
    let pageTitle = "Dashboard";
    if (pathname !== "/") {
        pageTitle = pathname.substring(1).charAt(0).toUpperCase() + pathname.substring(2);
    }

    const handleCreateProject = () => {
        if (newProjectName.trim()) {
            addProject(newProjectName.trim());
            setNewProjectName("");
            setIsCreating(false);
        }
    };

    return (
        <header className="h-20 neo-border border-t-0 border-l-0 border-r-0 px-6 md:px-10 flex items-center justify-between sticky top-0 bg-white dark:bg-background-dark z-20 w-full shrink-0">
            <div className="flex items-center h-full max-w-full overflow-x-auto hide-scrollbar gap-2">
                {/* FINAI text removed from here */}

                {/* Project Tabs */}
                <div className="flex h-full items-end gap-1">
                    {projects.map((project) => (
                        <div
                            key={project.id}
                            onClick={() => switchProject(project.id)}
                            className={`h-14 px-4 flex items-center justify-between gap-3 cursor-pointer neo-border border-b-0 transition-colors group ${currentProjectId === project.id ? 'bg-primary text-white border-primary' : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                        >
                            <span className="font-bold text-sm whitespace-nowrap">{project.name}</span>
                            <button
                                onClick={(e) => { e.stopPropagation(); deleteProject(project.id); }}
                                className={`p-1 rounded-sm ${currentProjectId === project.id ? 'hover:bg-black/20 text-white' : 'hover:bg-red-100 dark:hover:bg-red-900 text-red-500'}`}
                            >
                                <span className="material-symbols-outlined text-[14px]">close</span>
                            </button>
                        </div>
                    ))}

                    {/* Add Project */}
                    {isCreating ? (
                        <div className="h-14 px-4 flex items-center gap-2 neo-border border-b-0 bg-white dark:bg-slate-800">
                            <input
                                type="text"
                                autoFocus
                                value={newProjectName}
                                onChange={(e) => setNewProjectName(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleCreateProject()}
                                placeholder={t('projectName')}
                                className="text-sm font-bold w-32 focus:outline-none dark:bg-slate-800 dark:text-white"
                            />
                            <button onClick={handleCreateProject} className="text-primary hover:scale-110 transition-transform">
                                <span className="material-symbols-outlined text-sm">check</span>
                            </button>
                            <button onClick={() => setIsCreating(false)} className="text-slate-400 hover:scale-110 transition-transform">
                                <span className="material-symbols-outlined text-sm">close</span>
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={() => setIsCreating(true)}
                            className="h-14 px-4 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors neo-border border-b-0 bg-white dark:bg-slate-800 border-dashed text-slate-500 hover:text-black dark:text-slate-400 dark:hover:text-white font-bold text-xs uppercase"
                        >
                            <span className="material-symbols-outlined text-sm">add</span> {t('newProject')}
                        </button>
                    )}
                </div>
            </div>

            <div className="flex gap-2 sm:gap-4 shrink-0 bg-white dark:bg-background-dark pl-4">
                <button
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    title={t('toggleTheme')}
                    className="w-10 h-10 flex items-center justify-center neo-border bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                    <span className="material-symbols-outlined text-[20px]">
                        {mounted && theme === 'dark' ? 'light_mode' : 'dark_mode'}
                    </span>
                </button>
                <button
                    onClick={toggleLanguage}
                    title={t('switchLanguage')}
                    className="w-10 h-10 flex items-center justify-center neo-border bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors font-bold text-sm"
                >
                    {language}
                </button>
            </div>
        </header>
    );
}
