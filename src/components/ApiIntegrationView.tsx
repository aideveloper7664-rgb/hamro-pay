import { useEffect } from 'react';

interface ApiIntegrationViewProps {
  showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onOpenSidebar?: () => void;
  onViewChange?: (view: string) => void;
}

export default function ApiIntegrationView(_props: ApiIntegrationViewProps) {
  useEffect(() => {
    window.location.replace('/docs.html');
  }, []);

  return null;
}
