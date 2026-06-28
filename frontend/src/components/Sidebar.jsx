import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, MessageCircle, User, LogOut, Compass, Calendar } from 'lucide-react';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const navItems = [
    { name: 'Discover', path: '/', icon: <Compass size={20} /> },
    { name: 'Messages', path: '/chat', icon: <MessageCircle size={20} /> },
    { name: 'Sessions', path: '/sessions', icon: <Calendar size={20} /> },
    { name: 'Profile', path: '/profile', icon: <User size={20} /> },
  ];

  return (
    <div className="sidebar">
      <div style={{ marginBottom: '2rem' }}>
        <h2 className="text-gradient" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '2rem' }}>✦</span> SkillSwap
        </h2>
        <p style={{ fontSize: '0.85rem' }}>Learn Nearby. Teach Anywhere.</p>
      </div>

      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link 
              key={item.name} 
              to={item.path}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                textDecoration: 'none',
                color: isActive ? 'white' : 'var(--text-secondary)',
                backgroundColor: isActive ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                fontWeight: isActive ? 600 : 400,
                transition: 'all 0.2s'
              }}
            >
              <span style={{ color: isActive ? 'var(--primary-color)' : 'inherit' }}>
                {item.icon}
              </span>
              {item.name}
            </Link>
          );
        })}
      </nav>

      <button 
        className="btn btn-secondary" 
        onClick={handleLogout}
        style={{ width: '100%', justifyContent: 'flex-start', border: 'none' }}
      >
        <LogOut size={20} />
        Log Out
      </button>
    </div>
  );
};

export default Sidebar;
