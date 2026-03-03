"use client";
import { useState, useRef, useEffect } from "react";
import { useProject } from "@/context/ProjectContext";
import { createClient } from "@/utils/supabase/client";
import { useLanguage } from '@/context/LanguageContext';
import JSZip from "jszip";
import jsPDF from "jspdf";
import { saveAs } from "file-saver";

export default function Memory() {
    const { currentProjectId } = useProject();
    const { t } = useLanguage();
    const [stagedNoteContent, setStagedNoteContent] = useState("");
    const [stagedFiles, setStagedFiles] = useState<{ fileName: string, mimeType: string, base64: string }[]>([]);
    const [stagedNotes, setStagedNotes] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [history, setHistory] = useState<any[]>([]);
    const [isLoadingHistory, setIsLoadingHistory] = useState(true);
    const [driveFolderId, setDriveFolderId] = useState<string | null>(null);
    const [driveThumbs, setDriveThumbs] = useState<Record<string, string>>({});

    const [viewingNote, setViewingNote] = useState<{ date: string, content: string, type?: 'text' | 'media' | 'link' | 'audio' } | null>(null);

    // Audio states
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
    const [stagedAudio, setStagedAudio] = useState<{ fileName: string, blob: Blob, base64: string, transcript: string, audioUrl: string }[]>([]);
    const [transcribing, setTranscribing] = useState<number | null>(null);
    const audioInputRef = useRef<HTMLInputElement>(null);


    const getOrCreateDriveFolder = async (token: string) => {
        try {
            const searchRes = await fetch("https://www.googleapis.com/drive/v3/files?q=mimeType='application/vnd.google-apps.folder' and name='FINAI_MEDIA' and trashed=false", {
                headers: { Authorization: `Bearer ${token}` }
            });
            const searchData = await searchRes.json();
            if (searchData.files && searchData.files.length > 0) {
                return searchData.files[0].id;
            }

            const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: 'FINAI_MEDIA',
                    mimeType: 'application/vnd.google-apps.folder'
                })
            });
            const createData = await createRes.json();
            return createData.id;
        } catch (e) {
            console.error("Error creating folder", e);
            return null;
        }
    };

    const fetchHistory = async () => {
        setIsLoadingHistory(true);
        try {
            const supabase = createClient();

            // Get current user
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                setHistory([]);
                return;
            }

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

            setHistory(data || []);

            const driveToken = localStorage.getItem('google_provider_token');
            if (driveToken && user) {
                const folderId = await getOrCreateDriveFolder(driveToken);
                setDriveFolderId(folderId);

                // Fetch Drive thumbnails for link items
                const driveItems = (data || []).filter((item: any) => item.type === 'media' && item.content?.startsWith('http'));
                const thumbMap: Record<string, string> = {};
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
                setDriveThumbs(thumbMap);
            }
        } catch (error: any) {
            console.error("Error fetching history:", error?.message || error);
            // Fallback for UI 
            setHistory([]);
        } finally {
            setIsLoadingHistory(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, [currentProjectId]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length > 0) {
            files.forEach(file => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    const base64String = reader.result?.toString().split(",")[1];
                    if (base64String) {
                        setStagedFiles(prev => [...prev, { fileName: file.name, mimeType: file.type, base64: base64String }]);
                    }
                };
                reader.readAsDataURL(file);
            });
            // Reset input so the same file could be selected again if needed
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const handleStageNote = () => {
        if (stagedNoteContent.trim() !== '') {
            setStagedNotes(prev => [...prev, stagedNoteContent.trim()]);
            setStagedNoteContent("");
        }
    };

    const uploadToGoogleDrive = async (fileBase64: string, fileName: string, mimeType: string, token: string, folderId?: string | null) => {
        const byteCharacters = atob(fileBase64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: mimeType });

        const metadata: any = { name: folderId ? fileName : `[FINAI] ${fileName}` };
        if (folderId) {
            metadata.parents = [folderId];
        }
        const form = new FormData();
        form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
        form.append('file', blob);

        const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: form
        });

        if (!res.ok) {
            const errorText = await res.text();
            console.warn('Google Drive Upload Error Response:', errorText);
            if (res.status === 401) {
                throw { isExpiredToken: true, message: "Drive token expired" };
            }
            throw new Error(`Failed to upload to Google Drive: ${res.statusText}`);
        }
        return await res.json();
    };

    // Helper for consistent PDF formatting, Turkish character safety, and pagination
    const generateNotePDF = (date: string, content: string) => {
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
        doc.text("FINAI ARSIVI - ARCHITECTURAL NOTE", 10, yCursor);
        yCursor += 10;

        doc.setFontSize(10);
        doc.text(`Tarih: ${date}`, 10, yCursor);
        yCursor += 15;

        doc.setFontSize(12);
        const splitText = doc.splitTextToSize(safeContent, 180);

        for (let i = 0; i < splitText.length; i++) {
            if (yCursor > 280) {
                doc.addPage();
                yCursor = 20;
            }
            doc.text(splitText[i], 10, yCursor);
            yCursor += 7; // line height
        }

        return doc;
    };

    const handleBatchSubmit = async () => {
        let currentNotes = [...stagedNotes];
        if (stagedNoteContent.trim()) {
            currentNotes.push(stagedNoteContent.trim());
        }

        if (currentNotes.length === 0 && stagedFiles.length === 0 && stagedAudio.length === 0) return;

        setIsSubmitting(true);
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            alert("Lütfen önce giriş yapın.");
            setIsSubmitting(false);
            return;
        }

        let driveToken: string | null = localStorage.getItem('google_provider_token');
        let tokenExpiredAlerted = false;

        const handleDriveTokenError = (e: any) => {
            console.warn("Drive Token Err:", e?.message || e);
            if (e?.isExpiredToken) {
                driveToken = null; // stop further tries
                localStorage.removeItem('google_provider_token');
                if (!tokenExpiredAlerted) {
                    alert("Google Drive yetkinizin süresi doldu (Google kuralları gereği 1 saattir). Dosyalarınız sadece uygulamaya kaydedildi. Lütfen Çıkış yapıp tekrar Google ile Giriş yapın!");
                    tokenExpiredAlerted = true;
                }
            }
        };
        try {
            // Check drive folder ID
            let folderId = driveFolderId;
            if (driveToken && !folderId) {
                folderId = await getOrCreateDriveFolder(driveToken);
                setDriveFolderId(folderId);
            }

            // Process Notes
            for (const note of currentNotes) {
                // Attempt Drive Upload for Note as PDF
                if (driveToken && folderId) {
                    try {
                        const pdfDoc = generateNotePDF(new Date().toLocaleDateString(), note);
                        const pdfBase64 = pdfDoc.output('datauristring').split(',')[1];

                        await uploadToGoogleDrive(
                            pdfBase64,
                            `FINAI_NOTE_${new Date().toISOString().split('T')[0]}_${Math.floor(Math.random() * 1000)}.pdf`,
                            'application/pdf',
                            driveToken,
                            folderId
                        );
                    } catch (e: any) {
                        handleDriveTokenError(e);
                    }
                }

                await supabase.from('memory').insert({
                    user_id: user.id,
                    project_id: currentProjectId || null,
                    type: 'text',
                    content: note,
                });
            }

            // Process Files

            for (const file of stagedFiles) {
                let driveLink = null;
                // Attempt Drive Upload if token exists
                if (driveToken) {
                    try {
                        const driveData = await uploadToGoogleDrive(file.base64, file.fileName, file.mimeType, driveToken, folderId);
                        driveLink = driveData.webViewLink;
                    } catch (e: any) {
                        handleDriveTokenError(e);
                    }
                }

                // If Drive upload failed or token is missing, consider saving base64 directly (if small enough) or recording the failure.
                // Saving full base64 to 'content' might exceed Supabase limits if files are large, so we fallback to a placeholder if it failed.
                const fileContent = driveLink ? (driveLink + "|||data:" + file.mimeType + ";base64," + file.base64) : (file.base64.length < 10000000 ? `data:${file.mimeType};base64,${file.base64}` : "Drive upload failed. File too large to save as raw base64 data.");

                await supabase.from('memory').insert({
                    user_id: user.id,
                    project_id: currentProjectId || null,
                    type: 'media',
                    content: fileContent,
                    file_name: file.fileName,
                    mime_type: file.mimeType
                });
            }


            // Process Audio files
            console.log('Processing audio files:', stagedAudio.length, stagedAudio.map(a => ({ name: a.fileName, hasTranscript: !!a.transcript })));
            for (const audio of stagedAudio) {
                let audioDriveLink = null;
                // Upload audio to Drive
                if (driveToken && folderId) {
                    try {
                        const driveData = await uploadToGoogleDrive(audio.base64, audio.fileName, 'audio/webm', driveToken, folderId);
                        audioDriveLink = driveData.webViewLink;
                    } catch (e: any) {
                        handleDriveTokenError(e);
                    }
                }

                // Save audio record to Supabase
                const safeAudioBase64 = audio.base64.length < 10000000 ? audio.base64 : audio.base64.substring(0, 10000000); // 10MB limit
                const audioContent = audioDriveLink ? `${audioDriveLink}|||audio:${safeAudioBase64}` : `audio:${safeAudioBase64}`;
                await supabase.from('memory').insert({
                    user_id: user.id,
                    project_id: currentProjectId || null,
                    type: 'audio',
                    content: audioContent,
                    file_name: audio.fileName,
                    mime_type: 'audio/webm'
                });

                // If transcript exists, create PDF and upload to Drive
                console.log('Audio transcript found:', audio.transcript.substring(0, 100));
                if (audio.transcript.trim()) {
                    try {
                        const pdfDoc = generateNotePDF(new Date().toLocaleDateString(), 'SES TRANSKRIPTI - ' + audio.fileName + '\n\n' + audio.transcript);
                        const pdfBase64 = pdfDoc.output('datauristring').split(',')[1];

                        // Save transcript as a text note too
                        await supabase.from('memory').insert({
                            user_id: user.id,
                            project_id: currentProjectId || null,
                            type: 'text',
                            content: 'SES TRANSKRIPTI (' + audio.fileName + '):\n' + audio.transcript,
                        });

                        // Upload PDF to Drive
                        if (driveToken && folderId) {
                            await uploadToGoogleDrive(
                                pdfBase64,
                                'FINAI_TRANSCRIPT_' + new Date().toISOString().split('T')[0] + '_' + Math.floor(Math.random() * 1000) + '.pdf',
                                'application/pdf',
                                driveToken,
                                folderId
                            );
                        }
                    } catch (e: any) {
                        console.warn('Transcript PDF error:', e?.message || e);
                    }
                }
            }
            alert("Tüm veri başarıyla kaydedildi.");
            setStagedNoteContent("");
            setStagedNotes([]);
            setStagedFiles([]);
            setStagedAudio([]);
            if (fileInputRef.current) fileInputRef.current.value = "";

            fetchHistory();
        } catch (error) {
            console.error("Transmission error:", error);
            alert("Bağlantı/Kayıt hatası oluştu. Lütfen tekrar deneyin.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleClearArchive = async () => {
        const confirmDelete = window.confirm("Tüm arşivi (notlar ve medyalar) silmek istediğinize emin misiniz? Bu işlem geri alınamaz.");
        if (!confirmDelete) return;

        setIsSubmitting(true);
        try {
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            let query = supabase.from('memory').delete().eq('user_id', user.id);
            if (currentProjectId) {
                query = query.eq('project_id', currentProjectId);
            }
            const { error } = await query;
            if (error) throw error;

            alert("Arşiv başarıyla temizlendi.");
            fetchHistory();
        } catch (error) {
            console.error("Transmission error:", error);
            alert("Silme işlemi sırasında hata oluştu. Lütfen tekrar deneyin.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteItem = async (rowId: number) => {
        const confirmDelete = window.confirm("Bu öğeyi silmek istediğinize emin misiniz? Bu işlem geri alınamaz.");
        if (!confirmDelete) return;

        setIsSubmitting(true);
        try {
            const supabase = createClient();
            const { error } = await supabase.from('memory').delete().eq('id', rowId);
            if (error) throw error;

            alert("Öğe başarıyla silindi.");
            fetchHistory();
        } catch (error) {
            console.error("Deletion error:", error);
            alert("Silme işlemi sırasında hata oluştu. Lütfen tekrar deneyin.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDownloadAll = async () => {
        const mediaItems = history.filter(item => item.type === 'media' && item.content && !item.content.startsWith('http'));
        if (mediaItems.length === 0) {
            alert("İndirilecek medya dosyası bulunamadı (Drive linkleri arşive dahil edilmez).");
            return;
        }

        setIsSubmitting(true);
        try {
            const zip = new JSZip();
            const folder = zip.folder("finai_media_archive");

            mediaItems.forEach((item, index) => {
                let base64Data = item.content;
                const isLink = base64Data.startsWith('http');
                const isFailedUpload = base64Data.includes("Drive upload failed");
                if (isLink || isFailedUpload || !base64Data.trim()) return;

                // Handle new format (data:image/png;base64,.....)
                if (base64Data.startsWith('data:')) {
                    const parts = base64Data.split(',');
                    base64Data = parts.length > 1 ? parts[1] : '';
                }

                // Clean up base64 string to prevent JSZip "bad content length" errors
                base64Data = base64Data.replace(/\s+/g, ''); // Remove whitespace
                base64Data = base64Data.replace(/-/g, '+').replace(/_/g, '/'); // Convert URL-safe base64 to standard base64 if needed

                // Only keep valid base64 chars to avoid any invisible bad characters
                base64Data = base64Data.replace(/[^A-Za-z0-9+/=]/g, '');

                // Add padding if missing
                while (base64Data.length % 4 !== 0) {
                    base64Data += '=';
                }

                // Validate strictly before passing to JSZip to avoid chain crashes
                try {
                    atob(base64Data);
                    // If valid, add it to the ZIP buffer
                    if (base64Data && !base64Data.startsWith('http')) {
                        const fileName = item.file_name || `media_${index}.png`;
                        folder?.file(fileName, base64Data, { base64: true });
                    }
                } catch (e) {
                    console.warn(`Skipping corrupted file ${item.file_name || index}: Invalid Base64`);
                }
            });

            const content = await zip.generateAsync({ type: "blob" });
            saveAs(content, `finai_archive_${new Date().toISOString().split('T')[0]}.zip`);
        } catch (error) {
            console.error("Download error:", error);
            alert("Arşiv oluşturulurken bir hata oluştu.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDownloadNotePDF = (date: string, content: string) => {
        const doc = generateNotePDF(date, content);
        doc.save(`FINAI_NOTE_${date.replace(/\./g, '-')}.pdf`);
    };

    // ========== AUDIO HANDLERS ==========
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) audioChunksRef.current.push(e.data);
            };

            mediaRecorder.onstop = () => {
                const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                const reader = new FileReader();
                reader.onloadend = () => {
                    const base64 = (reader.result as string).split(',')[1];
                    const fileName = `FINAI_RECORDING_${new Date().toISOString().replace(/[:\.]/g, "-")}.webm`;
                    setStagedAudio(prev => [...prev, { fileName, blob, base64, transcript: '', audioUrl: URL.createObjectURL(blob) }]);
                };
                reader.readAsDataURL(blob);
                stream.getTracks().forEach(t => t.stop());
            };

            mediaRecorder.start();
            setIsRecording(true);
            setRecordingTime(0);
            recordingTimerRef.current = setInterval(() => {
                setRecordingTime(prev => prev + 1);
            }, 1000);
        } catch (err) {
            alert('Mikrofon erisimi saglanamadi.');
            console.error('Microphone error:', err);
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
        }
        setIsRecording(false);
        if (recordingTimerRef.current) {
            clearInterval(recordingTimerRef.current);
            recordingTimerRef.current = null;
        }
    };
    const handleAudioFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        files.forEach(file => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64 = (reader.result as string).split(',')[1];
                setStagedAudio(prev => [...prev, { fileName: file.name, blob: file, base64, transcript: '', audioUrl: URL.createObjectURL(file) }]);
            };
            reader.readAsDataURL(file);
        });
        if (audioInputRef.current) audioInputRef.current.value = '';
    };

    const transcribeAudio = async (index: number) => {
        setTranscribing(index);
        try {
            const audioBlob = stagedAudio[index].blob;
            const formData = new FormData();
            formData.append('file', audioBlob, stagedAudio[index].fileName);
            formData.append('model', 'whisper-large-v3');
            formData.append('language', 'tr');
            formData.append('response_format', 'text');

            const groqKey = localStorage.getItem('groq_api_key');
            if (!groqKey) {
                const key = prompt('Groq API anahtarinizi girin (ucretsiz: console.groq.com/keys):');
                if (!key) { setTranscribing(null); return; }
                localStorage.setItem('groq_api_key', key);
            }

            const apiKey = localStorage.getItem('groq_api_key');
            const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + apiKey },
                body: formData,
            });

            if (!res.ok) {
                const errText = await res.text();
                throw new Error(errText);
            }

            const transcript = await res.text();
            setStagedAudio(prev => prev.map((a, idx) => idx === index ? { ...a, transcript: transcript.trim() } : a));
        } catch (err: any) {
            console.error('Transcription error:', err);
            alert('Transkript hatasi: ' + (err?.message || err));
            localStorage.removeItem('groq_api_key');
        } finally {
            setTranscribing(null);
        }
    };
    // ========== END AUDIO HANDLERS ==========

    return (
        <div className="p-6 md:p-10 space-y-10 w-full animate-in fade-in duration-500">
            <div className="space-y-4">
                <h1 className="text-5xl md:text-7xl font-black uppercase tracking-tighter leading-none dark:text-white">
                    FINAI <br className="hidden md:block" />
                    <span className="text-primary italic">{t('memoryTitle')}</span>
                </h1>
                <p className="text-lg md:text-xl font-bold text-slate-600 dark:text-slate-300 border-l-4 border-black dark:border-white pl-4 py-1">
                    {t('memoryDesc')}
                </p>
            </div>

            <div className="flex flex-col gap-8 flex-1">
                <div className="flex flex-col gap-4">
                    <label className="text-2xl font-black uppercase tracking-tight flex items-center gap-2 dark:text-white">
                        <span className="material-symbols-outlined">edit_note</span>
                        {t('archNotes')}
                    </label>
                    <div className="relative">
                        <textarea
                            value={stagedNoteContent}
                            onChange={(e) => setStagedNoteContent(e.target.value)}
                            className="w-full h-64 p-6 neo-border neo-shadow text-lg font-medium focus:ring-0 focus:outline-none placeholder:text-slate-400 focus:neo-shadow-blue transition-shadow bg-white dark:bg-background-dark dark:text-white resize-none"
                            placeholder="..."
                            disabled={isSubmitting}
                        ></textarea>
                        {stagedNoteContent.trim() && (
                            <button
                                onClick={handleStageNote}
                                className="absolute bottom-4 right-4 bg-primary text-white font-black text-xs px-4 py-2 uppercase neo-border hover:bg-black transition-colors"
                            >
                                {t('addNote')}
                            </button>
                        )}
                    </div>
                    {/* Display staged notes */}
                    {stagedNotes.length > 0 && (
                        <div className="flex flex-col gap-2 mt-2">
                            <span className="text-sm font-bold uppercase text-slate-500 dark:text-slate-400">{t('addedNotes')} ({stagedNotes.length})</span>
                            <div className="flex flex-col gap-2">
                                {stagedNotes.map((note, idx) => (
                                    <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 neo-border border-dashed text-sm font-medium dark:text-white">
                                        <div className="truncate pr-4 flex-1">
                                            {note}
                                        </div>
                                        <button
                                            onClick={() => setStagedNotes(prev => prev.filter((_, i) => i !== idx))}
                                            className="text-red-500 hover:text-red-700 font-bold"
                                        >
                                            <span className="material-symbols-outlined text-sm">delete</span>
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="flex flex-col gap-4">
                    <label className="text-2xl font-black uppercase tracking-tight flex items-center gap-2 dark:text-white">
                        <span className="material-symbols-outlined">upload_file</span>
                        {t('mediaUpload')}
                    </label>
                    <div
                        className={`neo-border border-dashed border-slate-300 p-12 md:p-16 flex flex-col items-center justify-center gap-6 transition-colors group relative ${stagedFiles.length > 0 ? 'bg-primary/5 dark:bg-primary/10' : 'bg-white dark:bg-background-dark hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                    >
                        <input
                            type="file"
                            multiple
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                            onChange={handleFileChange}
                            ref={fileInputRef}
                            disabled={isSubmitting}
                        />
                        <div className={`w-20 h-20 neo-border bg-white dark:bg-slate-900 flex items-center justify-center transition-all ${stagedFiles.length > 0 ? 'text-primary' : 'text-slate-800 dark:text-slate-300 group-hover:bg-primary group-hover:text-white'}`}>
                            <span className={`material-symbols-outlined text-5xl transition-transform ${stagedFiles.length === 0 ? 'group-hover:scale-110' : ''}`}>
                                {stagedFiles.length > 0 ? 'collections' : 'cloud_upload'}
                            </span>
                        </div>
                        <div className="text-center z-20 pointer-events-none">
                            <p className="text-xl font-black uppercase dark:text-white">
                                {stagedFiles.length > 0 ? `${stagedFiles.length} file(s) selected` : t('dropFiles')}
                            </p>
                            <p className="text-slate-500 font-bold mt-2">
                                {t('supports')}
                            </p>
                        </div>
                        {stagedFiles.length === 0 && (
                            <button className="neo-border px-8 py-3 bg-white dark:bg-slate-900 dark:text-white font-black text-xs md:text-sm neo-shadow-sm transition-all uppercase tracking-widest mt-2 pointer-events-none">
                                {t('browseFiles')}
                            </button>
                        )}
                    </div>
                    {/* Display staged files */}
                    {stagedFiles.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-2">
                            {stagedFiles.map((file, idx) => (
                                <div key={idx} className="relative group bg-white neo-border p-2 flex flex-col items-center justify-between h-32">
                                    <button
                                        onClick={() => setStagedFiles(prev => prev.filter((_, i) => i !== idx))}
                                        className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 flex items-center justify-center rounded-full z-20 opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110"
                                    >
                                        <span className="material-symbols-outlined text-[14px]">close</span>
                                    </button>

                                    {file.mimeType.startsWith("image/") ? (
                                        <div className="w-full h-20 bg-slate-100 flex items-center justify-center overflow-hidden mb-2">
                                            <img src={`data:${file.mimeType};base64,${file.base64}`} alt={file.fileName} className="max-h-full max-w-full object-contain" />
                                        </div>
                                    ) : (
                                        <div className="w-full h-20 bg-slate-100 flex items-center justify-center mb-2">
                                            <span className="material-symbols-outlined text-4xl text-slate-400">insert_drive_file</span>
                                        </div>
                                    )}
                                    <p className="text-[10px] font-bold text-center w-full truncate px-1 text-slate-700">{file.fileName}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* ========== AUDIO SECTION ========== */}
                <div className="flex flex-col gap-4 mt-8">
                    <label className="text-2xl font-black uppercase tracking-tight flex items-center gap-2 dark:text-white">
                        <span className="material-symbols-outlined">mic</span>
                        SES MEDYASI
                    </label>

                    {/* Recording + Upload Row */}
                    <div className="flex flex-col sm:flex-row gap-4">
                        <button
                            onClick={isRecording ? stopRecording : startRecording}
                            disabled={isSubmitting}
                            className={`neo-border px-6 py-4 font-black uppercase text-sm flex items-center gap-3 transition-all ${isRecording ? "bg-red-500 text-white animate-pulse hover:bg-red-600" : "bg-white dark:bg-background-dark dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"}`}
                        >
                            <span className="material-symbols-outlined text-2xl">{isRecording ? "stop_circle" : "radio_button_checked"}</span>
                            {isRecording ? `KAYIT DURDURULUYOR... ${Math.floor(recordingTime / 60)}:${String(recordingTime % 60).padStart(2, "0")}` : "SES KAYDET"}
                        </button>

                        <div className="relative flex-1">
                            <input
                                type="file"
                                accept="audio/*"
                                multiple
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                onChange={handleAudioFileChange}
                                ref={audioInputRef}
                                disabled={isSubmitting}
                            />
                            <div className="neo-border px-6 py-4 bg-white dark:bg-background-dark font-black uppercase text-sm flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800 dark:text-white cursor-pointer transition-all">
                                <span className="material-symbols-outlined text-2xl">upload_file</span>
                                SES DOSYASI YUKLE (.mp3, .wav, .webm)
                            </div>
                        </div>
                    </div>

                    {/* Staged Audio List */}
                    {stagedAudio.length > 0 && (
                        <div className="flex flex-col gap-4 mt-2">
                            <span className="text-sm font-bold uppercase text-slate-500 dark:text-slate-400">EKLENEN SES DOSYALARI ({stagedAudio.length})</span>
                            {stagedAudio.map((audio, idx) => (
                                <div key={idx} className="neo-border p-4 bg-white dark:bg-background-dark flex flex-col gap-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <span className="material-symbols-outlined text-2xl text-primary">headphones</span>
                                            <div>
                                                <p className="font-black text-sm uppercase dark:text-white">{audio.fileName}</p>
                                                <audio controls src={audio.audioUrl} className="h-8 mt-1" />
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => transcribeAudio(idx)}
                                                disabled={transcribing === idx}
                                                className="neo-border bg-primary text-white px-3 py-1 font-black text-xs uppercase hover:bg-blue-700 transition-colors flex items-center gap-1 disabled:opacity-50"
                                            >
                                                <span className="material-symbols-outlined text-sm">{transcribing === idx ? "hourglass_top" : "subtitles"}</span>
                                                {transcribing === idx ? "DINLENIYOR..." : "TRANSKRIPT"}
                                            </button>
                                            <button
                                                onClick={() => setStagedAudio(prev => prev.filter((_, i) => i !== idx))}
                                                className="text-red-500 hover:text-red-700 p-1"
                                            >
                                                <span className="material-symbols-outlined text-sm">delete</span>
                                            </button>
                                        </div>
                                    </div>
                                    {audio.transcript && (
                                        <div className="mt-2">
                                            <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 mb-1 block">TRANSKRIPT</label>
                                            <textarea
                                                value={audio.transcript}
                                                onChange={(e) => setStagedAudio(prev => prev.map((a, i) => i === idx ? { ...a, transcript: e.target.value } : a))}
                                                className="w-full p-3 neo-border text-sm font-medium bg-slate-50 dark:bg-slate-800 dark:text-white resize-none min-h-[80px] focus:outline-none focus:ring-0"
                                            />
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="pt-6 flex justify-end pb-10">
                    <button
                        onClick={handleBatchSubmit}
                        disabled={isSubmitting || (stagedNotes.length === 0 && stagedFiles.length === 0 && stagedAudio.length === 0 && !stagedNoteContent.trim())}
                        className="w-full md:w-auto px-8 md:px-12 py-5 md:py-6 bg-primary text-white text-xl md:text-2xl font-black uppercase neo-border neo-shadow hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all flex items-center justify-center gap-4 disabled:opacity-50 disabled:cursor-not-allowed group"
                    >
                        {isSubmitting ? t('saving') : t('saveAll')}
                        {!isSubmitting && <span className="material-symbols-outlined text-3xl group-hover:translate-x-1 transition-transform">send</span>}
                    </button>
                </div>
            </div>

            {/* Application Archive Section */}
            <div className="mt-16 border-t-4 border-black dark:border-white/30 pt-10">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
                    <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight flex items-center gap-3 dark:text-white">
                        <span className="material-symbols-outlined text-4xl">inventory_2</span>
                        {t('archiveTitle')}
                    </h2>
                    <div className="flex items-center gap-4">
                        <button
                            onClick={handleClearArchive}
                            disabled={isSubmitting || history.length === 0}
                            className="neo-border bg-red-500 text-white px-4 py-2 font-black text-xs uppercase hover:bg-red-600 flex items-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed hidden md:flex"
                        >
                            <span className="material-symbols-outlined text-sm group-hover:rotate-12 transition-transform">delete_forever</span>
                            {isSubmitting ? t('deleting') : t('clearArchive')}
                        </button>

                        <button
                            onClick={handleDownloadAll}
                            disabled={isSubmitting || history.length === 0}
                            className="neo-border bg-black text-white px-4 py-2 font-black text-xs uppercase hover:bg-slate-800 flex items-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Tüm Medyaları İndir"
                        >
                            <span className="material-symbols-outlined text-sm group-hover:translate-y-1 transition-transform">download</span>
                            İndir
                        </button>

                        <a
                            href={driveFolderId ? `https://drive.google.com/drive/folders/${driveFolderId}` : "https://drive.google.com/drive"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="neo-border bg-[#4285F4] text-white px-4 py-2 font-black text-xs uppercase hover:bg-[#3367D6] flex items-center gap-2 group hidden sm:flex"
                            title={driveFolderId ? "FINAI_MEDIA Klasörüne Git" : "Google Drive'a Git"}
                        >
                            <span className="material-symbols-outlined text-sm group-hover:scale-110 transition-transform">add_to_drive</span>
                            Drive Klasörü
                        </a>

                        <button onClick={fetchHistory} disabled={isLoadingHistory} className="neo-border bg-white dark:bg-slate-800 dark:text-white px-4 py-2 font-black text-xs uppercase hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2">
                            <span className={`material-symbols-outlined text-sm ${isLoadingHistory ? 'animate-spin' : ''}`}>sync</span> {t('refresh')}
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {isLoadingHistory ? (
                        <div className="col-span-full py-20 flex flex-col items-center justify-center gap-4">
                            <span className="material-symbols-outlined text-6xl text-slate-300 animate-spin">autorenew</span>
                            <p className="font-black text-slate-400 uppercase tracking-widest">{t('loading')}</p>
                        </div>
                    ) : history.length === 0 ? (
                        <div className="col-span-full py-20 flex flex-col items-center justify-center gap-4">
                            <span className="material-symbols-outlined text-6xl text-slate-300">draft</span>
                            <p className="font-black text-slate-400 uppercase tracking-widest">{t('noData')}</p>
                        </div>
                    ) : (
                        history.map((item, index) => {
                            const date = new Date(item.created_at).toLocaleDateString();
                            const type = item.type;
                            const content = item.content || '';
                            const isMedia = type === "media";
                            const isAudio = type === 'audio';
                            const itemRowId = item.id;

                            // Determine if content is a Drive Link vs Base64 Image
                            // Parse link with optional embedded thumbnail
                            const hasEmbeddedThumb = content.includes("|||");
                            const actualContent = hasEmbeddedThumb ? content.split("|||")[0] : content;
                            const embeddedThumbSrc = hasEmbeddedThumb ? content.split("|||")[1] : null;
                            const isLink = actualContent.startsWith("http");
                            const isFailedUpload = actualContent.includes("Drive upload failed");
                            const isBase64Image = isMedia && !isLink && !isFailedUpload && actualContent.trim() !== "";
                            const imageSrc = isBase64Image ? (actualContent.startsWith("data:") ? actualContent : `data:image/png;base64,${actualContent}`) : "";
                            const audioSrc = isAudio ? (embeddedThumbSrc ? `data:audio/webm;base64,${embeddedThumbSrc.replace("audio:", "")}` : (actualContent.startsWith("audio:") ? `data:audio/webm;base64,${actualContent.replace("audio:", "")}` : actualContent)) : "";
                            const driveThumbUrl = embeddedThumbSrc || driveThumbs[itemRowId] || null;

                            return (
                                <div key={index} className="bg-white dark:bg-background-dark neo-border-thick neo-shadow p-0 flex flex-col group relative">
                                    <button
                                        onClick={() => itemRowId ? handleDeleteItem(itemRowId) : alert("Eski kayıtlar tekil olarak silinemez, arşivi temizleyin veya Apps Script'i güncelleyin.")}
                                        className="absolute top-2 right-2 z-10 p-1 bg-white dark:bg-slate-800 border-2 border-black dark:border-slate-500 text-red-500 hover:bg-red-500 hover:text-white transition-colors opacity-0 group-hover:opacity-100"
                                        title="Delete Item"
                                    >
                                        <span className="material-symbols-outlined text-[16px]">delete</span>
                                    </button>
                                    <div className="h-48 neo-border border-t-0 border-l-0 border-r-0 relative overflow-hidden bg-slate-100 dark:bg-slate-800 p-0 flex items-center justify-center cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                                        onClick={() => {
                                            if (isAudio) {
                                                setViewingNote({ date, content: audioSrc, type: 'audio' });
                                            } else if (!isMedia) {
                                                setViewingNote({ date, content: actualContent, type: 'text' });
                                            } else if (isBase64Image) {
                                                setViewingNote({ date, content: imageSrc, type: 'media' });
                                            } else if (isLink) {
                                                setViewingNote({ date, content: actualContent, type: 'link' });
                                            }
                                        }}
                                    >
                                        {isAudio ? (
                                            <div className="w-full h-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-col gap-2">
                                                <span className="material-symbols-outlined text-6xl text-white/90">headphones</span>
                                                <span className="text-xs font-black uppercase tracking-widest text-white/80">Ses Kaydi</span>
                                                <audio className="w-[80%] h-6 mt-1 opacity-80" controls preload="none"><source src={audioSrc} /></audio>
                                            </div>
                                        ) : isLink ? (
                                            <div className="w-full h-full bg-slate-200 dark:bg-slate-900 flex items-center justify-center relative">
                                                <span className="material-symbols-outlined text-6xl text-slate-400">insert_drive_file</span>
                                                {driveThumbUrl && (
                                                    <img
                                                        src={driveThumbUrl}
                                                        alt={item.file_name || "Drive"}
                                                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                                                    />
                                                )}
                                            </div>
                                        ) : isBase64Image ? (
                                            <img src={imageSrc} alt={item.file_name || "Media"} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 relative z-0" />
                                        ) : isFailedUpload ? (
                                            <div className="w-full h-full bg-slate-200 dark:bg-slate-900 flex items-center justify-center flex-col relative z-0">
                                                <span className="material-symbols-outlined text-6xl text-red-400">broken_image</span>
                                                <span className="text-xs font-black uppercase tracking-widest mt-2 text-red-500 text-center px-4">Yükleme Başarısız</span>
                                            </div>
                                        ) : (
                                            <span className="material-symbols-outlined text-7xl text-slate-300 group-hover:scale-110 group-hover:text-primary transition-all duration-300 relative z-0">
                                                {isMedia ? "image" : "description"}
                                            </span>
                                        )}
                                        <div className="absolute top-0 left-0 bg-primary text-white px-2 py-1 text-[10px] font-black neo-border border-t-0 border-l-0 uppercase">
                                            {isAudio ? "FINAI_AUDIO" : isMedia ? "FINAI_MEDIA" : "FINAI_NOTE"}
                                        </div>
                                    </div>
                                    <div className="p-4 flex flex-col gap-2 h-full justify-between">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className={`material-symbols-outlined text-sm ${isAudio ? "text-purple-500" : isMedia ? "text-blue-500" : "text-slate-800"}`}>
                                                    {isAudio ? 'headphones' : isMedia ? 'photo_library' : 'notes'}
                                                </span>
                                                <h3 className="font-black uppercase text-lg leading-tight group-hover:text-primary transition-colors">
                                                    {isAudio ? "Ses Kaydi" : isMedia ? "Media File" : "Architectural Note"}
                                                </h3>
                                            </div>
                                            {!isMedia && !isAudio && (
                                                <p className="text-sm font-bold text-slate-600 line-clamp-3 mt-2 whitespace-pre-wrap">{actualContent}</p>
                                            )}
                                            {isMedia && (
                                                <p className="text-sm rounded font-bold text-blue-600 bg-blue-50 p-2 border border-blue-200 mt-2 truncate">
                                                    Yüklenmiş Dosya
                                                </p>
                                            )}
                                            {isMedia && isLink && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); setViewingNote({ date, content: actualContent, type: 'link' }); }}
                                                    className="text-primary font-black flex items-center gap-1 hover:underline text-sm uppercase mt-1"
                                                >
                                                    <span className="material-symbols-outlined text-[14px]">visibility</span> ONiZLE
                                                </button>
                                            )}
                                        </div>

                                        <div className="flex justify-between items-end mt-4 pt-4 border-t-3 border-black dark:border-white/30">
                                            <div className="flex flex-col">
                                                <span className="text-[10px] font-black text-slate-400 uppercase">{t('date')}</span>
                                                <span className="text-xs font-bold uppercase dark:text-white">{date}</span>
                                            </div>
                                            {isMedia && isLink && (
                                                <a href={actualContent} target="_blank" rel="noopener noreferrer" className="text-primary font-black flex items-center gap-1 hover:underline text-sm uppercase">
                                                    DRIVE'DA AÇ <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>



            {/* Note View Modal */}
            {viewingNote && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-10 bg-black/60 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white dark:bg-background-dark neo-border neo-shadow-sm w-full max-w-3xl max-h-[90vh] flex flex-col">
                        <div className="p-4 border-b-4 border-black dark:border-white/30 flex justify-between items-center bg-slate-50 dark:bg-slate-800">
                            <div className="flex items-center gap-3">
                                <span className="material-symbols-outlined text-3xl dark:text-white">
                                    {viewingNote.type === 'audio' ? 'headphones' : viewingNote.type === 'media' ? 'image' : 'edit_note'}
                                </span>
                                <div>
                                    <h3 className="font-black uppercase text-xl dark:text-white">
                                        {viewingNote.type === 'audio' ? 'Ses Kaydi' : viewingNote.type === 'media' ? 'Media Preview' : 'Architectural Note'}
                                    </h3>
                                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{viewingNote.date}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setViewingNote(null)}
                                className="p-2 hover:bg-red-100 dark:hover:bg-red-900 text-slate-400 hover:text-red-500 transition-colors border-2 border-transparent hover:border-black dark:hover:border-white"
                            >
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>
                        {viewingNote.type === 'media' ? (
                            <div className="p-6 bg-slate-100 dark:bg-slate-900 flex items-center justify-center min-h-[50vh]">
                                <img src={viewingNote.content} alt="Preview" className="max-w-full max-h-[70vh] object-contain neo-shadow-sm" />
                            </div>
                        ) : viewingNote.type === 'audio' ? (
                            <div className="p-6 md:p-10 bg-slate-100 dark:bg-slate-900 flex flex-col items-center justify-center min-h-[50vh] gap-6">
                                <span className="material-symbols-outlined text-8xl text-purple-500">headphones</span>
                                <audio controls src={viewingNote.content} className="w-full max-w-md mt-4" autoPlay />
                            </div>
                        ) : viewingNote.type === 'link' ? (
                            <div className="p-0 bg-slate-100 dark:bg-slate-900 flex items-center justify-center h-[70vh] w-full relative">
                                <iframe
                                    src={viewingNote.content.replace(/\/view.*/, '/preview')}
                                    className="w-full h-full border-0 absolute inset-0"
                                    allow="autoplay"
                                ></iframe>
                            </div>
                        ) : (
                            <div className="p-6 md:p-10 overflow-y-auto font-medium text-lg leading-relaxed whitespace-pre-wrap dark:text-white min-h-[50vh]">
                                {viewingNote.content}
                            </div>
                        )}
                        <div className="p-4 bg-slate-100 dark:bg-slate-800 border-t-4 border-black dark:border-white/30 flex justify-end gap-4">
                            {viewingNote.type === 'text' && (
                                <button
                                    onClick={() => handleDownloadNotePDF(viewingNote.date, viewingNote.content)}
                                    className="neo-border bg-black text-white px-6 py-2 font-black uppercase text-sm hover:bg-slate-800 transition-colors flex items-center gap-2"
                                >
                                    <span className="material-symbols-outlined text-sm">picture_as_pdf</span>
                                    PDF İNDİR
                                </button>
                            )}
                            <button onClick={() => setViewingNote(null)} className="neo-border bg-white dark:bg-slate-900 dark:text-white px-6 py-2 font-black uppercase text-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
