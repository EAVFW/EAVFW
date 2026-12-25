import useSWR from 'swr';
import { useJsonFetcher } from '@eavfw/manifest';

/** @param address - Of a query that asks for the number of records. Null to ask for nothing. */
export function useCount(address: string | null) {
  const [, fetcher] = useJsonFetcher();
  const { data, error, isValidating, mutate } = useSWR<{ count?: number }>(address, {
    fetcher,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    keepPreviousData: true,
  });
  return { count: data?.count, error: error as unknown, isValidating, fetchAgain: mutate };
}
