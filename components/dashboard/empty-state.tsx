import Link from 'next/link';
import { GradCap } from '@components/brand/pen';
import { Button } from '@components/ui/button';

export function EmptyState() {
  return (
    <section className="flex flex-col items-start py-10 md:items-center md:py-20 md:text-center">
      <GradCap className="w-28" />
      <h1 className="mt-6 text-3xl leading-snug font-bold">성적표를 올리면 남은 학점이 보여요</h1>
      <div className="mt-8 flex flex-wrap gap-2">
        <Button asChild size="lg">
          <Link href="/dashboard/graduation/upload">성적표 올리기</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/dashboard/graduation/requirements-guide">요건부터 보기</Link>
        </Button>
      </div>
    </section>
  );
}
