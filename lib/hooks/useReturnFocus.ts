import { useRef } from 'react';

type Handler = ((event: Event) => void) | undefined;

/**
 * 창을 닫으면 열기 직전에 있던 자리로 키보드 위치를 돌려준다.
 * Radix는 Trigger로 연 창만 돌려주므로 상태로 여는 창에서는 위치를 잃는다.
 */
export function useReturnFocus({
  onOpenAutoFocus,
  onCloseAutoFocus,
}: {
  onOpenAutoFocus?: Handler;
  onCloseAutoFocus?: Handler;
}) {
  const opener = useRef<Element | null>(null);
  return {
    onOpenAutoFocus: (event: Event) => {
      opener.current = document.activeElement;
      onOpenAutoFocus?.(event);
    },
    onCloseAutoFocus: (event: Event) => {
      onCloseAutoFocus?.(event);
      const target = opener.current;
      if (event.defaultPrevented || !(target instanceof HTMLElement) || target === document.body) return;
      if (!target.isConnected) return;
      event.preventDefault();
      target.focus({ preventScroll: true });
    },
  };
}
