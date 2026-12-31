import { useState } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider.js';
import { updateMe } from '../api/me.js';
import { changePassword } from '../api/auth.js';
import { ApiError } from '../api/client.js';
import { applyServerErrors } from '../lib/apply-server-errors.js';
import { PageHeader } from '../components/common/PageHeader.js';
import { AddressAutocomplete } from '../components/address/AddressAutocomplete.js';
import { DurationSelect } from '../components/common/DurationSelect.js';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import { cn } from '../lib/cn.js';

const TABS = ['profile', 'preferences', 'security', 'app'] as const;

export function SettingsPage() {
  const { user, refetchUser, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]>('profile');

  if (!user) return null;

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <PageHeader title="Settings" />
      <Tabs.Root value={tab} onValueChange={(v) => setTab(v as (typeof TABS)[number])} className="mt-4">
        <Tabs.List className="mb-4 flex gap-1 rounded-full bg-slate-100 p-1">
          {TABS.map((t) => (
            <Tabs.Trigger
              key={t}
              value={t}
              className={cn('flex-1 rounded-full py-1.5 text-sm font-medium capitalize', tab === t && 'bg-white text-navy shadow-sm')}
            >
              {t}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="profile">
          <ProfileForm />
        </Tabs.Content>
        <Tabs.Content value="preferences">
          <PreferencesForm />
        </Tabs.Content>
        <Tabs.Content value="security">
          <SecuritySection onLogout={() => logout().then(() => navigate('/login'))} />
        </Tabs.Content>
        <Tabs.Content value="app" className="space-y-3">
          <Button variant="secondary" className="w-full" asChild>
            <Link to="/install">Install TourPulse on your phone</Link>
          </Button>
          <Button variant="secondary" className="w-full" asChild>
            <Link to="/demo">Watch the demo again</Link>
          </Button>
          <p className="text-center text-sm text-text-secondary">TourPulse AI v1.0.0</p>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );

  function ProfileForm() {
    const [formError, setFormError] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);
    const { register, handleSubmit, setError, formState } = useForm({
      defaultValues: { fullName: user!.fullName, phone: user!.phone ?? '', brokerageName: user!.brokerageName ?? '' },
    });
    const onSubmit = handleSubmit(async (data) => {
      setFormError(null);
      setSaved(false);
      try {
        await updateMe(data);
        await refetchUser();
        setSaved(true);
      } catch (err) {
        const message = applyServerErrors(err, setError);
        if (message) setFormError(message);
      }
    });
    return (
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <Label htmlFor="fullName">Name</Label>
          <Input id="fullName" {...register('fullName')} />
          {formState.errors.fullName && <p className="mt-1 text-sm text-danger">{formState.errors.fullName.message}</p>}
        </div>
        <div>
          <Label htmlFor="phone">
            Phone{' '}
            <span className="text-xs font-normal text-text-secondary">(optional)</span>
          </Label>
          <Input id="phone" type="tel" placeholder="+1 (555) 000-0000" {...register('phone')} />
          {formState.errors.phone && <p className="mt-1 text-sm text-danger">{formState.errors.phone.message}</p>}
        </div>
        <div>
          <Label htmlFor="brokerageName">Brokerage</Label>
          <Input id="brokerageName" {...register('brokerageName')} />
          {formState.errors.brokerageName && <p className="mt-1 text-sm text-danger">{formState.errors.brokerageName.message}</p>}
        </div>
        <div>
          <Label>Email</Label>
          <Input value={user!.email} readOnly disabled />
        </div>
        {formError && <p className="text-sm text-danger">{formError}</p>}
        {saved && !formError && <p className="text-sm text-emerald-600">Changes saved.</p>}
        <Button type="submit" disabled={formState.isSubmitting}>
          Save
        </Button>
      </form>
    );
  }

  function PreferencesForm() {
    const { register, handleSubmit, setValue, watch, formState } = useForm({
      defaultValues: {
        bufferMinutes: user!.preferences.bufferMinutes,
        defaultShowingMinutes: user!.preferences.defaultShowingMinutes,
        returnToStartDefault: user!.preferences.returnToStartDefault,
        navApp: user!.preferences.navApp,
        mileageRateCents: user!.preferences.mileageRateCents != null ? user!.preferences.mileageRateCents / 100 : '',
      },
    });
    const onSubmit = handleSubmit(async (data) => {
      await updateMe({
        preferences: {
          workingHours: user!.preferences.workingHours,
          bufferMinutes: data.bufferMinutes,
          defaultShowingMinutes: data.defaultShowingMinutes,
          startLocation: undefined,
          returnToStartDefault: data.returnToStartDefault,
          navApp: data.navApp,
          mileageRateCents: data.mileageRateCents === '' ? null : Math.round(Number(data.mileageRateCents) * 100),
        },
      });
      await refetchUser();
    });

    return (
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <Label>Start location</Label>
          <AddressAutocomplete
            initialDisplayText={user!.preferences.startLocation?.formattedAddress}
            onSelect={({ placeId, sessionToken }) =>
              updateMe({ preferences: { ...user!.preferences, startLocation: { placeId, sessionToken } } }).then(refetchUser)
            }
          />
        </div>
        <div>
          <Label>Buffer between showings</Label>
          <DurationSelect value={watch('bufferMinutes')} onChange={(v) => setValue('bufferMinutes', v)} options={[0, 10, 15, 20, 30]} />
        </div>
        <div>
          <Label>Standard showing duration</Label>
          <DurationSelect
            value={watch('defaultShowingMinutes')}
            onChange={(v) => setValue('defaultShowingMinutes', v)}
            options={[15, 20, 30, 45, 60]}
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-text">
          <input type="checkbox" {...register('returnToStartDefault')} />
          Return to start by default
        </label>
        <div>
          <Label htmlFor="mileageRateCents">Rate per mile ($)</Label>
          <Input id="mileageRateCents" type="number" step="0.01" {...register('mileageRateCents')} />
        </div>
        <Button type="submit" disabled={formState.isSubmitting}>
          Save
        </Button>
      </form>
    );
  }
}

function SecuritySection({ onLogout }: { onLogout: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const { register, handleSubmit, reset } = useForm({ defaultValues: { currentPassword: '', newPassword: '' } });

  const onSubmit = handleSubmit(async (data) => {
    setError(null);
    setDone(false);
    try {
      await changePassword(data.currentPassword, data.newPassword);
      setDone(true);
      reset();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    }
  });

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <Label htmlFor="currentPassword">Current password</Label>
          <Input id="currentPassword" type="password" {...register('currentPassword')} />
        </div>
        <div>
          <Label htmlFor="newPassword">New password</Label>
          <Input id="newPassword" type="password" {...register('newPassword')} />
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        {done && <p className="text-sm text-emerald">Password updated.</p>}
        <Button type="submit">Update password</Button>
      </form>
      <Button variant="secondary" className="w-full" onClick={onLogout}>
        Log out
      </Button>
    </div>
  );
}
