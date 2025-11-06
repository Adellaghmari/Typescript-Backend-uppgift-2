import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { Property } from '../types';

export default function PropertyForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [pricePerNight, setPricePerNight] = useState('');
  const [availability, setAvailability] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isEdit && id) {
      loadProperty();
    }
  }, [id, isEdit]);

  const loadProperty = async () => {
    try {
      const property = await api.getProperty(parseInt(id!));
      setName(property.name);
      setDescription(property.description);
      setLocation(property.location);
      setPricePerNight(property.pricePerNight.toString());
      setAvailability(property.availability);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunde inte ladda property');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const propertyData = {
        name,
        description,
        location,
        pricePerNight: parseFloat(pricePerNight),
        availability,
      };

      if (isEdit && id) {
        await api.updateProperty(parseInt(id), propertyData);
      } else {
        await api.createProperty(propertyData);
      }

      navigate('/properties');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunde inte spara property');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '50px auto', padding: '20px' }}>
      <h1>{isEdit ? 'Redigera property' : 'Skapa ny property'}</h1>
      {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '15px' }}>
          <label>
            Namn:
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            />
          </label>
        </div>
        <div style={{ marginBottom: '15px' }}>
          <label>
            Beskrivning:
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={4}
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            />
          </label>
        </div>
        <div style={{ marginBottom: '15px' }}>
          <label>
            Plats:
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            />
          </label>
        </div>
        <div style={{ marginBottom: '15px' }}>
          <label>
            Pris per natt (kr):
            <input
              type="number"
              value={pricePerNight}
              onChange={(e) => setPricePerNight(e.target.value)}
              required
              min="0"
              step="0.01"
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            />
          </label>
        </div>
        <div style={{ marginBottom: '15px' }}>
          <label>
            Tillgänglighet:
            <select
              value={availability}
              onChange={(e) => setAvailability(parseInt(e.target.value))}
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            >
              <option value={1}>Tillgänglig</option>
              <option value={0}>Inte tillgänglig</option>
            </select>
          </label>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '10px 20px',
              backgroundColor: '#28a745',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Sparar...' : 'Spara'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/properties')}
            style={{
              padding: '10px 20px',
              backgroundColor: '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            Avbryt
          </button>
        </div>
      </form>
    </div>
  );
}

