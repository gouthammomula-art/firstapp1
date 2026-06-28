import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Calendar, User, Star, CheckCircle, XCircle, Clock } from 'lucide-react';

const Sessions = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('requested'); // 'requested' or 'provided'
  const currentUser = JSON.parse(localStorage.getItem('user'));
  
  // Rating modal state
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [targetUserId, setTargetUserId] = useState('');
  const [targetUserName, setTargetUserName] = useState('');
  const [ratingValue, setRatingValue] = useState(5);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('http://localhost:5000/api/sessions', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSessions(res.data);
      setLoading(false);
    } catch (err) {
      console.error('Failed to load sessions:', err);
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (sessionId, newStatus, partnerUser = null) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.put(`http://localhost:5000/api/sessions/${sessionId}/status`, 
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Update session in local state
      setSessions(prev => prev.map(s => s._id === sessionId ? res.data : s));
      
      // If marking as completed and current user is the requester (learner), prompt for rating the teacher
      if (newStatus === 'completed' && partnerUser && activeTab === 'requested') {
        setTargetUserId(partnerUser._id);
        setTargetUserName(partnerUser.name);
        setRatingValue(5);
        setReviewSubmitted(false);
        setShowRatingModal(true);
      } else {
        alert(`Session successfully marked as ${newStatus}!`);
      }
    } catch (err) {
      console.error('Failed to update session status:', err);
      alert('Failed to update status. Please try again.');
    }
  };

  const handleSubmitRating = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post(`http://localhost:5000/api/users/${targetUserId}/rate`, 
        { rating: ratingValue },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setReviewSubmitted(true);
      setTimeout(() => {
        setShowRatingModal(false);
      }, 1500);
    } catch (err) {
      console.error('Failed to submit rating:', err);
      alert('Failed to submit rating. Please try again.');
    }
  };

  // Filter sessions based on tab
  const requestedSessions = sessions.filter(s => s.requester && s.requester._id === currentUser._id);
  const providedSessions = sessions.filter(s => s.provider && s.provider._id === currentUser._id);
  const currentList = activeTab === 'requested' ? requestedSessions : providedSessions;

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return (
          <span className="badge badge-pending">
            <Clock size={12} /> Pending Approval
          </span>
        );
      case 'accepted':
        return (
          <span className="badge badge-accepted">
            <CheckCircle size={12} /> Confirmed / Active
          </span>
        );
      case 'completed':
        return (
          <span className="badge badge-completed">
            <CheckCircle size={12} /> Completed
          </span>
        );
      case 'rejected':
        return (
          <span className="badge badge-rejected">
            <XCircle size={12} /> Rejected / Cancelled
          </span>
        );
      default:
        return <span className="badge">{status}</span>;
    }
  };

  return (
    <div className="container">
      <div className="flex-between mb-4">
        <h2 className="text-gradient">Session Dashboard</h2>
        <button className="btn btn-secondary" onClick={fetchSessions}>Refresh</button>
      </div>

      {/* Tabs */}
      <div className="tabs-container mb-4">
        <button 
          className={`tab-btn ${activeTab === 'requested' ? 'active' : ''}`}
          onClick={() => setActiveTab('requested')}
        >
          Sessions I Requested (Learning)
        </button>
        <button 
          className={`tab-btn ${activeTab === 'provided' ? 'active' : ''}`}
          onClick={() => setActiveTab('provided')}
        >
          Sessions I Offer (Teaching)
        </button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '2rem' }}>Loading sessions...</p>
      ) : currentList.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <Calendar size={48} style={{ opacity: 0.5, marginBottom: '1rem', color: 'var(--primary-color)' }} />
          <h3>No Sessions Found</h3>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
            {activeTab === 'requested' 
              ? "You haven't requested any skill swaps yet. Find a tutor on Discover to book one!" 
              : "No one has booked a session with you yet. Complete your profile so matches can find you!"}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
          {currentList.map((session) => {
            const isRequester = activeTab === 'requested';
            const partnerUser = isRequester ? session.provider : session.requester;
            
            if (!partnerUser) return null; // Fallback if data is missing

            return (
              <div key={session._id} className="card session-card flex-between">
                <div className="session-info">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                    <div className="avatar-circle">
                      {partnerUser.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
                        {isRequester ? `Learn from ${partnerUser.name}` : `Teach ${partnerUser.name}`}
                      </h3>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        Topic: <span style={{ color: 'white', fontWeight: 600 }}>{session.skill}</span>
                      </p>
                    </div>
                  </div>

                  <div className="session-datetime" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Calendar size={14} />
                    {session.scheduledAt 
                      ? new Date(session.scheduledAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
                      : 'Not Scheduled'}
                  </div>
                </div>

                <div className="session-actions-wrapper">
                  <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
                    {getStatusBadge(session.status)}
                  </div>
                  
                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                    {/* Action buttons based on user role and session state */}
                    {!isRequester && session.status === 'pending' && (
                      <>
                        <button 
                          className="btn btn-secondary" 
                          onClick={() => handleUpdateStatus(session._id, 'rejected')}
                          style={{ borderColor: 'var(--secondary-color)', color: 'var(--secondary-color)' }}
                        >
                          Decline
                        </button>
                        <button 
                          className="btn btn-primary" 
                          onClick={() => handleUpdateStatus(session._id, 'accepted')}
                        >
                          Accept Session
                        </button>
                      </>
                    )}

                    {isRequester && session.status === 'pending' && (
                      <button 
                        className="btn btn-secondary" 
                        onClick={() => handleUpdateStatus(session._id, 'rejected')}
                      >
                        Cancel Request
                      </button>
                    )}

                    {session.status === 'accepted' && (
                      <>
                        <button 
                          className="btn btn-secondary" 
                          onClick={() => handleUpdateStatus(session._id, 'rejected')}
                        >
                          Cancel Swap
                        </button>
                        <button 
                          className="btn btn-primary" 
                          onClick={() => handleUpdateStatus(session._id, 'completed', partnerUser)}
                        >
                          Mark Completed
                        </button>
                      </>
                    )}

                    {isRequester && session.status === 'completed' && (
                      <button 
                        className="btn btn-secondary"
                        onClick={() => {
                          setTargetUserId(partnerUser._id);
                          setTargetUserName(partnerUser.name);
                          setRatingValue(5);
                          setReviewSubmitted(false);
                          setShowRatingModal(true);
                        }}
                      >
                        <Star size={16} /> Rate Teacher
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      {showRatingModal && (
        <div className="modal-overlay flex-center">
          <div className="modal-content card" style={{ maxWidth: '400px', textAlign: 'center' }}>
            {reviewSubmitted ? (
              <div>
                <CheckCircle size={48} style={{ color: 'var(--success)', marginBottom: '1rem' }} />
                <h3>Thank You!</h3>
                <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Your review has been recorded.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmitRating}>
                <h3 className="mb-2">Rate {targetUserName}</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                  How would you rate your swap session learning from {targetUserName}?
                </p>

                <div className="rating-selector mb-4" style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingValue(star)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: star <= ratingValue ? '#fbbf24' : 'var(--text-secondary)'
                      }}
                    >
                      <Star size={36} fill={star <= ratingValue ? '#fbbf24' : 'none'} />
                    </button>
                  ))}
                </div>

                <div className="modal-actions" style={{ justifyContent: 'center', width: '100%' }}>
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={() => setShowRatingModal(false)}
                    style={{ flex: 1 }}
                  >
                    Skip
                  </button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                    Submit Review
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Sessions;
