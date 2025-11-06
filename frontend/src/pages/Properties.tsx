import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { Property } from '../types';

export default function Properties() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [seeding, setSeeding] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    loadProperties();
  }, []);

  const loadProperties = async () => {
    try {
      const data = await api.getProperties();
      setProperties(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunde inte ladda properties');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Är du säker på att du vill radera denna property?')) {
      return;
    }

    try {
      await api.deleteProperty(id);
      loadProperties();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Kunde inte radera property');
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const response = await fetch('/api/seed', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      const data = await response.json();
      if (response.ok) {
        alert(`Exempeldata har lagts till! ${data.count} properties skapade.`);
        loadProperties();
      } else {
        alert(data.message || data.error || 'Kunde inte lägga till exempeldata');
      }
    } catch (err) {
      console.error('Seed error:', err);
      alert(`Kunde inte lägga till exempeldata: ${err instanceof Error ? err.message : 'Okänt fel'}`);
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '20px' }}>Laddar...</div>;
  }

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1>Properties</h1>
        {user && (
          <Link
            to="/properties/new"
            style={{
              padding: '10px 20px',
              backgroundColor: '#28a745',
              color: 'white',
              textDecoration: 'none',
              borderRadius: '4px',
            }}
          >
            Skapa ny property
          </Link>
        )}
      </div>

      {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}

      {properties.length === 0 ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '60px 20px',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
          marginTop: '20px'
        }}>
          <h2 style={{ color: '#666', marginBottom: '15px' }}>Inga properties hittades</h2>
          <p style={{ color: '#999', marginBottom: '30px' }}>
            Det finns inga properties i databasen ännu.
          </p>
          <button
            onClick={handleSeed}
            disabled={seeding}
            style={{
              padding: '12px 24px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: seeding ? 'not-allowed' : 'pointer',
              fontSize: '16px',
              fontWeight: 'bold',
            }}
          >
            {seeding ? 'Lägger till exempeldata...' : 'Lägg till exempeldata'}
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {properties.map((property) => (
            <div
              key={property.id}
              style={{
                border: '1px solid #e0e0e0',
                borderRadius: '12px',
                padding: '20px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                backgroundColor: 'white',
                transition: 'transform 0.2s, box-shadow 0.2s',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 6px 12px rgba(0,0,0,0.15)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
              }}
            >
              <h3 style={{ 
                marginTop: 0, 
                marginBottom: '10px',
                color: '#333',
                fontSize: '20px'
              }}>
                {property.name}
              </h3>
              <p style={{ 
                color: '#666', 
                margin: '8px 0',
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}>
                📍 {property.location}
              </p>
              <p style={{ 
                color: '#555',
                margin: '12px 0',
                lineHeight: '1.5',
                fontSize: '14px',
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}>
                {property.description}
              </p>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '15px',
                paddingTop: '15px',
                borderTop: '1px solid #eee'
              }}>
                <div>
                  <p style={{ 
                    fontSize: '24px', 
                    fontWeight: 'bold', 
                    color: '#007bff',
                    margin: 0
                  }}>
                    {property.pricePerNight} kr
                  </p>
                  <p style={{ 
                    fontSize: '12px', 
                    color: '#999',
                    margin: 0
                  }}>
                    per natt
                  </p>
                </div>
                <span style={{ 
                  padding: '6px 12px',
                  backgroundColor: property.availability === 1 ? '#d4edda' : '#f8d7da',
                  color: property.availability === 1 ? '#155724' : '#721c24',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: 'bold'
                }}>
                  {property.availability === 1 ? '✓ Tillgänglig' : '✗ Inte tillgänglig'}
                </span>
              </div>
              {property.creatorName && (
                <p style={{ fontSize: '14px', color: '#999' }}>Av: {property.creatorName}</p>
              )}
              <div style={{ marginTop: '15px', display: 'flex', gap: '10px' }}>
                <Link
                  to={`/properties/${property.id}`}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#007bff',
                    color: 'white',
                    textDecoration: 'none',
                    borderRadius: '4px',
                    fontSize: '14px',
                  }}
                >
                  Visa
                </Link>
                {user && (user.id === property.userId || user.isAdmin) && (
                  <>
                    <Link
                      to={`/properties/${property.id}/edit`}
                      style={{
                        padding: '8px 16px',
                        backgroundColor: '#ffc107',
                        color: 'black',
                        textDecoration: 'none',
                        borderRadius: '4px',
                        fontSize: '14px',
                      }}
                    >
                      Redigera
                    </Link>
                    <button
                      onClick={() => handleDelete(property.id)}
                      style={{
                        padding: '8px 16px',
                        backgroundColor: '#dc3545',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '14px',
                      }}
                    >
                      Radera
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

