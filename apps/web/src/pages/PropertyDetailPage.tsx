import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router';
import { getProperty, archiveProperty, restoreProperty } from '../api/properties.js';
import { queryKeys } from '../api/query-keys.js';
import { PageHeader } from '../components/common/PageHeader.js';
import { PropertyForm } from '../components/property/PropertyForm.js';
import { CodeReveal } from '../components/property/CodeReveal.js';
import { Button } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';
import { formatPhoneDisplay } from '../lib/phone.js';

export function PropertyDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isNew = !id;
  const [editing, setEditing] = useState(isNew);

  const { data: property, isLoading } = useQuery({
    queryKey: queryKeys.property(id ?? ''),
    queryFn: () => getProperty(id!),
    enabled: !isNew,
  });

  const archiveMutation = useMutation({
    mutationFn: () => archiveProperty(id!),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.property(id!) }),
  });
  const restoreMutation = useMutation({
    mutationFn: () => restoreProperty(id!),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.property(id!) }),
  });

  if (!isNew && isLoading) return <p className="p-6 text-text-secondary">Loading…</p>;

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <PageHeader title={isNew ? 'Add property' : property?.label || 'Property'} />

      <Card className="mt-4">
        {editing || isNew ? (
          <PropertyForm
            initial={property ?? undefined}
            onSaved={(saved) => {
              setEditing(false);
              navigate(`/properties/${saved.id}`, { replace: true });
            }}
          />
        ) : (
          property && (
            <div className="space-y-3">
              <p className="text-text">{property.location.formattedAddress}</p>
              {property.mlsNumber && <p className="text-sm text-text-secondary">MLS # {property.mlsNumber}</p>}
              <div className="flex gap-2">
                <CodeReveal label="Lockbox" code={property.lockboxCode} />
                <CodeReveal label="Gate" code={property.gateCode} />
              </div>
              {property.showingInstructions && <p className="text-sm text-text">{property.showingInstructions}</p>}
              {property.listingAgent?.name && (
                <div className="text-sm text-text-secondary">
                  <p>{property.listingAgent.name}</p>
                  {property.listingAgent.brokerage && <p>{property.listingAgent.brokerage}</p>}
                  {property.listingAgent.phone && <p>{property.listingAgent.phone}</p>}
                </div>
              )}
              <div className="flex gap-2 pt-2">
                <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
                  Edit
                </Button>
                {property.archived ? (
                  <Button size="sm" variant="secondary" onClick={() => restoreMutation.mutate()}>
                    Restore
                  </Button>
                ) : (
                  <Button size="sm" variant="destructive" onClick={() => archiveMutation.mutate()}>
                    Archive
                  </Button>
                )}
              </div>
            </div>
          )
        )}
      </Card>
    </div>
  );
}
