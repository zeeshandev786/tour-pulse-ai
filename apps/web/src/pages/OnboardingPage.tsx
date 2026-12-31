import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router';
import { onboardingInputSchema, type OnboardingInput } from '@tourpulse/shared';
import { useAuth } from '../auth/AuthProvider.js';
import { completeOnboarding } from '../api/me.js';
import { AddressAutocomplete } from '../components/address/AddressAutocomplete.js';
import { DurationSelect } from '../components/common/DurationSelect.js';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import { cn } from '../lib/cn.js';

const STEPS = ['About you', 'Your workday', 'Where you start'] as const;
const DAY_LABELS = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 7, label: 'Sun' },
];

export function OnboardingPage() {
  const { user, refetchUser } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  const {
    register,
    handleSubmit,
    control,
    trigger,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingInput>({
    resolver: zodResolver(onboardingInputSchema),
    defaultValues: {
      fullName: user?.fullName ?? '',
      phone: user?.phone ?? undefined,
      brokerageName: user?.brokerageName ?? undefined,
      timezone: user?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
      preferences: {
        workingHours: { days: [1, 2, 3, 4, 5, 6], start: '09:00', end: '18:00' },
        bufferMinutes: 15,
        defaultShowingMinutes: 30,
        startLocation: null,
        returnToStartDefault: true,
        navApp: 'google',
        mileageRateCents: null,
      },
    },
  });

  const days = watch('preferences.workingHours.days');

  async function goNext() {
    const fieldsByStep = [
      ['fullName', 'phone'] as const,
      ['preferences.workingHours', 'preferences.bufferMinutes', 'preferences.defaultShowingMinutes'] as const,
      [] as const,
    ];
    const valid = await trigger(fieldsByStep[step]);
    if (valid) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  const onFinish = handleSubmit(
    async (data) => {
      await completeOnboarding(data);
      await refetchUser();
      navigate('/demo');
    },
    (validationErrors) => {
      // Surface hidden validation errors so the button is never silently broken
      console.error('Onboarding validation failed:', JSON.stringify(validationErrors, null, 2));
    },
  );

  function toggleDay(day: number) {
    const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort();
    setValue('preferences.workingHours.days', next);
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="mb-6 flex gap-1.5">
        {STEPS.map((label, i) => (
          <div key={label} className={cn('h-1.5 flex-1 rounded-full', i <= step ? 'bg-route' : 'bg-slate-200')} />
        ))}
      </div>
      <h1 className="mb-6 text-2xl font-semibold text-navy">{STEPS[step]}</h1>

      <form onSubmit={onFinish} className="space-y-5" noValidate>
        {step === 0 && (
          <>
            <div>
              <Label htmlFor="fullName">Full name</Label>
              <Input id="fullName" {...register('fullName')} />
              {errors.fullName && <p className="mt-1 text-sm text-danger">{errors.fullName.message}</p>}
            </div>
            <div>
              <Label htmlFor="phone">
                Mobile phone{' '}
                <span className="text-xs font-normal text-text-secondary">(optional)</span>
              </Label>
              <Input id="phone" type="tel" placeholder="+1 (555) 000-0000" {...register('phone')} />
              {errors.phone && <p className="mt-1 text-sm text-danger">{errors.phone.message}</p>}
            </div>
            <div>
              <Label htmlFor="brokerageName">Brokerage name</Label>
              <Input id="brokerageName" {...register('brokerageName')} />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div>
              <Label>Working days</Label>
              <div className="flex flex-wrap gap-2">
                {DAY_LABELS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => toggleDay(value)}
                    className={cn(
                      'h-9 rounded-full border px-3 text-sm font-medium',
                      days.includes(value) ? 'border-route bg-route text-white' : 'border-slate-300 text-text-secondary',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-3">
              <div className="flex-1">
                <Label htmlFor="start">Start time</Label>
                <Input id="start" type="time" {...register('preferences.workingHours.start')} />
              </div>
              <div className="flex-1">
                <Label htmlFor="end">End time</Label>
                <Input id="end" type="time" {...register('preferences.workingHours.end')} />
              </div>
            </div>
            <div>
              <Label>Buffer between showings</Label>
              <Controller
                control={control}
                name="preferences.bufferMinutes"
                render={({ field }) => <DurationSelect value={field.value} onChange={field.onChange} options={[0, 10, 15, 20, 30]} />}
              />
            </div>
            <div>
              <Label>Standard showing duration</Label>
              <Controller
                control={control}
                name="preferences.defaultShowingMinutes"
                render={({ field }) => (
                  <DurationSelect value={field.value} onChange={field.onChange} options={[15, 20, 30, 45, 60]} />
                )}
              />
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <Label>Office or home address</Label>
              <AddressAutocomplete
                onSelect={({ placeId, sessionToken }) => setValue('preferences.startLocation', { placeId, sessionToken })}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-text">
              <input type="checkbox" {...register('preferences.returnToStartDefault')} />
              Return here after tours
            </label>
            <div>
              <Label htmlFor="timezone">Timezone</Label>
              <Input id="timezone" {...register('timezone')} readOnly />
              {errors.timezone && <p className="mt-1 text-sm text-danger">{errors.timezone.message}</p>}
            </div>
            {errors.phone && <p className="text-sm text-danger">{errors.phone.message}</p>}
            {errors.fullName && <p className="text-sm text-danger">{errors.fullName.message}</p>}
          </>
        )}

        <div className="flex justify-between pt-2">
          {step > 0 ? (
            <Button type="button" variant="secondary" onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          ) : (
            <span />
          )}
          {step < STEPS.length - 1 ? (
            <Button type="button" onClick={goNext}>
              Next
            </Button>
          ) : (
            <Button type="submit" disabled={isSubmitting}>
              Finish
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
