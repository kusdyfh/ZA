import { LanguageSwitch } from '@/components/language-switch';

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-neutral-50 px-6 dark:bg-neutral-950">
      <LanguageSwitch className="absolute end-4 top-4" />
      <div className="w-full max-w-sm">
        <div className="font-display mb-8 text-center text-2xl font-semibold text-pink-700 dark:text-pink-300">
          ZA Store
        </div>
        {children}
      </div>
    </div>
  );
}
