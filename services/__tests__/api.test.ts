/** Carrega services/api do zero com o EXPO_PUBLIC_API_URL informado. */
function loadApiUrl(envValue: string | undefined): string {
  const original = process.env.EXPO_PUBLIC_API_URL;
  if (envValue === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = envValue;

  let url = '';
  jest.isolateModules(() => {
    // isolateModules recarrega o módulo só com require síncrono
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    url = (require('../api') as typeof import('../api')).API_URL;
  });

  if (original === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = original;
  return url;
}

describe('API_URL', () => {
  it('should use EXPO_PUBLIC_API_URL from the .env', () => {
    expect(loadApiUrl('http://192.168.0.10:3000')).toBe('http://192.168.0.10:3000');
  });

  it('should fall back to the Android emulator address when the variable is missing', () => {
    expect(loadApiUrl(undefined)).toBe('http://10.0.2.2:3000');
  });

  it('should fall back when the variable is empty', () => {
    expect(loadApiUrl('')).toBe('http://10.0.2.2:3000');
  });

  it('should use the same address in release builds (no hardcoded production URL)', () => {
    const globals = globalThis as { __DEV__?: boolean };
    const wasDev = globals.__DEV__;
    globals.__DEV__ = false;
    try {
      expect(loadApiUrl('http://192.168.0.10:3000')).toBe('http://192.168.0.10:3000');
    } finally {
      globals.__DEV__ = wasDev;
    }
  });
});
