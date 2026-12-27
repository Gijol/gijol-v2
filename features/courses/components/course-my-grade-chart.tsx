import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@components/ui/chart';
import type { CourseListWithPeriod } from '@utils/status';

const chartConfig: ChartConfig = { grade: { label: '평점', color: 'var(--primary)' } };

export default function CourseMyGradeChart({ data }: { data: CourseListWithPeriod[] }) {
  const terms = data
    .filter((term) => term.grade > 0)
    .map((term) => ({
      period: `${term.year}년 ${term.semester_str}`,
      shortPeriod: `${String(term.year).slice(-2)}-${term.semester_str?.charAt(0)}`,
      grade: term.grade,
    }));
  // 점 하나로는 흐름이 보이지 않는다.
  if (terms.length < 2) return null;

  return (
    <ChartContainer config={chartConfig} role="img" aria-label="학기별 평점 추세" className="aspect-auto h-56 w-full">
      <LineChart accessibilityLayer data={terms} margin={{ top: 8, left: 0, right: 12 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="shortPeriod" axisLine={false} tickLine={false} fontSize={13} tickMargin={10} />
        <YAxis axisLine={false} tickLine={false} fontSize={13} width={28} domain={[0, 4.5]} ticks={[0, 1.5, 3, 4.5]} />
        <ChartTooltip
          cursor={{ stroke: 'var(--input)' }}
          content={<ChartTooltipContent labelFormatter={(_, payload) => payload?.[0]?.payload?.period} />}
        />
        <Line
          type="linear"
          dataKey="grade"
          stroke="var(--color-grade)"
          strokeWidth={2.5}
          dot={{ r: 4, fill: 'var(--color-grade)', strokeWidth: 0 }}
          activeDot={{ r: 5 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  );
}
