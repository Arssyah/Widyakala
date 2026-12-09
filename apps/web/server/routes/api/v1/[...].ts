export default defineEventHandler((event) => {
  const { apiBaseUrl } = useRuntimeConfig(event);
  const base = apiBaseUrl.replace(/\/+$/, '');
  const target = `${base}${event.path}`;
  return proxyRequest(event, target);
});
