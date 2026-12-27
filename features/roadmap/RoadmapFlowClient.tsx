import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactFlow, { Background, Controls, MarkerType, ReactFlowProvider, useReactFlow, type Node } from 'reactflow';
import 'reactflow/dist/style.css';
import DynamicEdge from '@/features/roadmap/DynamicEdge';
import PresetCourseNode from '@/features/roadmap/PresetCourseNode';
import { useRoadmapContext } from '@/features/roadmap/RoadmapContext';
import SemesterHeaderNode from '@/features/roadmap/SemesterHeaderNode';
import type { RoadmapData } from '@/features/roadmap/types';
import { COLUMN_WIDTH, layoutRoadmap } from './layout';

const nodeTypes = { customCourseNode: PresetCourseNode, semesterHeader: SemesterHeaderNode };
const edgeTypes = { dynamic: DynamicEdge };
const VIEWS = ['1·2학년', '3·4학년', '전체'] as const;

function RoadmapFlow({ roadmapData }: { roadmapData: RoadmapData }) {
  const { fitView, setViewport } = useReactFlow();
  const { setHoveredNode } = useRoadmapContext();
  const wrapper = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<(typeof VIEWS)[number] | null>(VIEWS[0]);

  const { nodes, edges } = useMemo(
    () => ({
      nodes: layoutRoadmap(roadmapData.nodes, roadmapData.edges).map((node) => ({
        ...node,
        draggable: false,
        connectable: false,
        selectable: false,
        deletable: false,
      })),
      edges: roadmapData.edges.map((edge) => ({
        ...edge,
        type: 'dynamic',
        selectable: false,
        deletable: false,
        updatable: false,
        focusable: false,
        markerEnd: { type: MarkerType.ArrowClosed, width: 15, height: 15, color: '#8D98B0' },
        zIndex: 0,
      })),
    }),
    [roadmapData],
  );

  const show = useCallback(
    (next: (typeof VIEWS)[number], animate = true) => {
      setView(next);
      const duration = animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 0;
      if (next === '전체') {
        fitView({ padding: 0.06, duration });
        return;
      }
      // 한 번에 네 학기를 보여준다. 글자를 읽을 수 있는 크기를 지킨다.
      const width = wrapper.current?.clientWidth ?? 1200;
      const zoom = Math.min(1, Math.max(0.7, width / (COLUMN_WIDTH * 4 + 24)));
      setViewport({ x: next === VIEWS[0] ? 0 : -COLUMN_WIDTH * 4 * zoom, y: 0, zoom }, { duration });
    },
    [fitView, setViewport],
  );
  const start = useCallback(() => show(VIEWS[0], false), [show]);

  const onNodeMouseEnter = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      if (node.type === 'semesterHeader') return;
      const linked = edges.filter((edge) => edge.source === node.id || edge.target === node.id);
      setHoveredNode(
        node.id,
        linked.map((edge) => (edge.source === node.id ? edge.target : edge.source)),
        linked.map((edge) => edge.id),
      );
    },
    [edges, setHoveredNode],
  );
  const onNodeMouseLeave = useCallback(() => setHoveredNode(null), [setHoveredNode]);
  useEffect(() => onNodeMouseLeave, [onNodeMouseLeave]);

  return (
    <div ref={wrapper} className="relative h-full">
      <ReactFlow
        onInit={start}
        minZoom={0.2}
        maxZoom={1.5}
        nodes={nodes}
        edges={edges}
        onMoveStart={(event) => event && setView(null)}
        onNodeMouseEnter={onNodeMouseEnter}
        onNodeMouseLeave={onNodeMouseLeave}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        edgesFocusable={false}
        edgesUpdatable={false}
        deleteKeyCode={null}
        panOnDrag
        panOnScroll
        selectionOnDrag={false}
      >
        <Background gap={24} color="#D5DBE8" />
        <Controls showInteractive={false} showFitView={false} />
      </ReactFlow>
      <div
        role="group"
        aria-label="보이는 범위"
        className="border-border bg-background absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 rounded-lg border p-1"
      >
        {VIEWS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={view === item}
            onClick={() => show(item)}
            className="text-muted-foreground hover:text-foreground aria-pressed:bg-accent aria-pressed:text-primary h-11 rounded-md px-3 text-sm transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.97] aria-pressed:font-bold pointer-fine:h-9"
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function RoadmapFlowWithProvider(props: { roadmapData: RoadmapData }) {
  return (
    <ReactFlowProvider>
      <RoadmapFlow {...props} />
    </ReactFlowProvider>
  );
}
