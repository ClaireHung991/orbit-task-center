"use client";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  pointerWithin,
  rectIntersection,
  type DragEndEvent,
  type CollisionDetection,
} from "@dnd-kit/core";
import { useState, type ReactNode } from "react";
import type { Task } from "@/domain/tasks";
export type TaskContext = {
  type: "daily" | "inbox" | "overdue" | "project_section";
  key: string;
};
type DropData = { context: TaskContext; task?: Task; nextId?: string | null };
const collisions: CollisionDetection = (args) => {
  const candidates = {
    ...args,
    droppableContainers: args.droppableContainers.filter((c) =>
      args.active.data.current?.section
        ? Boolean(c.data.current?.section)
        : Boolean(c.data.current?.context),
    ),
  };
  const hits = pointerWithin(candidates);
  const matches = hits.length ? hits : rectIntersection(candidates);
  return [...matches].sort(
    (a, b) =>
      Number(
        Boolean(
          args.droppableContainers.find((c) => c.id === b.id)?.data.current
            ?.task,
        ),
      ) -
      Number(
        Boolean(
          args.droppableContainers.find((c) => c.id === a.id)?.data.current
            ?.task,
        ),
      ),
  );
};
export function TaskDragProvider({
  children,
  onMove,
  onDragFinished,
  onSectionReorder,
}: {
  children: ReactNode;
  onMove: (task: Task, context: TaskContext, beforeId: string | null) => void;
  onDragFinished: () => void;
  onSectionReorder: (ids: string[]) => void;
}) {
  const [active, setActive] = useState<{ title: string } | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 220, tolerance: 5 },
    }),
    useSensor(KeyboardSensor),
  );
  function end(event: DragEndEvent) {
    setActive(null);
    onDragFinished();
    const section = event.active.data.current?.section;
    const targetSection = event.over?.data.current?.section;
    if (section && targetSection) {
      const ids = [...event.active.data.current!.sectionIds] as string[];
      const from = ids.indexOf(section.id),
        to = ids.indexOf(targetSection.id);
      if (from >= 0 && to >= 0 && from !== to) {
        ids.splice(from, 1);
        ids.splice(to, 0, section.id);
        onSectionReorder(ids);
      }
      return;
    }
    const source = event.active.data.current as DropData | undefined;
    const target = event.over?.data.current as DropData | undefined;
    if (!source?.task || !target || event.over?.id === event.active.id) return;
    const top = event.active.rect.current.translated?.top ?? 0;
    const after =
      target.task &&
      event.over &&
      top > event.over.rect.top + event.over.rect.height / 2;
    onMove(
      source.task,
      target.context,
      after ? target.nextId || null : target.task?.id || null,
    );
  }
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisions}
      autoScroll
      onDragStart={(e) =>
        setActive(
          e.active.data.current?.task ||
            (e.active.data.current?.section
              ? { title: e.active.data.current.section.name }
              : null),
        )
      }
      onDragEnd={end}
      onDragCancel={() => {
        setActive(null);
        onDragFinished();
      }}
    >
      <>{children}</>
      <DragOverlay dropAnimation={null}>
        {active && <div className="card drag-preview">{active.title}</div>}
      </DragOverlay>
    </DndContext>
  );
}
export function DragTask({
  task,
  context,
  nextId,
  disabled,
  children,
}: {
  task: Task;
  context: TaskContext;
  nextId: string | null;
  disabled: boolean;
  children: ReactNode;
}) {
  const id = `${context.type}:${context.key}:${task.id}`;
  const draggable = useDraggable({
    id,
    data: { task, context, nextId },
    disabled,
  });
  const droppable = useDroppable({
    id,
    data: { task, context, nextId },
    disabled,
  });
  return (
    <div
      ref={(node) => {
        draggable.setNodeRef(node);
        droppable.setNodeRef(node);
      }}
      {...draggable.attributes}
      {...draggable.listeners}
      role="group"
      aria-disabled={undefined}
      tabIndex={disabled ? -1 : 0}
      aria-label={`Move ${task.title}`}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget) draggable.listeners?.onKeyDown?.(e);
      }}
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).closest(".check,.row-actions")) return;
        draggable.listeners?.onMouseDown?.(e);
      }}
      onTouchStart={(e) => {
        if ((e.target as HTMLElement).closest(".check,.row-actions")) return;
        draggable.listeners?.onTouchStart?.(e);
      }}
      className={
        "drag-task " +
        (draggable.isDragging ? "is-dragging " : "") +
        (droppable.isOver ? "drop-target" : "")
      }
    >
      {children}
    </div>
  );
}
export function TaskDropZone({
  context,
  children,
}: {
  context: TaskContext;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `zone:${context.type}:${context.key}`,
    data: { context },
  });
  return (
    <div
      ref={setNodeRef}
      className={"task-drop-zone " + (isOver ? "drop-target" : "")}
    >
      {children}
    </div>
  );
}
