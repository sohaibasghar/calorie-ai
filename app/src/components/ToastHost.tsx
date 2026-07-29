import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

import { Toast, type ToastMessage, type ToastTone } from './ui/Toast';

type ShowToast = (input: {
  text: string;
  tone?: ToastTone;
  onRetry?: () => void;
}) => void;

const ToastContext = createContext<ShowToast | null>(null);

/**
 * Mounted above the navigator so a message survives navigation — a failure
 * reported on a screen the person then leaves must still be visible (FR-025).
 */
export function ToastHost({ children }: PropsWithChildren) {
  const [messages, setMessages] = useState<ToastMessage[]>([]);

  const dismiss = useCallback((id: string) => {
    setMessages(current => current.filter(message => message.id !== id));
  }, []);

  const show = useCallback<ShowToast>(({ text, tone = 'neutral', onRetry }) => {
    setMessages(current => [
      ...current,
      // Date.now plus the queue length: unique without pulling in a uuid
      // dependency for something that never leaves memory.
      { id: `${Date.now()}-${current.length}`, text, tone, onRetry },
    ]);
  }, []);

  const value = useMemo(() => show, [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <View
        className="absolute inset-x-0 bottom-0 gap-2 px-4"
        pointerEvents="box-none"
      >
        {messages.map(message => (
          <Toast key={message.id} message={message} onDismiss={dismiss} />
        ))}
      </View>
    </ToastContext.Provider>
  );
}

/**
 * Throws when used outside the host rather than silently doing nothing — a
 * swallowed failure message is the exact outcome FR-025 forbids.
 */
export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) {
    throw new Error('useToast must be used inside ToastHost.');
  }
  return show;
}
