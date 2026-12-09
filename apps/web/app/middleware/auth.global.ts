export default defineNuxtRouteMiddleware(async (to) => {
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
    return navigateTo('/');
  }
});
