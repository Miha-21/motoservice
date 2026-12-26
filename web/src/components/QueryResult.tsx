import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ApiError } from '../api/client';
import { ErrorMessage } from './ErrorMessage';
import { Loading } from './Loading';

interface Props<T> {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}

/** Čakanje, napaka ali podatki. Že naložene podatke ob napaki ohrani. */
export function QueryResult<T>({ query, children }: Props<T>) {
  if (query.data !== undefined) return children(query.data);
  if (query.isPending) return <Loading />;

  const notFound =
    query.error instanceof ApiError && query.error.status === 404;
  return (
    <ErrorMessage
      error={query.error}
      onRetry={notFound ? undefined : () => void query.refetch()}
    />
  );
}
