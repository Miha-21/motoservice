import { ApiError } from '../api/client';

interface Props {
  error: unknown;
  onRetry?: () => void;
}

export function ErrorMessage({ error, onRetry }: Props) {
  const messages =
    error instanceof ApiError ? error.messages : ['Prišlo je do napake.'];
  return (
    <div role="alert" className="error">
      {messages.map((message) => (
        <p key={message}>{message}</p>
      ))}
      {onRetry && (
        <button type="button" onClick={onRetry}>
          Poskusi znova
        </button>
      )}
    </div>
  );
}
