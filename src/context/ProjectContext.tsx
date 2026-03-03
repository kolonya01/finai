"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

export interface Project {
    id: string;
    name: string;
    createdAt: string;
}

interface ProjectContextType {
    projects: Project[];
    currentProjectId: string | null;
    currentProject: Project | null;
    addProject: (name: string) => void;
    switchProject: (id: string) => void;
    deleteProject: (id: string) => void;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export function ProjectProvider({ children }: { children: ReactNode }) {
    const [projects, setProjects] = useState<Project[]>([]);
    const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
    const [isLoaded, setIsLoaded] = useState(false);

    // Initial load from localStorage
    useEffect(() => {
        const storedProjects = localStorage.getItem("finai_projects");
        const storedCurrentId = localStorage.getItem("finai_current_project_id");

        if (storedProjects) {
            try {
                const parsed = JSON.parse(storedProjects);
                setProjects(parsed);
                if (storedCurrentId && parsed.find((p: Project) => p.id === storedCurrentId)) {
                    setCurrentProjectId(storedCurrentId);
                } else if (parsed.length > 0) {
                    setCurrentProjectId(parsed[0].id);
                }
            } catch (e) {
                console.error("Failed to parse projects", e);
                initializeDefaultProject();
            }
        } else {
            initializeDefaultProject();
        }
        setIsLoaded(true);
    }, []);

    const initializeDefaultProject = () => {
        const defaultProject: Project = {
            id: Date.now().toString(),
            name: "Default Project 1",
            createdAt: new Date().toISOString()
        };
        setProjects([defaultProject]);
        setCurrentProjectId(defaultProject.id);
        localStorage.setItem("finai_projects", JSON.stringify([defaultProject]));
        localStorage.setItem("finai_current_project_id", defaultProject.id);
    };

    const addProject = (name: string) => {
        const newProject: Project = {
            id: Date.now().toString(),
            name,
            createdAt: new Date().toISOString()
        };
        const updated = [...projects, newProject];
        setProjects(updated);
        setCurrentProjectId(newProject.id);

        localStorage.setItem("finai_projects", JSON.stringify(updated));
        localStorage.setItem("finai_current_project_id", newProject.id);
    };

    const switchProject = (id: string) => {
        setCurrentProjectId(id);
        localStorage.setItem("finai_current_project_id", id);
    };

    const deleteProject = (id: string) => {
        const updated = projects.filter(p => p.id !== id);
        if (updated.length === 0) {
            // Re-initialize if all deleted
            initializeDefaultProject();
        } else {
            setProjects(updated);
            localStorage.setItem("finai_projects", JSON.stringify(updated));
            if (currentProjectId === id) {
                const nextId = updated[0].id;
                setCurrentProjectId(nextId);
                localStorage.setItem("finai_current_project_id", nextId);
            }
        }
    };

    const currentProject = projects.find(p => p.id === currentProjectId) || null;

    // Optional: Avoid rendering children until auth/storage is loaded to prevent hydration mismatches
    if (!isLoaded) return null;

    return (
        <ProjectContext.Provider value={{ projects, currentProjectId, currentProject, addProject, switchProject, deleteProject }}>
            {children}
        </ProjectContext.Provider>
    );
}

export function useProject() {
    const context = useContext(ProjectContext);
    if (context === undefined) {
        throw new Error("useProject must be used within a ProjectProvider");
    }
    return context;
}
