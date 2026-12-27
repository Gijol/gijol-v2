import React, { memo } from 'react';
import { Handle, Position, useReactFlow, type NodeProps } from 'reactflow';
import { PenCheck } from '@/components/brand/pen';
import { useGraduationStore } from '@/lib/stores/useGraduationStore';
import type { CourseNodeData } from '@/lib/types/roadmap';
import { cn } from '@/lib/utils';
import { isRoadmapCourseCompleted } from './completion';
import { useRoadmapContext } from './RoadmapContext';

const handleStyle = 'size-1.5! min-h-0! min-w-0! border-0! bg-input!';

function PresetCourseNode({ id, data }: NodeProps<CourseNodeData>) {
  const { setSelectedCourse, setSheetOpen, isNodeHighlighted, highlightState, setHoveredNode } = useRoadmapContext();
  const { getEdges } = useReactFlow();
  const takenCourses = useGraduationStore((state) => state.takenCourses);
  const completed = isRoadmapCourseCompleted(data, takenCourses);
  const highlighted = isNodeHighlighted(id);
  const dimmed = highlightState.hoveredNodeId !== null && !highlighted;

  const focusConnections = () => {
    const linked = getEdges().filter((edge) => edge.source === id || edge.target === id);
    setHoveredNode(
      id,
      linked.map((edge) => (edge.source === id ? edge.target : edge.source)),
      linked.map((edge) => edge.id),
    );
  };

  const className = cn(
    'bg-background flex size-full flex-col rounded-lg border px-3 py-2.5 text-left transition-[border-color,opacity] duration-150',
    highlighted ? 'border-primary' : 'border-input',
    dimmed && 'opacity-30',
  );
  const content = (
    <>
      <span className="text-muted-foreground flex items-center justify-between text-xs">
        <span>
          {data.category}, {data.credits}학점
        </span>
        {completed && <PenCheck label="들은 과목" className="-my-1 size-5" />}
      </span>
      <span className="mt-0.5 line-clamp-2 leading-snug font-bold">{data.label}</span>
    </>
  );

  return (
    <>
      <Handle isConnectable={false} type="target" position={Position.Left} className={handleStyle} />
      {data.catalog ? (
        <button
          type="button"
          // 마우스로 창을 닫고 돌아왔을 때는 나머지를 흐리게 하지 않는다.
          onFocus={(event) => event.currentTarget.matches(':focus-visible') && focusConnections()}
          onBlur={() => setHoveredNode(null)}
          onClick={() => {
            setSelectedCourse(data);
            setSheetOpen(true);
          }}
          className={cn(className, 'nopan hover:border-primary cursor-pointer')}
        >
          {content}
        </button>
      ) : (
        <div className={className}>{content}</div>
      )}
      <Handle isConnectable={false} type="source" position={Position.Right} className={handleStyle} />
    </>
  );
}

export default memo(PresetCourseNode);
