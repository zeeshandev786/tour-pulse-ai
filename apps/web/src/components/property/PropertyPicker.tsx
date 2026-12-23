import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as Dialog from '@radix-ui/react-dialog';
import { listProperties } from '../../api/properties.js';
import { queryKeys } from '../../api/query-keys.js';
import type { PropertyDTO, PropertySummaryDTO } from '../../api/types.js';
import { Button } from '../ui/button.js';
import { Input } from '../ui/input.js';
import { PropertyForm } from './PropertyForm.js';

export function PropertyPicker({ onPick, disabled }: { onPick: (property: PropertySummaryDTO | PropertyDTO) => void; disabled?: boolean }) {
  const [q, setQ] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const { data } = useQuery({
    queryKey: queryKeys.properties({ q }),
    queryFn: () => listProperties({ q }),
    enabled: q.length >= 2,
  });

  return (
    <div>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your properties…" disabled={disabled} />
      {data && data.items.length > 0 && (
        <ul className="mt-1 rounded-[var(--radius-field)] border border-slate-200 bg-white">
          {data.items.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
                onClick={() => {
                  onPick(p);
                  setQ('');
                }}
              >
                {p.label || p.location.formattedAddress}
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog.Root open={addOpen} onOpenChange={setAddOpen}>
        <Dialog.Trigger asChild>
          <Button type="button" variant="ghost" size="sm" className="mt-1" disabled={disabled}>
            + Add new property
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/40" />
          <Dialog.Content className="fixed inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl">
            <Dialog.Title className="mb-4 text-lg font-semibold text-navy">Add property</Dialog.Title>
            <PropertyForm
              onSaved={(property) => {
                onPick(property);
                setAddOpen(false);
              }}
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
