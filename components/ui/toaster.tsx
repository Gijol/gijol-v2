import { Toast, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from '@components/ui/toast';
import { useToast } from './use-toast';

export function Toaster() {
  const { toasts } = useToast();

  return (
    <ToastProvider swipeDirection="down" duration={7000} label="알림">
      {toasts.map(({ id, title, description, action, ...props }: any) => (
        <Toast key={id} {...props}>
          <div className="min-w-0 flex-1 py-2">
            {title && <ToastTitle>{title}</ToastTitle>}
            {description && <ToastDescription>{description}</ToastDescription>}
          </div>
          {action ?? <ToastClose aria-label="알림 닫기" />}
        </Toast>
      ))}
      <ToastViewport label="알림 ({hotkey})" />
    </ToastProvider>
  );
}
