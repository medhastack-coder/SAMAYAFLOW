import { useEffect, useState, type ReactNode } from 'react';
import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { ApiError } from '@/services/api/client';
import { applyTheme, useThemeStore } from '@/stores/theme-store';

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // Don't retry what the server refused on purpose
        retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
      },
    },
    // Every failed mutation shows its server message unless the caller handles it
    mutationCache: new MutationCache({
      onError: (err, _vars, _ctx, mutation) => {
        if (!mutation.options.onError) toast.error(err.message);
      },
    }),
  });
}

/** Keeps the <html> class in sync with the stored theme and the OS setting. */
function ThemeSync() {
  const theme = useThemeStore((s) => s.theme);
  useEffect(() => {
    applyTheme(theme);
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient);
  return (
    <QueryClientProvider client={client}>
      {/* "user" turns transform/layout animations off when the OS asks for reduced motion */}
      <MotionConfig reducedMotion="user">
        <ThemeSync />
        {children}
        <Toaster />
      </MotionConfig>
    </QueryClientProvider>
  );
}
