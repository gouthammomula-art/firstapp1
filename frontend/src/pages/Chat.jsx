import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import axios from 'axios';
import { Send, Calendar, Star, User } from 'lucide-react';

const Chat = () => {
  const location = useLocation();
  const initialMatch = location.state?.match;
  const currentUser = JSON.parse(localStorage.getItem('user'));
  
  const [socket, setSocket] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [inputMsg, setInputMsg] = useState('');
  const [activeMatch, setActiveMatch] = useState(initialMatch || null);
  const [selectedSkill, setSelectedSkill] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [error, setError] = useState('');
  
  const messagesEndRef = useRef(null);

  // Initialize socket connection
  useEffect(() => {
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    if (currentUser) {
      newSocket.emit('join', currentUser._id);
    }

    // Listen for incoming messages
    newSocket.on('newMessage', (msg) => {
      // Check if message belongs to active chat
      if (
        activeMatch && 
        ((msg.sender === currentUser._id && msg.receiver === activeMatch._id) ||
         (msg.sender === activeMatch._id && msg.receiver === currentUser._id))
      ) {
        setMessages((prev) => [...prev, msg]);
      }
      
      // Refresh the conversations list to update last message preview and order
      fetchConversations();
    });

    return () => {
      newSocket.close();
    };
  }, [activeMatch]);

  // Fetch recent conversations
  const fetchConversations = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('http://localhost:5000/api/messages/conversations', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      let convList = res.data;
      
      // If we entered chat from Discover with an initialMatch, ensure they are in the list
      if (initialMatch && !convList.some(c => c.user._id === initialMatch._id)) {
        convList = [{
          user: initialMatch,
          lastMessage: 'Start a new conversation...',
          lastMessageAt: new Date().toISOString()
        }, ...convList];
      }
      
      setConversations(convList);
      setLoadingConversations(false);
    } catch (err) {
      console.error('Failed to load conversations:', err);
      setLoadingConversations(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, [initialMatch]);

  // Load message history when active match changes
  useEffect(() => {
    if (!activeMatch) return;
    
    const fetchMessageHistory = async () => {
      setLoadingMessages(true);
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get(`http://localhost:5000/api/messages/${activeMatch._id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setMessages(res.data);
        setLoadingMessages(false);
      } catch (err) {
        console.error('Failed to load message history:', err);
        setLoadingMessages(false);
      }
    };

    fetchMessageHistory();
    
    // Set default booking values
    if (activeMatch.taughtSkills && activeMatch.taughtSkills.length > 0) {
      setSelectedSkill(activeMatch.taughtSkills[0]);
    } else {
      setSelectedSkill('General');
    }
    
    // Default scheduled time: tomorrow at 10:00 AM
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);
    // Format to yyyy-MM-ddThh:mm
    const offset = tomorrow.getTimezoneOffset();
    const localTomorrow = new Date(tomorrow.getTime() - (offset * 60 * 1000));
    setBookingDate(localTomorrow.toISOString().slice(0, 16));

  }, [activeMatch]);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSelectContact = (user) => {
    setActiveMatch(user);
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!inputMsg.trim() || !activeMatch || !socket) return;

    socket.emit('sendMessage', {
      senderId: currentUser._id,
      receiverId: activeMatch._id,
      content: inputMsg
    });
    
    setInputMsg('');
  };

  const handleBookSession = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/sessions/request', {
        providerId: activeMatch._id,
        skill: selectedSkill,
        scheduledAt: new Date(bookingDate)
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Session requested successfully! Go to the Sessions tab to monitor status.');
      setShowBookingModal(false);
    } catch (err) {
      console.error(err);
      alert('Failed to request session. Please try again.');
    }
  };

  return (
    <div className="chat-container">
      {/* Sidebar - Contacts List */}
      <div className="chat-sidebar card">
        <h3 className="sidebar-title mb-4">Conversations</h3>
        {loadingConversations ? (
          <p className="loading-text">Loading chats...</p>
        ) : conversations.length === 0 ? (
          <p className="empty-text">No active conversations. Start matching on Discover!</p>
        ) : (
          <div className="conversation-list">
            {conversations.map((conv) => {
              const isActive = activeMatch && activeMatch._id === conv.user._id;
              return (
                <div 
                  key={conv.user._id}
                  className={`conversation-item ${isActive ? 'active' : ''}`}
                  onClick={() => handleSelectContact(conv.user)}
                >
                  <div className="avatar-circle">
                    {conv.user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="conv-details">
                    <div className="conv-header">
                      <span className="conv-name">{conv.user.name}</span>
                      {conv.lastMessageAt && (
                        <span className="conv-time">
                          {new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                    <p className="conv-preview">{conv.lastMessage}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Chat Interface */}
      <div className="chat-main card">
        {activeMatch ? (
          <>
            {/* Chat Area Header */}
            <div className="chat-header">
              <div className="chat-header-profile">
                <div className="avatar-circle large">
                  {activeMatch.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="chat-title">{activeMatch.name}</h3>
                  <div className="chat-subtitle">
                    <span className="status-dot"></span> Active Now
                    {activeMatch.rating !== undefined && (
                      <span className="rating-badge ml-2">
                        <Star size={12} fill="#fbbf24" color="#fbbf24" />
                        {activeMatch.rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button className="btn btn-primary" onClick={() => setShowBookingModal(true)}>
                <Calendar size={18} /> Request Session
              </button>
            </div>

            {/* Message Thread */}
            <div className="message-thread">
              {loadingMessages ? (
                <p className="loading-text">Loading message history...</p>
              ) : messages.length === 0 ? (
                <div className="empty-thread-msg">
                  <p>No messages yet. Send a friendly introduction to start exchanging skills!</p>
                </div>
              ) : (
                messages.map((msg, i) => {
                  const isMe = msg.sender === currentUser._id;
                  return (
                    <div 
                      key={i} 
                      className={`chat-bubble ${isMe ? 'sent' : 'received'}`}
                    >
                      <div className="bubble-content">
                        {msg.content}
                      </div>
                      <div className="bubble-timestamp">
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={sendMessage} className="chat-input-form">
              <input 
                type="text" 
                value={inputMsg}
                onChange={(e) => setInputMsg(e.target.value)}
                placeholder={`Message ${activeMatch.name}...`}
                autoComplete="off"
              />
              <button type="submit" className="btn btn-primary send-btn">
                <Send size={18} />
              </button>
            </form>
          </>
        ) : (
          <div className="chat-unselected flex-center">
            <div style={{ textAlign: 'center' }}>
              <User size={48} style={{ color: 'var(--text-secondary)', marginBottom: '1rem', opacity: 0.5 }} />
              <h3>Your Workspace</h3>
              <p style={{ color: 'var(--text-secondary)', maxWidth: '300px', margin: '0.5rem auto 0' }}>
                Select a conversation from the sidebar or match with someone on Discover to begin!
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Booking Session Modal Overlay */}
      {showBookingModal && (
        <div className="modal-overlay flex-center">
          <div className="modal-content card">
            <h2 className="mb-4">Book a Session with {activeMatch.name}</h2>
            <form onSubmit={handleBookSession}>
              <div className="mb-4">
                <label className="input-label">Select Skill to Learn</label>
                <select 
                  className="modal-select"
                  value={selectedSkill}
                  onChange={(e) => setSelectedSkill(e.target.value)}
                  required
                >
                  {activeMatch.taughtSkills && activeMatch.taughtSkills.length > 0 ? (
                    activeMatch.taughtSkills.map((skill) => (
                      <option key={skill} value={skill}>{skill}</option>
                    ))
                  ) : (
                    <option value="General Skills">General Skills</option>
                  )}
                </select>
              </div>

              <div className="mb-4">
                <label className="input-label">Scheduled Date & Time</label>
                <input 
                  type="datetime-local" 
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  required
                />
              </div>

              <div className="modal-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowBookingModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Request Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chat;
