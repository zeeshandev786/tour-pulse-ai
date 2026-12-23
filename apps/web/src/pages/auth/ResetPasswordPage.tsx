import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import { passwordSchema } from '@tourpulse/shared';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { resetPassword } from '../../api/auth.js';
import { ApiError } from '../../api/client.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { Label } from '../../components/ui/label.js';
import { en } from '../../i18n/en.js';

const t = en.auth.resetPassword;

const formSchema = z
  .object({ password: passwordSchema, confirmPassword: passwordSchema })
  .refine((data) => data.password === data.confirmPassword, { message: t.mismatch, path: ['confirmPassword'] });
type FormInput = z.infer<typeof formSchema>;

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormInput>({ resolver: zodResolver(formSchema) });

  const onSubmit = handleSubmit(async (data) => {
    setFormError(null);
    try {
      await resetPassword(token, data.password);
      setDone(true);
    } catch (err) {
      setFormError(err instanceof ApiError ? 'This reset link is invalid or has expired.' : 'Something went wrong.');
    }
  });

  if (done) {
    return (
      <div className="mx-auto w-full max-w-sm text-center">
        <p className="text-text">{t.success}</p>
        <Link to="/login" className="mt-4 inline-block text-route">
          {t.goToLogin}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <h1 className="mb-6 text-2xl font-semibold text-navy">{t.title}</h1>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="password">{t.password}</Label>
          <Input id="password" type="password" autoComplete="new-password" {...register('password')} />
          {errors.password && <p className="mt-1 text-sm text-danger">{errors.password.message}</p>}
        </div>
        <div>
          <Label htmlFor="confirmPassword">{t.confirmPassword}</Label>
          <Input id="confirmPassword" type="password" autoComplete="new-password" {...register('confirmPassword')} />
          {errors.confirmPassword && <p className="mt-1 text-sm text-danger">{errors.confirmPassword.message}</p>}
        </div>
        {formError && <p className="text-sm text-danger">{formError}</p>}
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {t.submit}
        </Button>
      </form>
    </div>
  );
}
