import { TemplatesProvider } from '@/contexts/TemplatesContext';

export default function TemplatesLayout({ children }: { children: React.ReactNode }) {
  return (
    <TemplatesProvider>
      {children}
    </TemplatesProvider>
  );
}
