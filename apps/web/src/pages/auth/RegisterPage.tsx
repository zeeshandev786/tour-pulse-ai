import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router';
import { registerSchema, type RegisterInput } from '@tourpulse/shared';
import { useAuth } from '../../auth/AuthProvider.js';
import { applyServerErrors } from '../../lib/apply-server-errors.js';
import { ApiError } from '../../api/client.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { Label } from '../../components/ui/label.js';
import { en } from '../../i18n/en.js';

const t = en.auth.register;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);
  const [emailTaken, setEmailTaken] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone },
  });

  const onSubmit = handleSubmit(async (data) => {
    setFormError(null);
    setEmailTaken(false);
    try {
      await registerUser(data);
      navigate('/onboarding');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'EMAIL_TAKEN') {
        setEmailTaken(true);
        return;
      }
      const message = applyServerErrors(err, setError);
      if (message) setFormError(message);
    }
  });

  return (
    <div className="mx-auto w-full max-w-sm">
      <h1 className="mb-6 text-2xl font-semibold text-navy">{t.title}</h1>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <input type="hidden" {...register('timezone')} />
        {errors.timezone && <p className="text-sm text-danger">Timezone error: {errors.timezone.message} — please refresh the page and try again.</p>}
        <div>
          <Label htmlFor="fullName">{t.fullName}</Label>
          <Input id="fullName" autoComplete="name" {...register('fullName')} />
          {errors.fullName && <p className="mt-1 text-sm text-danger">{errors.fullName.message}</p>}
        </div>
        <div>
          <Label htmlFor="email">{t.email}</Label>
          <Input id="email" type="email" autoComplete="email" {...register('email')} />
          {errors.email && <p className="mt-1 text-sm text-danger">{errors.email.message}</p>}
          {emailTaken && (
            <p className="mt-1 text-sm text-danger">
              {t.emailTaken}{' '}
              <Link to="/login" className="underline">
                {t.logInInstead}
              </Link>
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="password">{t.password}</Label>
          <div className="relative">
            <Input id="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" {...register('password')} />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute inset-y-0 right-3 text-sm text-text-secondary"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          <p className="mt-1 text-sm text-text-secondary">{t.passwordHint}</p>
          {errors.password && <p className="mt-1 text-sm text-danger">{errors.password.message}</p>}
        </div>
        {formError && <p className="text-sm text-danger">{formError}</p>}
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {t.submit}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-text-secondary">
        {t.haveAccount}{' '}
        <Link to="/login" className="font-medium text-route">
          {t.logIn}
        </Link>
      </p>
    </div>
  );
}
