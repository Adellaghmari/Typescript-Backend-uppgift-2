import { useState } from 'react';
import { api } from '../api/client';

interface BookingFormProps {
  propertyId: number;
  onBookingCreated?: () => void;
}

export default function BookingForm({ propertyId, onBookingCreated }: BookingFormProps) {
  const [checkInDate, setCheckInDate] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setLoading(true);

    try {
      await api.createBooking({
        propertyId,
        checkInDate,
        checkOutDate,
      });
      setSuccess(true);
      setCheckInDate('');
      setCheckOutDate('');
      if (onBookingCreated) {
        onBookingCreated();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunde inte skapa bokning');
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <form onSubmit={handleSubmit}>
      {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}
      {success && (
        <div style={{ color: 'green', marginBottom: '10px' }}>
          Bokning skapad framgångsrikt!
        </div>
      )}
      <div style={{ marginBottom: '15px' }}>
        <label>
          Check-in datum:
          <input
            type="date"
            value={checkInDate}
            onChange={(e) => setCheckInDate(e.target.value)}
            required
            min={today}
            style={{ width: '100%', padding: '8px', marginTop: '5px' }}
          />
        </label>
      </div>
      <div style={{ marginBottom: '15px' }}>
        <label>
          Check-out datum:
          <input
            type="date"
            value={checkOutDate}
            onChange={(e) => setCheckOutDate(e.target.value)}
            required
            min={checkInDate || today}
            style={{ width: '100%', padding: '8px', marginTop: '5px' }}
          />
        </label>
      </div>
      <button
        type="submit"
        disabled={loading}
        style={{
          width: '100%',
          padding: '10px',
          backgroundColor: '#28a745',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: loading ? 'not-allowed' : 'pointer',
        }}
      >
        {loading ? 'Skapar bokning...' : 'Boka'}
      </button>
    </form>
  );
}

