import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
  };

  return (
    <nav
      style={{
        backgroundColor: '#007bff',
        color: 'white',
        padding: '15px 20px',
        marginBottom: '20px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <Link to="/" style={{ color: 'white', textDecoration: 'none', fontSize: '20px', fontWeight: 'bold' }}>
            BnB Management
          </Link>
          <Link to="/properties" style={{ color: 'white', textDecoration: 'none' }}>
            Properties
          </Link>
          {user && (
            <Link to="/bookings" style={{ color: 'white', textDecoration: 'none' }}>
              Mina bokningar
            </Link>
          )}
        </div>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          {user ? (
            <>
              <span>Hej, {user.name} {user.isAdmin && '(Admin)'}</span>
              <button
                onClick={handleLogout}
                style={{
                  padding: '8px 16px',
                  backgroundColor: 'white',
                  color: '#007bff',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                }}
              >
                Logga ut
              </button>
            </>
          ) : (
            <>
              <Link to="/login" style={{ color: 'white', textDecoration: 'none' }}>
                Logga in
              </Link>
              <Link
                to="/register"
                style={{
                  padding: '8px 16px',
                  backgroundColor: 'white',
                  color: '#007bff',
                  textDecoration: 'none',
                  borderRadius: '4px',
                }}
              >
                Registrera
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

