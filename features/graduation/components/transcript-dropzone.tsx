import { useEffect, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { FileSpreadsheet, Loader2 } from 'lucide-react';
import { Button } from '@components/ui/button';
import type { UserStatusType } from '@lib/types/index';
import { uploadGradeReportViaApi } from '@utils/graduation/upload-grade-report-via-api';
import { cn } from '@/lib/utils';

const NOT_A_TRANSCRIPT = 'ZEUS 성적표가 아니에요. Report card(KOR)로 받은 파일을 고치지 말고 그대로 올려 주세요.';
const TOO_SLOW = '시간이 너무 오래 걸려 멈췄어요. 네트워크 연결을 확인하고 다시 올려 주세요.';
const ERROR_MESSAGES: Record<string, string> = {
  INVALID_GRADE_REPORT: NOT_A_TRANSCRIPT,
  PARSING_FAILED: NOT_A_TRANSCRIPT,
  PARSE_TIMEOUT: TOO_SLOW,
  UPLOAD_REQUEST_TIMEOUT: TOO_SLOW,
};

/** 파일을 고르면 바로 읽는다. 고르기와 분석을 따로 누르지 않는다. */
export function TranscriptDropzone({ onParsed }: { onParsed: (parsed: UserStatusType) => void }) {
  const [reading, setReading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // 읽는 동안 다른 곳으로 갔으면 성적표를 바꾸지 않는다.
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const read = async (file: File) => {
    setError(null);
    setReading(file.name);
    try {
      const parsed = (await uploadGradeReportViaApi(file)) as UserStatusType;
      if (alive.current) onParsed(parsed);
    } catch (e) {
      const code = e instanceof Error ? e.message : '';
      setError(ERROR_MESSAGES[code] ?? '파일을 읽지 못했어요. 엑셀 파일이 열리는지 확인하고 다시 올려 주세요.');
    } finally {
      setReading(null);
    }
  };

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    multiple: false,
    noClick: true,
    noKeyboard: true,
    disabled: reading !== null,
    accept: {
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    },
    onDropAccepted: ([file]) => void read(file),
    onDropRejected: () => setError('엑셀 파일(.xls, .xlsx) 하나만 올릴 수 있어요.'),
  });

  const Icon = reading ? Loader2 : FileSpreadsheet;
  return (
    <div>
      <div
        {...getRootProps()}
        className={cn(
          'flex min-h-72 flex-col items-center justify-center gap-4 rounded-xl border border-dashed px-6 py-12 text-center transition-colors',
          isDragActive ? 'border-primary bg-accent' : 'border-input',
        )}
      >
        <input {...getInputProps()} aria-label="성적표 엑셀 파일" />
        <Icon
          aria-hidden="true"
          className={cn('size-8 text-blue-700', reading && 'animate-spin motion-reduce:animate-none')}
        />
        <div role="status" aria-live="polite">
          <p className="text-base font-bold text-slate-950">
            {reading ? (
              '성적표를 읽고 있어요'
            ) : isDragActive ? (
              '여기에 놓으세요'
            ) : (
              <>
                성적표 엑셀 파일을 <span className="pointer-coarse:hidden">끌어다 놓으세요</span>
                <span className="pointer-fine:hidden">골라 주세요</span>
              </>
            )}
          </p>
          {reading && <p className="text-muted-foreground mt-1 text-sm break-all">{reading}</p>}
        </div>
        <Button type="button" size="lg" onClick={open} disabled={reading !== null}>
          파일 선택
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}

export function TranscriptGuide() {
  return (
    <section aria-labelledby="transcript-guide">
      <h2 id="transcript-guide" className="text-base font-bold text-slate-950">
        성적표 받는 법
      </h2>
      <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm leading-6 text-slate-700 marker:text-slate-500">
        <li>
          <a
            href="https://zeus.gist.ac.kr"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-700 underline underline-offset-4"
          >
            ZEUS
          </a>
          에 로그인해요.
        </li>
        <li>왼쪽 메뉴에서 성적, 개인성적조회를 차례로 눌러요.</li>
        <li>화면 위쪽의 Report card(KOR)을 눌러 엑셀 파일을 받아요.</li>
      </ol>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-blue-700 underline-offset-4 hover:underline">화면으로 보기</summary>
        <div className="mt-3 space-y-3">
          <img
            src="/images/explainPic2.png"
            alt="ZEUS 성적 메뉴 안의 개인성적조회 위치"
            loading="lazy"
            className="w-full rounded-lg border border-slate-200"
          />
          <img
            src="/images/explainPic3.png"
            alt="개인성적조회 화면 위쪽의 Report card(KOR) 버튼"
            loading="lazy"
            className="w-full rounded-lg border border-slate-200"
          />
        </div>
      </details>
    </section>
  );
}
