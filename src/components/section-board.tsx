"use client";
import {
  SortableContext,
  useSortable,
  horizontalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { ReactNode } from "react";
type Section = { id: string; name: string; position: number };
function Column({
  section,
  ids,
  children,
}: {
  section: Section;
  ids: string[];
  children: ReactNode;
}) {
  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `section:${section.id}`,
    data: { section, sectionIds: ids },
  });
  return (
    <section
      ref={setNodeRef}
      className="board-col"
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.35 : 1,
      }}
    >
      <header className="board-head">
        <h2
          {...attributes}
          {...listeners}
          aria-label={`Move section ${section.name}`}
          style={{ cursor: "grab" }}
        >
          {section.name}
        </h2>
      </header>
      {children}
    </section>
  );
}
export function SectionBoard({
  sections,
  render,
}: {
  sections: Section[];
  render: (section: Section) => ReactNode;
}) {
  const sorted = [...sections].sort((a, b) => a.position - b.position);
  const ids = sorted.map((s) => s.id);
  return (
    <SortableContext
      items={ids.map((id) => `section:${id}`)}
      strategy={horizontalListSortingStrategy}
    >
      <div className="board">
        {sorted.map((s) => (
          <Column key={s.id} section={s} ids={ids}>
            {render(s)}
          </Column>
        ))}
      </div>
    </SortableContext>
  );
}
