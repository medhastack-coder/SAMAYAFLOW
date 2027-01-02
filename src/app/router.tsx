import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { MODULES } from '@/modules/registry';
import { useModules } from '@/modules/use-modules';
import type { ModuleDefinition, Portal } from '@/modules/types';
import { PageSkeleton } from '@/components/query-state';
import { FullScreenLoader, NoAccess, RequirePortal, RequireSignIn } from './guards';

const MarketingLayout = lazy(() => import('@/layouts/marketing-layout'));
const AuthLayout = lazy(() => import('@/layouts/auth-layout'));
const BusinessLayout = lazy(() => import('@/layouts/business-layout'));
const StaffLayout = lazy(() => import('@/layouts/staff-layout'));
const AdminLayout = lazy(() => import('@/layouts/admin-layout'));

const LandingPage = lazy(() => import('@/features/marketing/pages/landing-page'));
const LoginPage = lazy(() => import('@/features/auth/pages/login-page'));
const TwoFactorPage = lazy(() => import('@/features/auth/pages/two-factor-page'));
const RegisterPage = lazy(() => import('@/features/auth/pages/register-page'));
const ForgotPasswordPage = lazy(() => import('@/features/auth/pages/forgot-password-page'));
const CreateWorkspacePage = lazy(() => import('@/features/auth/pages/create-workspace-page'));
const ResetPasswordPage = lazy(() => import('@/features/auth/pages/reset-password-page'));
const InvitePage = lazy(() => import('@/features/auth/pages/invite-page'));
const SecurityPage = lazy(() => import('@/features/account/pages/security-page'));
const VerifyEmailPage = lazy(() => import('@/features/auth/pages/verify-email-page'));
const BookingPage = lazy(() => import('@/features/booking/pages/booking-page'));
const ManagePage = lazy(() => import('@/features/booking/pages/manage-page'));
const PortalLayout = lazy(() => import('@/features/customer-portal/components/portal-layout'));
const PortalHome = lazy(() => import('@/features/customer-portal/pages/home-page'));
const PortalAppointments = lazy(() => import('@/features/customer-portal/pages/appointments-page'));
const PortalPackages = lazy(() => import('@/features/customer-portal/pages/packages-page'));
const PortalPayments = lazy(() => import('@/features/customer-portal/pages/payments-page'));
const PortalFiles = lazy(() => import('@/features/customer-portal/pages/files-page'));
const PortalProfile = lazy(() => import('@/features/customer-portal/pages/profile-page'));
const NotFoundPage = lazy(() => import('@/features/marketing/pages/not-found-page'));

const page = (C: LazyExoticComponent<ComponentType>) => (
  <Suspense fallback={<FullScreenLoader />}>
    <C />
  </Suspense>
);

/** Renders a module only if the session grants its permission. */
function ModuleRoute({ module }: { module: ModuleDefinition }) {
  const allowed = useModules(module.portal).some((m) => m === module);
  if (!allowed) return <NoAccess />;
  const C = module.component;
  return (
    <Suspense fallback={<PageSkeleton />}>
      <C />
    </Suspense>
  );
}

/** Portal index: go to the first module this user can open. */
function PortalIndex({ portal }: { portal: Portal }) {
  const first = useModules(portal)[0];
  return first ? <Navigate to={first.id} replace /> : <NoAccess />;
}

function portalRoutes(portal: Portal, Layout: LazyExoticComponent<ComponentType>, path: string): RouteObject {
  return {
    path,
    element: <RequirePortal portal={portal}>{page(Layout)}</RequirePortal>,
    children: [
      { index: true, element: <PortalIndex portal={portal} /> },
      ...MODULES.filter((m) => m.portal === portal).map((m) => ({ path: m.id, element: <ModuleRoute module={m} /> })),
    ],
  };
}

export const router = createBrowserRouter([
  { element: page(MarketingLayout), children: [{ path: '/', element: <LandingPage /> }] },
  {
    element: page(AuthLayout),
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/login/verify', element: <TwoFactorPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
      { path: '/verify-email', element: <VerifyEmailPage /> },
      { path: '/welcome', element: <CreateWorkspacePage /> },
      { path: '/invite', element: <InvitePage /> },
    ],
  },
  { path: '/account/security', element: <RequireSignIn>{page(SecurityPage)}</RequireSignIn> },
  { path: '/book', element: <Navigate to="/book/aura-wellness" replace /> },
  { path: '/book/:slug', element: page(BookingPage) },
  { path: '/manage', element: page(ManagePage) },
  {
    path: '/portal',
    element: page(PortalLayout),
    children: [
      { index: true, element: <PortalHome /> },
      { path: 'appointments', element: <PortalAppointments /> },
      { path: 'packages', element: <PortalPackages /> },
      { path: 'payments', element: <PortalPayments /> },
      { path: 'files', element: <PortalFiles /> },
      { path: 'profile', element: <PortalProfile /> },
    ],
  },
  portalRoutes('business', BusinessLayout, '/app'),
  portalRoutes('staff', StaffLayout, '/staff'),
  portalRoutes('admin', AdminLayout, '/admin'),
  { path: '*', element: page(NotFoundPage) },
]);
