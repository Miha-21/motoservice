import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router';

/**
 * Shrani obrazec, osveži vse podatke o motociklih (seznam, stanje števca, roke,
 * zgodovino) in odpre pot, ki jo vrne `target`.
 */
export function useSaveForm<T>(
  save: (form: FormData) => Promise<T>,
  target: (result: T) => string,
) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (form: FormData) => save(form),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({
        queryKey: ['motorcycles'],
        refetchType: 'all',
      });
      await navigate(target(result), { replace: true });
    },
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    mutation.mutate(new FormData(event.currentTarget));
  };
  return { mutation, onSubmit };
}
