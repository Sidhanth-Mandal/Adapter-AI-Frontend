'use client';

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { apiClient } from '@/lib/api';
import type { TemplateRecord } from '@/types';

interface TemplatesContextValue {
  templates: TemplateRecord[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  deleteTemplate: (templateId: string) => Promise<void>;
}

const TemplatesContext = createContext<TemplatesContextValue | null>(null);

export function TemplatesProvider({ children }: { children: ReactNode }) {
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await apiClient.loadTemplates();
      setTemplates(data.templates);
      setError(null);
    } catch {
      setError('Failed to load templates');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const deleteTemplate = useCallback(async (templateId: string) => {
    await apiClient.deleteTemplate(templateId);
    setTemplates(prev => prev.filter(t => t.template_id !== templateId));
  }, []);

  return (
    <TemplatesContext.Provider value={{ templates, isLoading, error, refetch, deleteTemplate }}>
      {children}
    </TemplatesContext.Provider>
  );
}

export function useTemplates() {
  const ctx = useContext(TemplatesContext);
  if (!ctx) throw new Error('useTemplates must be used inside TemplatesProvider');
  return ctx;
}
