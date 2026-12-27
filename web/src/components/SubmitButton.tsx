import type { ReactNode } from 'react';
import { ErrorMessage } from './ErrorMessage';
import { Loading } from './Loading';

interface Props {
  mutation: { isPending: boolean; isError: boolean; error: unknown };
  children: ReactNode;
}

/** Gumb za oddajo obrazca z napako in stanjem shranjevanja. */
export function SubmitButton({ mutation, children }: Props) {
  return (
    <>
      {mutation.isError && <ErrorMessage error={mutation.error} />}
      <button type="submit" className="primary" disabled={mutation.isPending}>
        {children}
      </button>
      {mutation.isPending && <Loading />}
    </>
  );
}
