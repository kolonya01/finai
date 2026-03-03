'use client';

import { createClient } from '@/utils/supabase/client';

export default function GoogleSignInButton() {
    const handleGoogleLogin = async () => {
        const supabase = createClient();

        // Use the custom URL scheme so Supabase redirects back to our callback
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: `${window.location.origin}/auth/callback?next=/`,
                scopes: 'https://www.googleapis.com/auth/drive.file',
                queryParams: {
                    access_type: 'offline',
                    prompt: 'consent',
                }
            },
        });

        if (error) {
            console.error('Google login error:', error);
        }
    };

    return (
        <button
            type="button"
            onClick={handleGoogleLogin}
            className="bg-white text-slate-800 border-2 border-slate-300 font-black uppercase text-sm py-4 hover:bg-slate-50 transition-colors w-full flex items-center justify-center gap-3 mt-4"
        >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google Logo" className="w-5 h-5" />
            Sign in with Google
        </button>
    );
}
