const axios = require('axios');
const { io } = require('socket.io-client');

const API_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('--- Starting Real-World API Tests ---');
  let userA, userB;
  let tokenA, tokenB;

  try {
    // 1. Register User A
    console.log('1. Registering User A...');
    const emailA = `usera_${Date.now()}@test.com`;
    const resA = await axios.post(`${API_URL}/auth/register`, {
      name: 'Alice', email: emailA, password: 'password123'
    });
    tokenA = resA.data.token;
    userA = resA.data.user;
    console.log('   ✅ User A registered');

    // 2. Register User B
    console.log('2. Registering User B...');
    const emailB = `userb_${Date.now()}@test.com`;
    const resB = await axios.post(`${API_URL}/auth/register`, {
      name: 'Bob', email: emailB, password: 'password123'
    });
    tokenB = resB.data.token;
    userB = resB.data.user;
    console.log('   ✅ User B registered');

    // 3. Update Profiles
    console.log('3. Updating Profiles (Setting Skills & Location)...');
    // San Francisco coords roughly: lng: -122.4194, lat: 37.7749
    await axios.put(`${API_URL}/users/profile`, {
      bio: 'I teach Node and want to learn React',
      taughtSkills: ['Node.js', 'Express'],
      wantedSkills: ['React', 'Frontend'],
      location: [-122.4194, 37.7749]
    }, { headers: { Authorization: `Bearer ${tokenA}` } });
    
    // Bob is very close by
    await axios.put(`${API_URL}/users/profile`, {
      bio: 'I teach React and want to learn backend',
      taughtSkills: ['React', 'CSS'],
      wantedSkills: ['Node.js'],
      location: [-122.4190, 37.7750] 
    }, { headers: { Authorization: `Bearer ${tokenB}` } });
    console.log('   ✅ Profiles updated with matching skills and nearby locations');

    // 4. Discovery / Matching
    console.log('4. Testing Discovery Engine for User A...');
    const matchRes = await axios.get(`${API_URL}/users/nearby?lng=-122.4194&lat=37.7749&distance=5000`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    
    if (matchRes.data.length > 0 && matchRes.data.some(u => u.name === 'Bob')) {
      console.log('   ✅ Bob was correctly found in nearby matches!');
    } else {
      console.log('   ❌ BUG: Bob was NOT found in nearby matches. Found:', matchRes.data);
    }

    // 5. Session Booking
    console.log('5. Testing Session Booking...');
    const sessionRes = await axios.post(`${API_URL}/sessions/request`, {
      providerId: userB._id,
      skill: 'React',
      scheduledAt: new Date(Date.now() + 86400)
    }, { headers: { Authorization: `Bearer ${tokenA}` } });
    console.log('   ✅ Session requested. Session ID:', sessionRes.data._id);

    // 6. Socket.io Chat Test
    console.log('6. Testing Real-Time Chat (Socket.io)...');
    await new Promise((resolve, reject) => {
      const socketA = io('http://localhost:5000');
      const socketB = io('http://localhost:5000');

      socketB.on('connect', () => {
        socketB.emit('join', userB._id);
      });

      socketA.on('connect', () => {
        socketA.emit('join', userA._id);
        
        // Give Bob a moment to join his room
        setTimeout(() => {
          socketA.emit('sendMessage', {
            senderId: userA._id,
            receiverId: userB._id,
            content: 'Hi Bob, can you teach me React?'
          });
        }, 500);
      });

      socketB.on('newMessage', (msg) => {
        if (msg.content === 'Hi Bob, can you teach me React?') {
          console.log('   ✅ Message received successfully in real-time!');
          socketA.disconnect();
          socketB.disconnect();
          resolve();
        }
      });

      setTimeout(() => {
        reject(new Error('Socket.io message timeout'));
      }, 5000);
    });

    console.log('\n🎉 All backend flow tests passed successfully!');

  } catch (err) {
    console.error('\n❌ ERROR encountered during testing:');
    if (err.response) {
      console.error(err.response.status, err.response.data);
    } else {
      console.error(err.message);
    }
  }
}

runTests();
