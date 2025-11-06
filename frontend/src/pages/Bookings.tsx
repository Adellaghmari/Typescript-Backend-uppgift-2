import { useState, useEffect } from 'react';
import { api } from '../api/client';
import { Booking } from '../types';
import { useAuth } from '../context/AuthContext';

export default function Bookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      loadBookings();
    }
  }, [user]);

  const loadBookings = async () => {
    try {
      const data = await api.getBookings();
      setBookings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunde inte ladda bokningar');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Är du säker på att du vill radera denna bokning?')) {
      return;
    }

    try {
      await api.deleteBooking(id);
      loadBookings();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Kunde inte radera bokning');
    }
  };

  if (!user) {
    return (
      <div style={{ padding: '20px' }}>
        <p>Du måste vara inloggad för att se dina bokningar.</p>
      </div>
    );
  }

  if (loading) {
    return <div style={{ padding: '20px' }}>Laddar...</div>;
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>Mina bokningar</h1>
      {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}

      {bookings.length === 0 ? (
        <p>Inga bokningar hittades.</p>
      ) : (
        <div style={{ display: 'grid', gap: '20px' }}>
          {bookings.map((booking) => (
            <div
              key={booking.id}
              style={{
                border: '1px solid #ddd',
                borderRadius: '8px',
                padding: '15px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
              }}
            >
              <h3 style={{ marginTop: 0 }}>{booking.propertyName || `Property ${booking.propertyId}`}</h3>
              {booking.location && <p style={{ color: '#666' }}>{booking.location}</p>}
              <p>
                <strong>Check-in:</strong> {new Date(booking.checkInDate).toLocaleDateString('sv-SE')}
              </p>
              <p>
                <strong>Check-out:</strong> {new Date(booking.checkOutDate).toLocaleDateString('sv-SE')}
              </p>
              <p>
                <strong>Totalt pris:</strong> {booking.totalPrice} kr
              </p>
              <p style={{ fontSize: '14px', color: '#999' }}>
                Skapad: {new Date(booking.createdAt).toLocaleString('sv-SE')}
              </p>
              {user.isAdmin && booking.userName && (
                <p style={{ fontSize: '14px', color: '#999' }}>Bokad av: {booking.userName}</p>
              )}
              {(user.id === booking.userId || user.isAdmin) && (
                <button
                  onClick={() => handleDelete(booking.id)}
                  style={{
                    marginTop: '10px',
                    padding: '8px 16px',
                    backgroundColor: '#dc3545',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                  }}
                >
                  Radera bokning
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

