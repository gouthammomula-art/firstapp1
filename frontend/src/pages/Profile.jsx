import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MapPin } from 'lucide-react';

const Profile = () => {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user')));
  const [bio, setBio] = useState(user.bio || '');
  const [taughtSkills, setTaughtSkills] = useState(user.taughtSkills?.join(', ') || '');
  const [wantedSkills, setWantedSkills] = useState(user.wantedSkills?.join(', ') || '');
  const [location, setLocation] = useState(null);
  const [message, setMessage] = useState('');

  const getLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => setLocation([position.coords.longitude, position.coords.latitude]),
        (error) => setMessage('Location access denied.')
      );
    } else {
      setMessage('Geolocation is not supported by this browser.');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const payload = {
        bio,
        taughtSkills: taughtSkills.split(',').map(s => s.trim()).filter(s => s),
        wantedSkills: wantedSkills.split(',').map(s => s.trim()).filter(s => s),
      };
      if (location) payload.location = location;

      const res = await axios.put('http://localhost:5000/api/users/profile', payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      localStorage.setItem('user', JSON.stringify(res.data));
      setUser(res.data);
      setMessage('Profile updated successfully!');
    } catch (err) {
      setMessage('Failed to update profile.');
    }
  };

  return (
    <div className="container">
      <h2>My Profile</h2>
      <div className="card" style={{ maxWidth: '600px' }}>
        <form onSubmit={handleUpdate}>
          <div className="mb-4">
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Bio</label>
            <textarea 
              rows="3"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell others about yourself..."
            />
          </div>

          <div className="mb-4">
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Skills I can teach (comma separated)</label>
            <input 
              type="text" 
              value={taughtSkills}
              onChange={(e) => setTaughtSkills(e.target.value)}
              placeholder="e.g., Python, Photoshop, Guitar"
            />
          </div>

          <div className="mb-4">
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Skills I want to learn (comma separated)</label>
            <input 
              type="text" 
              value={wantedSkills}
              onChange={(e) => setWantedSkills(e.target.value)}
              placeholder="e.g., Public Speaking, Spanish"
            />
          </div>

          <div className="mb-4">
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Location</label>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <button type="button" className="btn btn-secondary" onClick={getLocation}>
                <MapPin size={18} /> Get Current Location
              </button>
              {location && <span style={{ color: 'var(--success)', fontSize: '0.85rem' }}>Location acquired!</span>}
            </div>
          </div>

          {message && <div className="mb-4" style={{ color: message.includes('success') ? 'var(--success)' : 'var(--danger)' }}>{message}</div>}

          <button type="submit" className="btn btn-primary">Save Profile</button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
