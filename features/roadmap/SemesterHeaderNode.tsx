import React, { memo } from 'react';
import type { NodeProps } from 'reactflow';

function SemesterHeaderNode({ data }: NodeProps<{ label: string; width: number }>) {
  return (
    <div
      className="border-foreground pointer-events-none border-b-2 pb-2 text-lg font-bold"
      style={{ width: data.width }}
    >
      {data.label}
    </div>
  );
}

export default memo(SemesterHeaderNode);
