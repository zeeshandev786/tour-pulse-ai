import { useState, type ReactNode } from 'react';
import { useForm, type UseFormRegister, type UseFormWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router';
import { propertyCreateSchema, propertyUpdateSchema, type PropertyCreateInput, type PropertyUpdateInput } from '@tourpulse/shared';
import { createProperty, updateProperty } from '../../api/properties.js';
import { ApiError } from '../../api/client.js';
import type { PropertyDTO } from '../../api/types.js';
import { AddressAutocomplete } from '../address/AddressAutocomplete.js';
import { PickerMap } from '../map/PickerMap.js';
import { Button } from '../ui/button.js';
import { Input } from '../ui/input.js';
import { Label } from '../ui/label.js';

type CommonFields = { label?: string; mlsNumber?: string; lockboxCode?: string; gateCode?: string; showingInstructions?: string };

function SharedFields({
  register,
  watch,
  showLockbox,
  setShowLockbox,
  showGate,
  setShowGate,
}: {
  register: UseFormRegister<CommonFields>;
  watch: UseFormWatch<CommonFields>;
  showLockbox: boolean;
  setShowLockbox: (v: boolean) => void;
  showGate: boolean;
  setShowGate: (v: boolean) => void;
}): ReactNode {
  const instructions = watch('showingInstructions') ?? '';
  return (
    <>
      <div>
        <Label htmlFor="label">Label</Label>
        <Input id="label" placeholder="e.g. Blue house on Oak" {...register('label')} />
      </div>
      <div>
        <Label htmlFor="mlsNumber">MLS #</Label>
        <Input id="mlsNumber" {...register('mlsNumber')} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="lockboxCode">Lockbox code</Label>
          <div className="relative">
            <Input id="lockboxCode" type={showLockbox ? 'text' : 'password'} {...register('lockboxCode')} />
            <button
              type="button"
              onClick={() => setShowLockbox(!showLockbox)}
              className="absolute inset-y-0 right-3 text-sm text-text-secondary"
            >
              {showLockbox ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>
        <div>
          <Label htmlFor="gateCode">Gate code</Label>
          <div className="relative">
            <Input id="gateCode" type={showGate ? 'text' : 'password'} {...register('gateCode')} />
            <button
              type="button"
              onClick={() => setShowGate(!showGate)}
              className="absolute inset-y-0 right-3 text-sm text-text-secondary"
            >
              {showGate ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>
      </div>
      <div>
        <Label htmlFor="showingInstructions">Showing instructions</Label>
        <textarea
          id="showingInstructions"
          maxLength={2000}
          rows={3}
          className="w-full rounded-[var(--radius-field)] border border-slate-300 p-3 text-[15px]"
          {...register('showingInstructions')}
        />
        <p className="mt-1 text-right text-xs text-text-secondary">{instructions.length}/2000</p>
      </div>
      <fieldset className="space-y-3 rounded-[var(--radius-card)] border border-slate-200 p-3">
        <legend className="px-1 text-sm font-medium text-text">Listing agent</legend>
        <Input placeholder="Name" {...register('listingAgent.name' as 'label')} />
        <Input placeholder="Phone" type="tel" {...register('listingAgent.phone' as 'label')} />
        <Input placeholder="Email" type="email" {...register('listingAgent.email' as 'label')} />
        <Input placeholder="Brokerage" {...register('listingAgent.brokerage' as 'label')} />
      </fieldset>
    </>
  );
}

function CreatePropertyForm({ onSaved }: { onSaved: (property: PropertyDTO) => void }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [duplicateId, setDuplicateId] = useState<string | null>(null);
  const [showLockbox, setShowLockbox] = useState(false);
  const [showGate, setShowGate] = useState(false);
  const [place, setPlace] = useState<{ placeId?: string; text?: string }>({});

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm<PropertyCreateInput>({ resolver: zodResolver(propertyCreateSchema) });

  const onSubmit = handleSubmit(async (data) => {
    setFormError(null);
    setDuplicateId(null);
    try {
      onSaved(await createProperty(data));
    } catch (err) {
      if (err instanceof ApiError && err.code === 'PROPERTY_DUPLICATE') {
        setDuplicateId((err.details as { existingId: string }).existingId);
        return;
      }
      setFormError(err instanceof ApiError ? err.message : 'Something went wrong.');
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div>
        <Label>Address</Label>
        <AddressAutocomplete
          text={place.text}
          onSelect={({ placeId, sessionToken }) => {
            setValue('location', { placeId, sessionToken });
            setPlace({ placeId });
          }}
        />
        <PickerMap
          placeId={place.placeId}
          onPick={({ placeId, address }) => {
            setValue('location', { placeId });
            setPlace({ placeId, text: address });
          }}
        />
        {duplicateId && (
          <p className="mt-1 text-sm text-danger">
            You already saved this address.{' '}
            <Link to={`/properties/${duplicateId}`} className="underline">
              Open it
            </Link>
          </p>
        )}
      </div>
      <SharedFields
        register={register as unknown as UseFormRegister<CommonFields>}
        watch={watch as unknown as UseFormWatch<CommonFields>}
        showLockbox={showLockbox}
        setShowLockbox={setShowLockbox}
        showGate={showGate}
        setShowGate={setShowGate}
      />
      {formError && <p className="text-sm text-danger">{formError}</p>}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        Save
      </Button>
    </form>
  );
}

function EditPropertyForm({ initial, onSaved }: { initial: PropertyDTO; onSaved: (property: PropertyDTO) => void }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [showLockbox, setShowLockbox] = useState(false);
  const [showGate, setShowGate] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { isSubmitting },
  } = useForm<PropertyUpdateInput>({
    resolver: zodResolver(propertyUpdateSchema),
    defaultValues: {
      label: initial.label ?? undefined,
      mlsNumber: initial.mlsNumber ?? undefined,
      showingInstructions: initial.showingInstructions ?? undefined,
      listingAgent: initial.listingAgent
        ? {
            name: initial.listingAgent.name ?? undefined,
            phone: initial.listingAgent.phone ?? undefined,
            email: initial.listingAgent.email ?? undefined,
            brokerage: initial.listingAgent.brokerage ?? undefined,
          }
        : undefined,
    },
  });

  const onSubmit = handleSubmit(async (data) => {
    setFormError(null);
    try {
      onSaved(await updateProperty(initial.id, data));
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Something went wrong.');
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <p className="text-sm text-text">{initial.location.formattedAddress}</p>
      <SharedFields
        register={register as unknown as UseFormRegister<CommonFields>}
        watch={watch as unknown as UseFormWatch<CommonFields>}
        showLockbox={showLockbox}
        setShowLockbox={setShowLockbox}
        showGate={showGate}
        setShowGate={setShowGate}
      />
      {formError && <p className="text-sm text-danger">{formError}</p>}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        Save
      </Button>
    </form>
  );
}

export function PropertyForm({ initial, onSaved }: { initial?: PropertyDTO; onSaved: (property: PropertyDTO) => void }) {
  return initial ? <EditPropertyForm initial={initial} onSaved={onSaved} /> : <CreatePropertyForm onSaved={onSaved} />;
}
