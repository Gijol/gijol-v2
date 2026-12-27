import Link from 'next/link';
import { Button } from '@components/ui/button';

export default function UploadEmptyState() {
  return (
    <div>
      <p>성적표를 올리면 여기에 보여요.</p>
      <Button asChild size="lg" className="mt-6">
        <Link href="/dashboard/graduation/upload">성적표 올리기</Link>
      </Button>
    </div>
  );
}
