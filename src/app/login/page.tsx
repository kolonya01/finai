import { login, signup } from '@/app/actions'
import GoogleSignInButton from '@/components/GoogleSignInButton'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export const dynamic = 'force-dynamic';

export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | undefined }>
}) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
        redirect('/');
    }

    // Await searchParams as required by Next.js 15+ (if applicable, or just handle it if it's considered async in newer versions)
    // Actually, in Next.js 14 it's synchronous, but Next 15 it's a promise. The package.json says next: 16.1.6
    const params = await searchParams;

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 selection:bg-black selection:text-white">
            <div className="w-full max-w-md bg-white neo-border-thick p-8 md:p-12 space-y-8 neo-shadow">

                <div className="space-y-2 text-center">
                    <h1 className="text-4xl font-black uppercase tracking-tighter">FINAI</h1>
                    <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Architectural Intelligence</p>
                </div>

                <form className="space-y-6 flex flex-col">
                    <div className="space-y-4">
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-black uppercase tracking-widest text-slate-700" htmlFor="email">Email</label>
                            <input
                                className="neo-border p-3 focus:outline-none focus:neo-shadow-blue transition-all bg-slate-50 focus:bg-white font-bold"
                                name="email"
                                placeholder="architect@studio.com"
                                required
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-black uppercase tracking-widest text-slate-700" htmlFor="password">Password</label>
                            <input
                                className="neo-border p-3 focus:outline-none focus:neo-shadow-blue transition-all bg-slate-50 focus:bg-white font-bold"
                                type="password"
                                name="password"
                                placeholder="••••••••"
                                required
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-4 pt-4">
                        <button
                            formAction={login}
                            className="bg-primary text-white neo-border font-black uppercase text-sm py-4 hover:translate-x-1 hover:translate-y-1 hover:shadow-none neo-shadow transition-all w-full"
                        >
                            Sign In
                        </button>

                        <button
                            formAction={signup}
                            className="bg-white text-black neo-border font-black uppercase text-sm py-4 hover:bg-slate-50 transition-colors w-full border-dashed"
                        >
                            Create Account
                        </button>

                        <div className="relative flex py-2 items-center">
                            <div className="flex-grow border-t border-slate-300"></div>
                            <span className="flex-shrink-0 mx-4 text-slate-400 text-xs font-bold uppercase">Or</span>
                            <div className="flex-grow border-t border-slate-300"></div>
                        </div>

                        <GoogleSignInButton />
                    </div>

                    {params?.message && (
                        <p className="mt-4 p-4 bg-red-50 text-red-600 font-bold text-sm text-center border-l-4 border-red-500">
                            {params.message}
                        </p>
                    )}
                </form>
            </div>
        </div>
    )
}
