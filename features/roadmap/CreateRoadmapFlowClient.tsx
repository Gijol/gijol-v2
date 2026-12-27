import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import ReactFlow, {
  addEdge,
  Background,
  Controls,
  ReactFlowProvider,
  SelectionMode,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { ArrowLeft, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import type { RoadmapCourseCandidate } from '@/features/course-catalog/roadmap';
import CourseNode from '@/features/roadmap/CourseNode';
import { RoadmapSidebar } from '@/features/roadmap/RoadmapSidebar';
import type { CourseNodeData } from '@/features/roadmap/types';
import { useMediaQuery } from '@/lib/hooks/useMediaQuery';
import { loadRoadmap, newRoadmapId, saveRoadmap } from './saved-roadmaps';

const nodeTypes = { course: CourseNode };
const edgeOptions = { type: 'smoothstep', style: { stroke: '#1F46B4', strokeWidth: 1.5 } } as const;

function CreateRoadmapFlow() {
  const router = useRouter();
  const savedId = typeof router.query.saved === 'string' ? router.query.saved : null;
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const canvas = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();
  const [nodes, setNodes, onNodesChange] = useNodesState<CourseNodeData>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [name, setName] = useState('');
  const [listOpen, setListOpen] = useState(false);
  const [message, setMessage] = useState('');

  const openId = useRef<string | null>(null);
  useEffect(() => {
    // 방금 여기서 저장한 것이면 다시 불러와 화면을 움직이지 않는다.
    if (!savedId || savedId === openId.current) return;
    openId.current = savedId;
    const saved = loadRoadmap(savedId);
    if (!saved) return;
    setName(saved.name);
    setNodes(saved.nodes);
    setEdges(saved.edges);
    requestAnimationFrame(() => fitView({ padding: 0.2, maxZoom: 1 }));
  }, [fitView, savedId, setEdges, setNodes]);

  const handleSave = () => {
    const id = savedId ?? newRoadmapId();
    try {
      saveRoadmap({ id, name: name.trim() || '이름 없는 로드맵', timestamp: Date.now(), nodes, edges });
      setMessage('저장했어요');
    } catch {
      setMessage('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.');
      return;
    }
    if (!savedId) {
      openId.current = id;
      void router.replace({ pathname: router.pathname, query: { saved: id } }, undefined, { shallow: true });
    }
  };
  // 고친 뒤에는 '저장했어요'가 남아 있지 않게 한다.
  useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(() => setMessage(''), 4000);
    return () => window.clearTimeout(timeout);
  }, [message]);

  const place = useCallback(
    (course: RoadmapCourseCandidate, position: { x: number; y: number }) =>
      setNodes((current) =>
        current.concat({
          id: `node-${course.courseId}-${Date.now()}`,
          type: 'course',
          position,
          data: {
            label: course.displayTitleKo,
            credits: course.creditHours,
            courseCode: course.primaryCourseCode,
            category: '전공',
            status: 'AVAILABLE',
          },
        }),
      ),
    [setNodes],
  );

  const addToView = (course: RoadmapCourseCandidate) => {
    const box = canvas.current?.getBoundingClientRect();
    if (!box) return;
    // 누를 때마다 겹치지 않게 아래로, 다섯 개마다 옆줄로 놓는다.
    const column = Math.floor(nodes.length / 5) % 4;
    const row = nodes.length % 5;
    const origin = screenToFlowPosition({ x: box.left + 32, y: box.top + 32 });
    place(course, { x: origin.x + column * 250, y: origin.y + row * 100 });
  };

  const onConnect = useCallback(
    (connection: Connection | Edge) => setEdges((current) => addEdge(connection, current)),
    [setEdges],
  );

  return (
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 items-center gap-2 px-3 py-2 md:px-5 md:py-3">
        <Button variant="ghost" size="icon" aria-label="로드맵 목록으로" asChild>
          <Link href="/dashboard/roadmap">
            <ArrowLeft aria-hidden="true" />
          </Link>
        </Button>
        <Input
          aria-label="로드맵 이름"
          placeholder="로드맵 이름"
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="max-w-80 min-w-0 flex-1 font-bold"
        />
        <p role="status" className="text-muted-foreground ml-auto hidden text-sm sm:block">
          {message}
        </p>
        <Button onClick={handleSave} disabled={nodes.length === 0} className="max-sm:ml-auto">
          저장
        </Button>
      </header>
      <div className="border-border flex min-h-0 flex-1 border-t">
        {isDesktop && (
          <aside aria-label="과목 목록" className="border-border w-80 shrink-0 border-r px-4 pt-4">
            <RoadmapSidebar onAdd={addToView} />
          </aside>
        )}
        <div className="relative min-w-0 flex-1" ref={canvas}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
            }}
            onDrop={(event) => {
              event.preventDefault();
              const raw = event.dataTransfer.getData('application/reactflow/course');
              if (raw) place(JSON.parse(raw), screenToFlowPosition({ x: event.clientX, y: event.clientY }));
            }}
            nodeTypes={nodeTypes}
            defaultEdgeOptions={edgeOptions}
            deleteKeyCode={['Backspace', 'Delete']}
            selectionOnDrag={isDesktop}
            panOnDrag={isDesktop ? [1, 2] : true}
            panOnScroll
            selectionMode={SelectionMode.Partial}
          >
            <Background gap={24} color="#D5DBE8" />
            <Controls showInteractive={false} position={isDesktop ? 'bottom-left' : 'top-right'} />
          </ReactFlow>
          {nodes.length === 0 && (
            <p className="text-muted-foreground pointer-events-none absolute inset-0 flex items-center justify-center px-8 text-center">
              과목을 골라 놓고, 양옆 점을 이어 순서를 그려 보세요.
            </p>
          )}
          {!isDesktop && (
            <Button className="absolute inset-x-3 bottom-3 z-10" onClick={() => setListOpen(true)}>
              <Plus aria-hidden="true" />
              과목 놓기
            </Button>
          )}
          {nodes.some((node) => node.selected) && (
            <Button
              variant="outline"
              size="sm"
              className="absolute top-3 left-3 z-10"
              onClick={() => {
                const gone = new Set(nodes.filter((node) => node.selected).map((node) => node.id));
                setNodes((current) => current.filter((node) => !gone.has(node.id)));
                setEdges((current) => current.filter((edge) => !gone.has(edge.source) && !gone.has(edge.target)));
              }}
            >
              고른 과목 빼기
            </Button>
          )}
        </div>
      </div>
      {!isDesktop && (
        <Sheet open={listOpen} onOpenChange={setListOpen}>
          <SheetContent side="bottom" className="flex h-[80dvh] flex-col overflow-hidden" aria-describedby={undefined}>
            <SheetTitle>과목 놓기</SheetTitle>
            <div className="min-h-0 flex-1">
              <RoadmapSidebar
                onAdd={(course) => {
                  addToView(course);
                  setListOpen(false);
                }}
              />
            </div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}

export default function CreateRoadmapFlowWithProvider() {
  return (
    <ReactFlowProvider>
      <CreateRoadmapFlow />
    </ReactFlowProvider>
  );
}
