import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Star, MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const TiltCard = ({ children }) => {
  const cardRef = useRef(null);
  const [style, setStyle] = useState({});

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -15; // Max 15 deg
    const rotateY = ((x - centerX) / centerX) * 15;

    setStyle({
      transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`,
      boxShadow: `${-rotateY}px ${rotateX}px 30px rgba(123, 44, 191, 0.4)`
    });
  };

  const handleMouseLeave = () => {
    setStyle({
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
      boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.4)'
    });
  };

  return (
    <div 
      className="card tilt-card" 
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={style}
    >
      <div className="tilt-inner">
        {children}
      </div>
    </div>
  );
};

const Home = () => {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchMatches();
  }, []);

  const fetchMatches = () => {
    setLoading(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const token = localStorage.getItem('token');
            const { longitude, latitude } = position.coords;
            const res = await axios.get(`http://localhost:5000/api/users/nearby?lng=${longitude}&lat=${latitude}`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            setMatches(res.data);
            setLoading(false);
          } catch (err) {
            setError('Failed to load matches.');
            setLoading(false);
          }
        },
        (err) => {
          setError('Location access denied. Please allow location to find nearby users.');
          setLoading(false);
        }
      );
    } else {
      setError('Geolocation not supported.');
      setLoading(false);
    }
  };

  const handleChat = (match) => {
    navigate('/chat', { state: { match } });
  };

  return (
    <div className="container">
      <div className="flex-between mb-4">
        <h2 className="text-gradient">Nearby Matches</h2>
        <button className="btn btn-secondary" onClick={fetchMatches}>Refresh</button>
      </div>

      {error && <div style={{ color: 'var(--secondary-color)', marginBottom: '1rem' }}>{error}</div>}
      
      {loading ? (
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '2rem' }}>Scanning area for matches...</p>
      ) : matches.length === 0 ? (
        <div className="card" style={{ textAlign: 'center' }}>
          <p>No matches found nearby. Try updating your 'Wanted Skills' in your profile!</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '2rem', padding: '1rem 0' }}>
          {matches.map((match) => (
            <TiltCard key={match._id}>
              <div className="flex-between mb-2">
                <h3 style={{ margin: 0 }}>{match.name}</h3>
                <div style={{ display: 'flex', alignItems: 'center', color: '#fbbf24', background: 'rgba(0,0,0,0.3)', padding: '4px 10px', borderRadius: '20px' }}>
                  <Star size={14} fill="#fbbf24" style={{ marginRight: '6px' }} />
                  {match.rating.toFixed(1)}
                </div>
              </div>
              
              {match.bio && <p style={{ fontSize: '0.9rem', marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>{match.bio}</p>}
              
              <div className="mb-2">
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px' }}>Teaches</span>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '6px' }}>
                  {match.taughtSkills.map(skill => (
                    <span key={skill} style={{ padding: '4px 12px', background: 'rgba(123, 44, 191, 0.2)', border: '1px solid rgba(123, 44, 191, 0.4)', borderRadius: '20px', fontSize: '0.8rem', color: 'white' }}>{skill}</span>
                  ))}
                </div>
              </div>

              <div className="mb-4">
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px' }}>Wants to learn</span>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '6px' }}>
                  {match.wantedSkills.map(skill => (
                    <span key={skill} style={{ padding: '4px 12px', background: 'rgba(255, 0, 110, 0.2)', border: '1px solid rgba(255, 0, 110, 0.4)', borderRadius: '20px', fontSize: '0.8rem', color: 'white' }}>{skill}</span>
                  ))}
                </div>
              </div>

              <button className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} onClick={() => handleChat(match)}>
                <MessageCircle size={18} /> Chat & Book Session
              </button>
            </TiltCard>
          ))}
        </div>
      )}
    </div>
  );
};

export default Home;
