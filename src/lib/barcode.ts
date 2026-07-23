import { useEffect, useRef, useCallback } from 'react';

export function useBarcodeScanner(onScan: (barcode: string) => void) {
  const bufferRef = useRef('');

  const handleKeyPress = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Enter' && bufferRef.current.length > 3) {
      onScan(bufferRef.current);
      bufferRef.current = '';
    } else if (e.key.length === 1 && /[0-9a-zA-Z]/.test(e.key)) {
      bufferRef.current += e.key;
    }
  }, [onScan]);

  useEffect(() => {
    document.addEventListener('keypress', handleKeyPress);
    return () => {
      document.removeEventListener('keypress', handleKeyPress);
    };
  }, [handleKeyPress]);
}
