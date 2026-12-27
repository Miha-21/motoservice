import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { disablePush, enablePush, getPushState } from '../lib/push';
import { ErrorMessage } from './ErrorMessage';

/** Vklop obvestil o rokih. Kjer niso na voljo, ne pokaže ničesar. */
export function ReminderSettings() {
  const queryClient = useQueryClient();
  const state = useQuery({ queryKey: ['push'], queryFn: getPushState });
  const toggle = useMutation({
    mutationFn: () => (state.data === 'on' ? disablePush() : enablePush()),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['push'] }),
  });

  if (!state.data || state.data === 'unavailable') return null;
  return (
    <section aria-labelledby="reminders">
      <h2 id="reminders">Opomniki</h2>
      {state.data === 'blocked' ? (
        <p>
          Obvestila so v brskalniku blokirana. Dovoli jih v nastavitvah te
          strani.
        </p>
      ) : (
        <>
          <p>
            {state.data === 'on'
              ? 'Na tej napravi dobiš obvestilo, ko se bliža rok za servis.'
              : 'Obvestimo te lahko, ko se bliža rok za servis.'}
          </p>
          {toggle.isError && <ErrorMessage error={toggle.error} />}
          <div className="actions">
            <button
              type="button"
              disabled={toggle.isPending}
              onClick={() => toggle.mutate()}
            >
              {state.data === 'on' ? 'Izklopi opomnike' : 'Vklopi opomnike'}
            </button>
          </div>
          {/* Brskalnik se prvič prijavlja pri svojem ponudniku obvestil. */}
          {toggle.isPending && state.data === 'off' && (
            <p role="status">Vklapljam, to lahko traja do ene minute …</p>
          )}
        </>
      )}
    </section>
  );
}
