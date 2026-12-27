'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@components/ui/dialog';
import { Button } from '@components/ui/button';
import {
  AcademicProgramFields,
  toProgramPayload,
  type AcademicPrograms,
} from '@components/dashboard/academic-program-fields';
import { useGraduationStore } from '../../lib/stores/useGraduationStore';
import { gradStatusFetchFn } from '@utils/graduation/grad-status-helper';
import { useToast } from '@components/ui/use-toast';

interface UserInfoEditDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode;
}

export function UserInfoEditDialog({ open: controlledOpen, onOpenChange, trigger }: UserInfoEditDialogProps = {}) {
  const { toast } = useToast();
  const {
    parsed,
    userMajor,
    userMinors,
    minorDeclarationTerms,
    doubleMajors,
    advancedMajor,
    entryYear,
    updateAcademicContext,
  } = useGraduationStore();
  const [internalOpen, setInternalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const [programs, setPrograms] = useState<AcademicPrograms | null>(null);

  // 바깥에서 open 값만 바꿔 여는 경우에도 저장된 학적 정보로 다시 채운다.
  useEffect(() => {
    if (!open) return setPrograms(null);
    setPrograms({
      entryYear: entryYear ?? 2020,
      major: userMajor,
      minors: userMinors ?? [],
      doubleMajors: doubleMajors ?? [],
      advancedMajor: advancedMajor ?? false,
      terms: minorDeclarationTerms ?? {},
    });
    // 열릴 때의 값만 필요하다. 저장 중 store가 바뀌어도 입력을 덮어쓰지 않는다.
  }, [open]);

  const handleSave = async () => {
    if (!parsed || !programs) return;
    setSaving(true);

    try {
      const takenCourses = useGraduationStore.getState().takenCourses;

      if (!takenCourses || takenCourses.length === 0) {
        toast({
          title: '성적표를 먼저 올려 주세요',
          variant: 'destructive',
        });
        return;
      }

      const context = { entryYear: programs.entryYear, userMajor: programs.major, ...toProgramPayload(programs) };

      const grad = await gradStatusFetchFn({ takenCourses, ...context });

      updateAcademicContext({ gradStatus: grad, ...context });

      toast({
        title: '바뀐 정보로 다시 계산했어요',
      });

      setOpen(false);
    } catch (e) {
      console.error(e);
      toast({
        title: '저장하지 못했어요',
        description: '입력한 내용은 그대로 있어요. 잠시 후 다시 눌러 주세요.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger ?? <Button variant="outline">학적 정보 고치기</Button>}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>학적 정보 고치기</DialogTitle>
        </DialogHeader>
        {programs && (
          <div className="py-2">
            <AcademicProgramFields value={programs} onChange={setPrograms} idPrefix="edit" portalled={false} />
          </div>
        )}
        <DialogFooter>
          <Button type="submit" onClick={handleSave} disabled={saving || !programs || programs.entryYear < 2018}>
            {saving ? '저장하는 중' : '저장'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
