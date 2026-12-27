import { useMemo } from 'react';
import { useGraduationStore } from '@/lib/stores/useGraduationStore';
import { useGraduationPlanStore } from '@/lib/stores/graduation-plan.store';
import { isEarnedCreditCourse } from '@utils/course/credits';
import { buildPastTerms, countRegularTerms } from './past-terms';
import { buildNeeds, isRepeatable, layoutPlan, openRequirementCodes } from './plan';
import { useCourseNames } from './use-course-names';

export function useGraduationPlan() {
  const { parsed, takenCourses, gradStatus, userMajor, entryYear } = useGraduationStore();
  const picks = useGraduationPlanStore((state) => state.picks);

  // 학번과 다른 입학년도를 넣었으면 판정과 같은 해를 쓴다.
  const past = useMemo(() => buildPastTerms(parsed, entryYear ?? undefined), [parsed, entryYear]);

  const takenCodes = useMemo(
    () =>
      new Set(
        takenCourses
          .filter((course) => isEarnedCreditCourse(course) && !isRepeatable(course.courseCode))
          .map((course) => course.courseCode.trim().toUpperCase()),
      ),
    [takenCourses],
  );

  const openCodes = useMemo(() => openRequirementCodes(gradStatus?.fineGrainedRequirements), [gradStatus]);
  const knownCourses = useCourseNames(openCodes);

  const plan = useMemo(() => {
    if (!gradStatus) return null;
    const totalCredits = gradStatus.totalCredits;
    return layoutPlan({
      needs: buildNeeds({
        requirements: gradStatus.fineGrainedRequirements ?? [],
        totalCredits,
        majorCode: userMajor,
        knownCourses,
      }),
      picks,
      totalCredits,
      finishedTerms: countRegularTerms(past),
      takenCodes,
    });
  }, [gradStatus, picks, past, takenCodes, userMajor, knownCourses]);

  return { plan, past, takenCodes };
}
