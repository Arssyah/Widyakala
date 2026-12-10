import { resolveDefaultHomePath } from '~/types/auth';

export default defineNuxtRouteMiddleware(async (to) => {
  // Halaman publik profil sekolah, PPDB, dan lowongan terbuka tanpa login
  if (to.path === '/school' || to.path.startsWith('/school/')) {
    return;
  }

  const { user, loaded, fetchMe } = useAuth();

  if (!loaded.value) {
    await fetchMe();
  }

  const current = user.value;

  if (!current) {
    if (to.path !== '/login') {
      return navigateTo('/login');
    }
    return;
  }

  if (current.mustChangePassword) {
    if (to.path !== '/change-password') {
      return navigateTo('/change-password');
    }
    return;
  }

  if (to.path === '/login' || to.path === '/change-password') {
    return navigateTo(resolveDefaultHomePath(current.roles));
  }

  const isAdminRoute = to.path === '/admin' || to.path.startsWith('/admin/');
  if (isAdminRoute && !current.roles.includes('admin')) {
    return navigateTo('/');
  }
});
