'use client';
import { SessionProvider } from 'next-auth/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './ThemeProvider';
import { useState } from 'react';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }));
  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          {children}
          <Toaster position="bottom-right" toastOptions={{
            style: { borderRadius: '10px', fontSize: '13px' },
            success: { style: { background: '#166534', color: '#dcfce7', border: '1px solid #166534' } },
            error:   { style: { background: '#7f1d1d', color: '#fee2e2', border: '1px solid #7f1d1d' } },
          }} />
        </ThemeProvider>
      </QueryClientProvider>
    </SessionProvider>
  );
}
