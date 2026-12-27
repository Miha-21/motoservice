import { Link } from 'react-router';
import { createMotorcycle } from '../api/client';
import { MotorcycleForm } from '../components/MotorcycleForm';

export function NewMotorcyclePage() {
  return (
    <>
      <p className="back">
        <Link to="/">← Moji motocikli</Link>
      </p>
      <h1>Nov motocikel</h1>
      <MotorcycleForm save={createMotorcycle} submitLabel="Dodaj motocikel" />
    </>
  );
}
