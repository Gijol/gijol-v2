import type { UserStatusType } from '@lib/types/index';

const UPLOAD_TIMEOUT_MS = 15_000;

/** 실패하면 오류 코드를 message로 던진다. 안내는 올리는 화면에서 한 번만 보여준다. */
export async function uploadGradeReportViaApi(file: File): Promise<UserStatusType> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);
  try {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch('/api/graduation/upload', {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error ?? 'UNKNOWN_ERROR');
    }
    return (await response.json()) as UserStatusType;
  } catch (error) {
    if (controller.signal.aborted) throw new Error('UPLOAD_REQUEST_TIMEOUT');
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}
