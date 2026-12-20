import { readonly, ref } from 'vue';

export interface Toast {
  id: number;
  kind: 'success' | 'error';
  message: string;
}

/** Long enough to read a short sentence twice; errors never time out (WCAG 2.2.1, timing adjustable). */
export const SUCCESS_TOAST_MS = 5000;

// One list for the whole app: any component can report, the single ToastRegion shows them.
const toasts = ref<Toast[]>([]);
const timers = new Map<number, ReturnType<typeof setTimeout>>();
let nextId = 1;

function dismiss(id: number): void {
  clearTimeout(timers.get(id));
  timers.delete(id);
  toasts.value = toasts.value.filter((toast) => toast.id !== id);
}

function push(kind: Toast['kind'], message: string): void {
  const id = nextId++;
  toasts.value = [...toasts.value, { id, kind, message }];
  if (kind === 'success')
    timers.set(
      id,
      setTimeout(() => dismiss(id), SUCCESS_TOAST_MS),
    );
}

function clear(): void {
  for (const id of [...timers.keys()]) dismiss(id);
  toasts.value = [];
}

export function useToasts() {
  return {
    toasts: readonly(toasts),
    success: (message: string) => push('success', message),
    error: (message: string) => push('error', message),
    dismiss,
    clear,
  };
}
