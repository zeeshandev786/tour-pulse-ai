import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createClient, listClients } from '../../api/clients.js';
import { queryKeys } from '../../api/query-keys.js';
import type { ClientDTO } from '../../api/types.js';
import { Button } from '../ui/button.js';
import { Input } from '../ui/input.js';

export function ClientPicker({ value, onChange }: { value: ClientDTO | null; onChange: (client: ClientDTO | null) => void }) {
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const queryClient = useQueryClient();

  const { data } = useQuery({ queryKey: queryKeys.clients(q), queryFn: () => listClients(q), enabled: q.length >= 2 });

  const createMutation = useMutation({
    mutationFn: () => createClient({ fullName: newName }),
    onSuccess: (client) => {
      onChange(client);
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      setAdding(false);
      setNewName('');
    },
  });

  if (value) {
    return (
      <div className="flex items-center justify-between rounded-[var(--radius-field)] border border-slate-300 px-3 py-2.5">
        <span className="text-text">{value.fullName}</span>
        <button type="button" onClick={() => onChange(null)} className="text-sm text-route">
          Change
        </button>
      </div>
    );
  }

  if (adding) {
    return (
      <div className="flex gap-2">
        <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Client name" autoFocus />
        <Button type="button" onClick={() => createMutation.mutate()} disabled={!newName || createMutation.isPending}>
          Add
        </Button>
      </div>
    );
  }

  return (
    <div>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clients…" />
      {data && data.items.length > 0 && (
        <ul className="mt-1 rounded-[var(--radius-field)] border border-slate-200 bg-white">
          {data.items.map((c) => (
            <li key={c.id}>
              <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50" onClick={() => onChange(c)}>
                {c.fullName}
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={() => setAdding(true)} className="mt-1 text-sm text-route">
        + Add new client
      </button>
    </div>
  );
}
