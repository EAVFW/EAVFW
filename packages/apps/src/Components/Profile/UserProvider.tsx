import { useModelDrivenApp } from '../../useModelDrivenApp';
import { NotAuthorizedProfile, UserProfile } from './UserProfile';
import useSWR from 'swr';
import { getRecordSWR, jsonFetcher } from '@eavfw/manifest';
import { UserContext } from './UserContext';
import { PropsWithChildren, useEffect } from 'react';

const baseDelayMs = 50;
const DefaultLoader = () => <div>loading...</div>;
const notAuthorizedUser: NotAuthorizedProfile = { isAuthenticated: false };
function getProfile(entityKey?: string) {
  const app = useModelDrivenApp();

  const { data, error } = useSWR<UserProfile>(`${process.env.NEXT_PUBLIC_BASE_URL ?? ''}.auth/me`, {
    revalidateOnFocus: false,
    revalidateOnMount: true,
    revalidateOnReconnect: false,
    refreshWhenOffline: false,
    refreshWhenHidden: false,
    refreshInterval: 0,
    fetcher: jsonFetcher,
    onErrorRetry: (error, key, config, revalidate, { retryCount }) => {
      // Never retry on 404.

      if (error.status === 401) return;

      // Retry after 5 seconds.
      setTimeout(() => revalidate({ retryCount }), baseDelayMs * 2 ** retryCount);
    },
  });

  if (data && !Array.isArray(data.role)) {
    // One role comes as a text, and none is left out.
    data.role = data.role ? [data.role] : [];
  }

  const { record: userInfo } = getRecordSWR(
    entityKey ? app.getEntityFromKey(entityKey).collectionSchemaName : '',
    data?.sub!,
    '',
    entityKey && data ? true : false,
  );

  return {
    record: data ? data : notAuthorizedUser,
    isLoading: !error && !data && entityKey && !userInfo,
    isError: error,
  };
}

export const UserProvider = ({
  onLoaded,
  loadUserInfoEntityKey,
  children,
  authorize,
  onRenderLoading: Loader = DefaultLoader,
}: PropsWithChildren<{
  authorize?: boolean;
  onLoaded?: (profile: UserProfile) => void;
  onRenderLoading?: React.FC;
  loadUserInfoEntityKey?: string;
}>) => {
  const { record, isLoading, isError } = authorize
    ? getProfile(loadUserInfoEntityKey)
    : { record: notAuthorizedUser, isLoading: false, isError: false };

  useEffect(() => {
    if (onLoaded && record && record.isAuthenticated !== false) {
      onLoaded(record);
    }
  }, [record, onLoaded]);

  if (authorize) {
    if (!record || record.isAuthenticated === false) return <Loader />;
  }

  return <UserContext.Provider value={record}> {children} </UserContext.Provider>;
};
