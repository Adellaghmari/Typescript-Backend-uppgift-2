import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import { Property } from '../types';
import { useAuth } from '../context/AuthContext';
import BookingForm from '../components/BookingForm';

export default function PropertyDetail() {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    if (id) {
      loadProperty();
    }
  }, [id]);

  const loadProperty = async () => {
    try {
      const data = await api.getProperty(parseInt(id!));
      setProperty(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunde inte ladda property');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '20px' }}>Laddar...</div>;
  }

  if (error || !property) {
    return (
      <div style={{ padding: '20px' }}>
        <div style={{ color: 'red' }}>{error || 'Property hittades inte'}</div>
        <Link to="/properties">Tillbaka till properties</Link>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <Link to="/properties" style={{ marginBottom: '20px', display: 'inline-block' }}>
        ← Tillbaka
      </Link>
      <h1>{property.name}</h1>
      <p style={{ fontSize: '18px', color: '#666' }}>{property.location}</p>
      <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#007bff' }}>
        {property.pricePerNight} kr/natt
      </p>
      <p style={{ color: property.availability === 1 ? 'green' : 'red', marginBottom: '20px' }}>
        {property.availability === 1 ? 'Tillgänglig' : 'Inte tillgänglig'}
      </p>
      <div style={{ marginBottom: '20px' }}>
        <h2>Beskrivning</h2>
        <p>{property.description}</p>
      </div>
      {property.creatorName && (
        <p style={{ fontSize: '14px', color: '#999' }}>Skapad av: {property.creatorName}</p>
      )}

      {user && property.availability === 1 && (
        <div style={{ marginTop: '30px', border: '1px solid #ddd', padding: '20px', borderRadius: '8px' }}>
          <h2>Boka denna property</h2>
          <BookingForm propertyId={property.id} onBookingCreated={loadProperty} />
        </div>
      )}

      {!user && (
        <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#fff3cd', borderRadius: '4px' }}>
          <p>Du måste vara inloggad för att boka. <Link to="/login">Logga in</Link></p>
        </div>
      )}
    </div>
  );
}

