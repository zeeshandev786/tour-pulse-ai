import { createBrowserRouter } from 'react-router';
import { AuthLayout } from './layouts/AuthLayout.js';
import { RedirectIfAuthed, RequireAuth, RequireOnboarding } from './auth/guards.js';

export const router = createBrowserRouter([
  // Public marketing pages (no auth required)
  {
    path: '/',
    lazy: async () => ({ Component: (await import('./pages/LandingPage.js')).LandingPage }),
  },
  {
    path: '/elite-kit',
    lazy: async () => ({ Component: (await import('./pages/EliteKitPage.js')).EliteKitPage }),
  },
  {
    element: <AuthLayout />,
    children: [
      {
        element: <RedirectIfAuthed />,
        children: [
          { path: '/login', lazy: async () => ({ Component: (await import('./pages/auth/LoginPage.js')).LoginPage }) },
          { path: '/register', lazy: async () => ({ Component: (await import('./pages/auth/RegisterPage.js')).RegisterPage }) },
          {
            path: '/forgot-password',
            lazy: async () => ({ Component: (await import('./pages/auth/ForgotPasswordPage.js')).ForgotPasswordPage }),
          },
          {
            path: '/reset-password',
            lazy: async () => ({ Component: (await import('./pages/auth/ResetPasswordPage.js')).ResetPasswordPage }),
          },
        ],
      },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      { path: '/onboarding', lazy: async () => ({ Component: (await import('./pages/OnboardingPage.js')).OnboardingPage }) },
      { path: '/demo', lazy: async () => ({ Component: (await import('./pages/DemoTourPage.js')).DemoTourPage }) },
      {
        element: <RequireOnboarding />,
        children: [
          {
            lazy: async () => ({ Component: (await import('./layouts/AppLayout.js')).AppLayout }),
            children: [
              { path: '/today', lazy: async () => ({ Component: (await import('./pages/TodayPage.js')).TodayPage }) },
              { path: '/schedule', lazy: async () => ({ Component: (await import('./pages/SchedulePage.js')).SchedulePage }) },
              {
                path: '/tours/new',
                lazy: async () => ({ Component: (await import('./pages/TourBuilderPage.js')).TourBuilderPage }),
              },
              {
                path: '/tours/:id',
                lazy: async () => ({ Component: (await import('./pages/TourDetailPage.js')).TourDetailPage }),
              },
              {
                path: '/tours/:id/edit',
                lazy: async () => ({ Component: (await import('./pages/TourBuilderPage.js')).TourBuilderPage }),
              },
              {
                path: '/properties',
                lazy: async () => ({ Component: (await import('./pages/PropertiesPage.js')).PropertiesPage }),
              },
              {
                path: '/properties/new',
                lazy: async () => ({ Component: (await import('./pages/PropertyDetailPage.js')).PropertyDetailPage }),
              },
              {
                path: '/properties/:id',
                lazy: async () => ({ Component: (await import('./pages/PropertyDetailPage.js')).PropertyDetailPage }),
              },
              { path: '/stats', lazy: async () => ({ Component: (await import('./pages/StatsPage.js')).StatsPage }) },
              { path: '/mileage', lazy: async () => ({ Component: (await import('./pages/MileagePage.js')).MileagePage }) },
              { path: '/settings', lazy: async () => ({ Component: (await import('./pages/SettingsPage.js')).SettingsPage }) },
            ],
          },
        ],
      },
    ],
  },
  { path: '/install', lazy: async () => ({ Component: (await import('./pages/InstallHelpPage.js')).InstallHelpPage }) },
  { path: '*', lazy: async () => ({ Component: (await import('./pages/NotFoundPage.js')).NotFoundPage }) },
]);
