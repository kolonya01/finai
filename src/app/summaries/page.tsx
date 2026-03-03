"use client";
import { useState, useEffect, useRef } from "react";
import { useProject } from "@/context/ProjectContext";
import { createClient } from "@/utils/supabase/client";
import { useLanguage } from '@/context/LanguageContext';
import jsPDF from "jspdf";

export default function Summaries() {
    const { currentProjectId } = useProject();
    const { t } = useLanguage();

    // Notes from Memory
    const [notes, setNotes] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Note selection
    const [showSelector, setShowSelector] = useState(false);
    const [selectedNoteIds, setSelectedNoteIds] = useState<Set<string>>(new Set());

    // Summary generation
    const [isSummarizing, setIsSummarizing] = useState(false);
    const [currentSummary, setCurrentSummary] = useState<string>("");
    const [summaryReady, setSummaryReady] = useState(false);
    const summaryRef = useRef<HTMLDivElement>(null);

    // Saved summaries
    const [savedSummaries, setSavedSummaries] = useState<any[]>([]);
    const [isSaving, setIsSaving] = useState(false);

    // Drive
    const [driveFolderIdOzet, setDriveFolderIdOzet] = useState<string | null>(null);

    useEffect(() => {
        fetchNotes();
        fetchSavedSummaries();
    }, [currentProjectId]);

    const fetchNotes = async () => {
        setIsLoading(true);
        try {
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) { setNotes([]); return; }

            let query = supabase
                .from('memory')
                .select('*')
                .eq('user_id', user.id)
                .eq('type', 'text')
                .order('created_at', { ascending: false });

            if (currentProjectId) {
                query = query.or(`project_id.eq.${currentProjectId},project_id.is.null`);
            }

            const { data, error } = await query;
            if (error) throw error;
            setNotes(data || []);
        } catch (error) {
            console.error("Error fetching notes:", error);
            setNotes([]);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchSavedSummaries = async () => {
        try {
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            let query = supabase
                .from('memory')
                .select('*')
                .eq('user_id', user.id)
                .eq('type', 'summary')
                .order('created_at', { ascending: false });

            if (currentProjectId) {
                query = query.or(`project_id.eq.${currentProjectId},project_id.is.null`);
            }

            const { data, error } = await query;
            if (error) throw error;
            setSavedSummaries(data || []);
        } catch (error) {
            console.error("Error fetching summaries:", error);
        }
    };

    const toggleNoteSelection = (id: string) => {
        setSelectedNoteIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const selectAll = () => {
        if (selectedNoteIds.size === notes.length) {
            setSelectedNoteIds(new Set());
        } else {
            setSelectedNoteIds(new Set(notes.map(n => n.id)));
        }
    };

    const handleSummarize = async () => {
        if (selectedNoteIds.size === 0) return;
        setIsSummarizing(true);
        setCurrentSummary("");
        setSummaryReady(false);
        setShowSelector(false);

        const selectedNotes = notes.filter(n => selectedNoteIds.has(n.id));
        const allNotesText = selectedNotes.map((n, i) =>
            `Not ${i + 1} [Tarih: ${new Date(n.created_at).toLocaleDateString()}]: ${n.content}`
        ).join('\n\n');

        try {
            const response = await fetch('/api/summarize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt: allNotesText,
                    systemContext: 'Sen bir mimari akademik asistansın. Verilen notları analiz et ve kapsamlı bir özet oluştur. Markdown formatı KULLANMA (yani #, ##, ###, **, * gibi işaretler koyma). Düz metin yaz.\n\nÖzeti şu yapıda oluştur:\n\n1. GENEL BAKIŞ: Notların genel olarak ne hakkında olduğunu 2-3 cümle ile açıkla.\n\n2. DEĞİNİLEN KONULAR: Her bir notun hangi konuya değindiğini madde madde yaz.\n\n3. ANA BULGULAR: Notlardan çıkan en önemli bilgileri ve tespitleri listele.\n\n4. ÇALIŞILMASI GEREKEN KONULAR: Bu notlara dayanarak kullanıcının hangi konulara daha fazla çalışması veya derinleşmesi gerektiğini öner.\n\n5. SONUÇ: Kısa bir değerlendirme yap.\n\nHer bölüm başlığını büyük harfle yaz ve altına içeriği ekle. Türkçe yaz.',
                })
            });

            const data = await response.json();

            if (!response.ok || !data.result) {
                throw new Error(data.error || "Özet oluşturulamadı");
            }

            setCurrentSummary(data.result);
            setSummaryReady(true);
            // Scroll to summary
            setTimeout(() => summaryRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
        } catch (error: any) {
            console.error("Summarization error:", error);
            alert("Özet oluşturulurken hata: " + (error?.message || error));
        } finally {
            setIsSummarizing(false);
        }
    };

    // PDF generation helper (same pattern as Memory page)
    const generateSummaryPDF = (content: string) => {
        const doc = new jsPDF();
        const safeContent = content
            .replace(/ğ/g, 'g').replace(/Ğ/g, 'G')
            .replace(/ş/g, 's').replace(/Ş/g, 'S')
            .replace(/ı/g, 'i').replace(/İ/g, 'I')
            .replace(/ö/g, 'o').replace(/Ö/g, 'O')
            .replace(/ç/g, 'c').replace(/Ç/g, 'C')
            .replace(/ü/g, 'u').replace(/Ü/g, 'U');

        let yCursor = 20;
        doc.setFontSize(22);
        doc.text("FINAI AKADEMIK OZET", 10, yCursor);
        yCursor += 10;
        doc.setFontSize(10);
        doc.text(`Tarih: ${new Date().toLocaleDateString()}`, 10, yCursor);
        yCursor += 15;
        doc.setFontSize(12);
        const splitText = doc.splitTextToSize(safeContent, 180);

        for (let i = 0; i < splitText.length; i++) {
            if (yCursor > 280) { doc.addPage(); yCursor = 20; }
            doc.text(splitText[i], 10, yCursor);
            yCursor += 7;
        }
        return doc;
    };

    const handleDownloadPDF = (content: string) => {
        const doc = generateSummaryPDF(content);
        doc.save(`FINAI_OZET_${new Date().toISOString().split('T')[0]}.pdf`);
    };

    // Drive helpers
    const uploadToGoogleDrive = async (fileBase64: string, fileName: string, mimeType: string, token: string, folderId?: string | null) => {
        const byteCharacters = atob(fileBase64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: mimeType });

        const metadata: any = { name: folderId ? fileName : `[FINAI] ${fileName}` };
        if (folderId) metadata.parents = [folderId];

        const form = new FormData();
        form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
        form.append('file', blob);

        const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: form
        });

        if (!res.ok) {
            if (res.status === 401) throw { isExpiredToken: true, message: "Drive token expired" };
            throw new Error(`Drive upload failed: ${res.statusText}`);
        }
        return await res.json();
    };

    const getOrCreateOzetFolder = async (token: string) => {
        try {
            const searchRes = await fetch("https://www.googleapis.com/drive/v3/files?q=mimeType='application/vnd.google-apps.folder' and name='FINAI_OZETLER' and trashed=false", {
                headers: { Authorization: `Bearer ${token}` }
            });
            const searchData = await searchRes.json();
            if (searchData.files && searchData.files.length > 0) return searchData.files[0].id;

            const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
                method: "POST",
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: 'FINAI_OZETLER', mimeType: 'application/vnd.google-apps.folder' })
            });
            const createData = await createRes.json();
            return createData.id;
        } catch (e) {
            console.error("Error creating OZETLER folder", e);
            return null;
        }
    };

    const handleSaveToDrive = async (content: string) => {
        const driveToken = localStorage.getItem('google_provider_token');
        if (!driveToken) {
            alert("Google Drive bağlantısı bulunamadı. Lütfen çıkış yapıp tekrar giriş yapın.");
            return;
        }

        try {
            let folderId = driveFolderIdOzet;
            if (!folderId) {
                folderId = await getOrCreateOzetFolder(driveToken);
                setDriveFolderIdOzet(folderId);
            }

            const pdfDoc = generateSummaryPDF(content);
            const pdfBase64 = pdfDoc.output('datauristring').split(',')[1];
            const fileName = `FINAI_OZET_${new Date().toISOString().split('T')[0]}_${Math.floor(Math.random() * 1000)}.pdf`;

            await uploadToGoogleDrive(pdfBase64, fileName, 'application/pdf', driveToken, folderId);
            alert("✅ Özet Google Drive'a başarıyla kaydedildi!");
        } catch (e: any) {
            if (e?.isExpiredToken) {
                localStorage.removeItem('google_provider_token');
                alert("Google Drive yetkinizin süresi doldu. Lütfen çıkış yapıp tekrar giriş yapın!");
            } else {
                console.error("Drive upload error:", e);
                alert("Drive'a kaydedilemedi: " + (e?.message || e));
            }
        }
    };

    const handleSaveSummary = async () => {
        if (!currentSummary.trim()) return;
        setIsSaving(true);
        try {
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) { alert("Giriş yapın."); return; }

            await supabase.from('memory').insert({
                user_id: user.id,
                project_id: currentProjectId || null,
                type: 'summary',
                content: currentSummary
            });

            setSummaryReady(false);
            setCurrentSummary("");
            setSelectedNoteIds(new Set());
            fetchSavedSummaries();
            alert("✅ Özet kaydedildi!");
        } catch (error) {
            console.error("Save error:", error);
            alert("Kaydetme hatası.");
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteSummary = async (id: string) => {
        if (!confirm("Bu özeti silmek istediğinize emin misiniz?")) return;
        try {
            const supabase = createClient();
            await supabase.from('memory').delete().eq('id', id);
            fetchSavedSummaries();
        } catch (error) {
            console.error("Delete error:", error);
        }
    };

    return (
        <div className="p-6 md:p-10 space-y-10 w-full animate-in fade-in duration-500">
            {/* Header */}
            <div className="space-y-4">
                <h1 className="text-5xl md:text-7xl font-black uppercase tracking-tighter leading-none dark:text-white">
                    {t('summariesTitle')} <br className="hidden md:block" />
                    <span className="text-primary">{t('summariesSubtitle')}</span>
                </h1>
                <p className="text-lg md:text-xl font-bold bg-black dark:bg-slate-800 text-white p-2 inline-block">
                    {t('summariesDesc')}
                </p>
            </div>

            {/* Select Notes Button */}
            <button
                onClick={() => { if (!isLoading && notes.length > 0) setShowSelector(true); }}
                disabled={isLoading || notes.length === 0 || isSummarizing}
                className="w-full bg-primary py-6 md:py-8 flex items-center justify-center gap-4 neo-border-thick neo-shadow-lg text-white neo-button group disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <span className="material-symbols-outlined text-3xl md:text-4xl font-bold group-hover:rotate-90 transition-transform">
                    {isSummarizing ? "refresh" : "checklist"}
                </span>
                <span className="text-2xl md:text-4xl font-black uppercase tracking-widest">
                    {isSummarizing ? t('summarizing') :
                        notes.length === 0 ? t('noNotesToSummarize') : t('selectNotes')}
                </span>
            </button>

            {/* Note Selection Modal */}
            {showSelector && (
                <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white dark:bg-background-dark neo-border-thick neo-shadow-lg w-full max-w-3xl max-h-[80vh] flex flex-col">
                        {/* Modal Header */}
                        <div className="p-6 border-b-4 border-black dark:border-white/20 flex items-center justify-between">
                            <div>
                                <h2 className="text-2xl font-black uppercase dark:text-white">{t('selectNotes')}</h2>
                                <p className="text-sm font-bold text-slate-500 mt-1">{t('selectNotesDesc')}</p>
                            </div>
                            <button onClick={() => setShowSelector(false)} className="text-slate-400 hover:text-black dark:hover:text-white transition-colors">
                                <span className="material-symbols-outlined text-3xl">close</span>
                            </button>
                        </div>

                        {/* Select All Bar */}
                        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-800 border-b-2 border-black/10 dark:border-white/10 flex items-center justify-between">
                            <button onClick={selectAll} className="text-sm font-black uppercase text-primary hover:underline">
                                {selectedNoteIds.size === notes.length ? "Seçimi Temizle" : "Tümünü Seç"}
                            </button>
                            <span className="text-sm font-black text-slate-500">
                                {selectedNoteIds.size} {t('selectedCount')}
                            </span>
                        </div>

                        {/* Note List */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-2">
                            {notes.map(note => {
                                const isSelected = selectedNoteIds.has(note.id);
                                return (
                                    <div
                                        key={note.id}
                                        onClick={() => toggleNoteSelection(note.id)}
                                        className={`p-4 neo-border cursor-pointer transition-all flex items-start gap-3 ${isSelected
                                            ? "bg-primary/10 border-primary dark:bg-primary/20"
                                            : "bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700"
                                            }`}
                                    >
                                        <div className={`w-6 h-6 neo-border flex items-center justify-center flex-shrink-0 mt-0.5 ${isSelected ? "bg-primary" : "bg-white dark:bg-slate-700"}`}>
                                            {isSelected && <span className="material-symbols-outlined text-white text-sm">check</span>}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200 line-clamp-3">{note.content}</p>
                                            <span className="text-[10px] font-black text-slate-400 uppercase mt-1 block">
                                                {new Date(note.created_at).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 border-t-4 border-black dark:border-white/20 flex gap-3">
                            <button
                                onClick={() => setShowSelector(false)}
                                className="flex-1 py-3 neo-border font-black uppercase text-sm hover:bg-slate-100 dark:hover:bg-slate-700 dark:text-white transition-colors"
                            >
                                {t('cancel')}
                            </button>
                            <button
                                onClick={handleSummarize}
                                disabled={selectedNoteIds.size === 0}
                                className="flex-1 py-3 bg-primary text-white neo-border font-black uppercase text-sm hover:bg-black transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                <span className="material-symbols-outlined text-lg">auto_awesome</span>
                                {t('createSummary')} ({selectedNoteIds.size})
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Currently Generating / Generated Summary */}
            {(isSummarizing || currentSummary) && (
                <div ref={summaryRef} className="bg-white dark:bg-background-dark neo-border-thick border-primary dark:border-primary neo-shadow p-6 md:p-10 animate-in slide-in-from-top-4">
                    <div className="flex items-center gap-3 mb-6 border-b-4 border-primary pb-4">
                        <span className={`material-symbols-outlined text-4xl text-primary ${isSummarizing ? "animate-spin" : ""}`}>
                            {isSummarizing ? "progress_activity" : "auto_awesome"}
                        </span>
                        <h2 className="text-2xl md:text-3xl font-black italic uppercase tracking-widest text-primary">
                            {isSummarizing ? t('summarizing') : t('synthesisComplete')}
                        </h2>
                    </div>
                    <div className="prose max-w-none">
                        <div className="text-base md:text-lg font-medium leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                            {currentSummary}
                            {isSummarizing && <span className="inline-block w-2 h-5 bg-primary animate-pulse ml-1" />}
                        </div>
                    </div>
                    {/* Action Buttons after generation */}
                    {summaryReady && (
                        <div className="flex flex-wrap gap-3 mt-8 pt-6 border-t-4 border-black/10 dark:border-white/10">
                            <button
                                onClick={handleSaveSummary}
                                disabled={isSaving}
                                className="bg-primary text-white neo-border px-6 py-3 font-black uppercase text-sm flex items-center gap-2 hover:bg-black transition-colors disabled:opacity-50"
                            >
                                <span className="material-symbols-outlined text-lg">save</span>
                                {isSaving ? "..." : t('saveSummary')}
                            </button>
                            <button
                                onClick={() => handleDownloadPDF(currentSummary)}
                                className="bg-white dark:bg-slate-800 dark:text-white neo-border px-6 py-3 font-black uppercase text-sm flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                            >
                                <span className="material-symbols-outlined text-lg">picture_as_pdf</span>
                                {t('downloadPdf')}
                            </button>
                            <button
                                onClick={() => handleSaveToDrive(currentSummary)}
                                className="bg-white dark:bg-slate-800 dark:text-white neo-border px-6 py-3 font-black uppercase text-sm flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                            >
                                <span className="material-symbols-outlined text-lg">cloud_upload</span>
                                {t('saveToDrive')}
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Saved Summaries Section */}
            <div className="space-y-6">
                <div className="flex items-center gap-3 border-b-4 border-black dark:border-white/30 pb-4">
                    <span className="material-symbols-outlined text-3xl dark:text-white">library_books</span>
                    <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight dark:text-white">{t('yourSummaries')}</h2>
                    <span className="bg-primary text-white px-3 py-1 text-sm font-black neo-border ml-auto">{savedSummaries.length}</span>
                </div>

                {savedSummaries.length === 0 ? (
                    <div className="py-20 flex flex-col items-center justify-center gap-4">
                        <span className="material-symbols-outlined text-6xl text-slate-300">summarize</span>
                        <p className="font-black text-slate-400 uppercase tracking-widest text-center whitespace-pre-wrap">{t('noSummaries')}</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6">
                        {savedSummaries.map((summary) => (
                            <div key={summary.id} className="bg-white dark:bg-background-dark neo-border-thick neo-shadow p-6 group relative">
                                {/* Delete button */}
                                <button
                                    onClick={() => handleDeleteSummary(summary.id)}
                                    className="absolute top-3 right-3 p-1 bg-white dark:bg-slate-800 border-2 border-black dark:border-slate-500 text-red-500 hover:bg-red-500 hover:text-white transition-colors opacity-0 group-hover:opacity-100"
                                    title={t('deleteSummary')}
                                >
                                    <span className="material-symbols-outlined text-[16px]">delete</span>
                                </button>

                                {/* Summary date badge */}
                                <div className="flex items-center gap-2 mb-4">
                                    <span className="bg-primary text-white px-2 py-1 text-[10px] font-black neo-border uppercase">FINAI_OZET</span>
                                    <span className="text-[10px] font-black text-slate-400 uppercase">
                                        {new Date(summary.created_at).toLocaleDateString()} • {new Date(summary.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>

                                {/* Summary content */}
                                <div className="text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap line-clamp-6">
                                    {summary.content}
                                </div>

                                {/* Actions */}
                                <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t-2 border-black/10 dark:border-white/10">
                                    <button
                                        onClick={() => handleDownloadPDF(summary.content)}
                                        className="text-sm font-black uppercase flex items-center gap-1 text-primary hover:underline"
                                    >
                                        <span className="material-symbols-outlined text-sm">picture_as_pdf</span>
                                        {t('downloadPdf')}
                                    </button>
                                    <button
                                        onClick={() => handleSaveToDrive(summary.content)}
                                        className="text-sm font-black uppercase flex items-center gap-1 text-primary hover:underline ml-4"
                                    >
                                        <span className="material-symbols-outlined text-sm">cloud_upload</span>
                                        {t('saveToDrive')}
                                    </button>
                                    <button
                                        onClick={() => {
                                            setCurrentSummary(summary.content);
                                            setSummaryReady(false);
                                            window.scrollTo({ top: 0, behavior: 'smooth' });
                                        }}
                                        className="text-sm font-black uppercase flex items-center gap-1 text-slate-500 hover:text-primary hover:underline ml-4"
                                    >
                                        <span className="material-symbols-outlined text-sm">visibility</span>
                                        GÖRÜNTÜLE
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
