import React, { memo } from 'react';
import { Handle, Position, type NodeProps } from 'reactflow';
import { cn } from '@/lib/utils';
import type { CourseNodeData } from './types';

function CourseNode({ data, selected }: NodeProps<CourseNodeData>) {
  return (
    <div
      className={cn(
        'bg-background w-52 rounded-lg border px-3 py-2.5 transition-colors',
        selected ? 'border-primary bg-accent' : 'border-input',
      )}
    >
      <Handle type="target" position={Position.Left} className="bg-primary! size-2.5!" />
      <p className="text-muted-foreground text-xs">
        {data.courseCode}, {data.credits}학점
      </p>
      <p className="mt-0.5 line-clamp-2 leading-snug font-bold">{data.label}</p>
      <Handle type="source" position={Position.Right} className="bg-primary! size-2.5!" />
    </div>
  );
}

export default memo(CourseNode);
