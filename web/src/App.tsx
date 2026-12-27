import {
  QueryClient,
  QueryClientProvider,
  type QueryClientConfig,
} from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { ApiError } from './api/client';
import { subscribeToSession } from './api/session';
import { RequireAuth } from './auth/RequireAuth';
import { EditMotorcyclePage } from './pages/EditMotorcyclePage';
import { LoginPage } from './pages/LoginPage';
import { MotorcycleDetailPage } from './pages/MotorcycleDetailPage';
import { MotorcyclesPage } from './pages/MotorcyclesPage';
import { NewMotorcyclePage } from './pages/NewMotorcyclePage';
import { NewReadingPage } from './pages/NewReadingPage';
import { NewServicePage } from './pages/NewServicePage';
import { RegisterPage } from './pages/RegisterPage';

const queryConfig: QueryClientConfig = {
  defaultOptions: {
    queries: {
      // Ponovi samo ob izpadu omrežja ali strežnika, ne ob 4xx.
      retry: (failures, error) =>
        failures < 2 &&
        error instanceof ApiError &&
        (error.status === 0 || error.status >= 500),
    },
  },
};

export function App() {
  const [queryClient] = useState(() => new QueryClient(queryConfig));
  // Podatki enega uporabnika ne smejo ostati vidni drugemu.
  useEffect(() => subscribeToSession(() => queryClient.clear()), [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <Routes>
        <Route path="/prijava" element={<LoginPage />} />
        <Route path="/registracija" element={<RegisterPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/" element={<MotorcyclesPage />} />
          <Route path="/motocikli/nov" element={<NewMotorcyclePage />} />
          <Route path="/motocikli/:id/uredi" element={<EditMotorcyclePage />} />
          <Route path="/motocikli/:id/stevec" element={<NewReadingPage />} />
          <Route path="/motocikli/:id" element={<MotorcycleDetailPage />} />
          <Route
            path="/motocikli/:id/nov-servis"
            element={<NewServicePage />}
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </QueryClientProvider>
  );
}
