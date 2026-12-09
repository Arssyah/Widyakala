export interface PublicTenantInfo {
  code: string;
  name: string;
  levelCode: string;
  primaryColor: string;
  logoUrl: string | null;
}

export function useTenant() {
  const config = useRuntimeConfig();
  const requestFetch = useRequestFetch();

  const tenant = useState<PublicTenantInfo>('tenant:info', () => ({
    code: 'default',
    name: config.public.schoolName || 'Portal Sekolah',
    levelCode: 'SD',
    primaryColor: config.public.primaryColor || '#1d4ed8',
    logoUrl: null,
  }));

  async function fetchTenant(): Promise<void> {
    try {
      const data = await requestFetch<PublicTenantInfo>('/api/v1/tenant');
      if (data?.name) {
        tenant.value = data;
      }
    } catch {
      // Fall back to runtimeConfig values if API is temporarily unavailable.
    }
  }

  return {
    tenant: readonly(tenant),
    fetchTenant,
  };
}
