import {
  closeDbConnections,
  getDbConnection as getNativeDbConnection,
} from '../native';
import {
  getDbConnection,
  getLocalDbConnection,
  removeDbConnections,
} from './db-connection';

vi.mock('../native', () => ({
  getDbConnection: vi.fn(() => ({})),
  closeDbConnections: vi.fn(),
}));

vi.mock('./cache-directory', () => ({
  sharedDataDirectory: vi.fn(() => '/shared/workspace-data'),
  workspaceDataDirectoryForWorkspace: vi.fn(() => '/local/workspace-data'),
}));

vi.mock('./workspace-root', () => ({ workspaceRoot: '/workspace' }));

describe.each([
  ['getDbConnection', getDbConnection, '/shared/workspace-data'],
  ['getLocalDbConnection', getLocalDbConnection, '/local/workspace-data'],
] as const)('%s', (_name, getConnection, directory) => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('NX_DB_NAME', undefined);
  });

  afterEach(() => {
    removeDbConnections();
    vi.unstubAllEnvs();
  });

  it.each([undefined, ''])(
    'uses the machine default when NX_DB_NAME is %j',
    (value) => {
      vi.stubEnv('NX_DB_NAME', value);

      getConnection();

      expect(getNativeDbConnection).toHaveBeenCalledWith(directory, undefined);
    }
  );

  it('uses NX_DB_NAME when no explicit name is provided', () => {
    vi.stubEnv('NX_DB_NAME', 'ci');

    getConnection();

    expect(getNativeDbConnection).toHaveBeenCalledWith(directory, 'ci');
  });

  it('prefers an explicit name over NX_DB_NAME', () => {
    vi.stubEnv('NX_DB_NAME', 'ci');

    getConnection({ dbName: 'custom' });

    expect(getNativeDbConnection).toHaveBeenCalledWith(directory, 'custom');
  });

  it('closes every connection through the native cache', () => {
    removeDbConnections();

    expect(closeDbConnections).toHaveBeenCalledTimes(1);
  });

  it('keeps the name "default" distinct from the machine default', () => {
    getConnection();
    vi.stubEnv('NX_DB_NAME', 'default');
    getConnection();

    expect(getNativeDbConnection).toHaveBeenNthCalledWith(
      1,
      directory,
      undefined
    );
    expect(getNativeDbConnection).toHaveBeenLastCalledWith(
      directory,
      'default'
    );
  });
});
