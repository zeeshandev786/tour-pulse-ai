import type { ReactNode } from 'react';
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import type { TourDTO } from '../../api/types.js';
import { StopCard } from './StopCard.js';

function SortableItem({ id, children }: { id: string; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }}
      className="flex items-start gap-1"
    >
      <button type="button" {...attributes} {...listeners} className="mt-4 shrink-0 touch-none text-text-secondary" aria-label="Drag to reorder">
        <GripVertical size={18} />
      </button>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function SortableStopList({ tour, onReorder }: { tour: TourDTO; onReorder: (stopIds: string[]) => void }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const ids = tour.stops.map((s) => s.id);
    onReorder(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={tour.stops.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {tour.stops.map((stop, i) => (
            <SortableItem key={stop.id} id={stop.id}>
              <StopCard tour={tour} stop={stop} index={i} />
            </SortableItem>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
