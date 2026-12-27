import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router';

/** Osveži vse podatke o motociklih (seznam, števec, roke, zgodovino) in odpre pot. */
export function useRefreshAndOpen() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return async (path: string) => {
    await queryClient.invalidateQueries({
      queryKey: ['motorcycles'],
      refetchType: 'all',
    });
    await navigate(path, { replace: true });
  };
}

/** Shrani obrazec in odpre pot, ki jo vrne `target`. */
export function useSaveForm<T>(
  save: (form: FormData) => Promise<T>,
  target: (result: T) => string,
) {
  const refreshAndOpen = useRefreshAndOpen();
  const mutation = useMutation({
    mutationFn: async (form: FormData) => save(form),
    onSuccess: (result) => refreshAndOpen(target(result)),
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    mutation.mutate(new FormData(event.currentTarget));
  };
  return { mutation, onSubmit };
}
