"use client";

import { ReactNode } from "react";
import { ProjectProvider } from "@/context/ProjectContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { ThemeProvider } from "@/components/ThemeProvider";

export function Providers({ children }: { children: ReactNode }) {
    return (
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
            <LanguageProvider>
                <ProjectProvider>
                    {children}
                </ProjectProvider>
            </LanguageProvider>
        </ThemeProvider>
    );
}
