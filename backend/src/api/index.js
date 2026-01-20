const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const Web3 = require('web3');
const { PythonShell } = require('python-shell');
const socketIo = require('socket.io');
const http = require('http');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: "*" } });

const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key'; // Use env vars in prod
const web3 = new Web3(process.env.BLOCKCHAIN_RPC || 'https://sepolia.infura.io/v3/YOUR_INFURA_KEY'); // Replace with real RPC

// Middleware
app.use(cors());
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 })); // 100 requests per 15 min

// Auth middleware
const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    res.status(403).json({ error: 'Invalid token' });
  }
};

// Routes
app.get('/api/health', (req, res) => res.json({ status: 'DAO Backend Active' }));

// Get proposals from blockchain
app.get('/api/proposals', authenticate, async (req, res) => {
  try {
    const daoContract = new web3.eth.Contract(require('./HomeostasisDAOABI.json'), process.env.DAO_CONTRACT_ADDRESS);
    const proposalCount = await daoContract.methods.proposalCount().call();
    const proposals = [];
    for (let i = 1; i <= proposalCount; i++) {
      const prop = await daoContract.methods.getProposal(i).call();
      proposals.push(prop);
    }
    res.json(proposals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create proposal (calls smart contract)
app.post('/api/proposals', authenticate, async (req, res) => {
  const { description, entropyImpact } = req.body;
  try {
    const daoContract = new web3.eth.Contract(require('./HomeostasisDAOABI.json'), process.env.DAO_CONTRACT_ADDRESS);
    const tx = await daoContract.methods.createProposal(description, entropyImpact).send({ from: req.user.address });
    res.json({ txHash: tx.transactionHash });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get sensor data and predict entropy via AI
app.get('/api/sensors/:id', authenticate, async (req, res) => {
  const sensorId = req.params.id;
  try {
    // Simulate sensor data fetch (replace with real IoT API)
    const sensorData = { entropyLevel: Math.random() * 1000, resourceAvailability: Math.random() * 100 };

    // Call AI model for prediction
    const options = {
      mode: 'text',
      pythonPath: 'python3',
      scriptPath: './ai-models/',
      args: [JSON.stringify(sensorData)]
    };
    PythonShell.run('predict_entropy.py', options, (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      const prediction = JSON.parse(results[0]);
      res.json({ sensorData, prediction });
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Request assembly (calls smart contract)
app.post('/api/assemble', authenticate, async (req, res) => {
  const { blueprintHash, entropyCost } = req.body;
  try {
    const daoContract = new web3.eth.Contract(require('./HomeostasisDAOABI.json'), process.env.DAO_CONTRACT_ADDRESS);
    const tx = await daoContract.methods.requestAssembly(blueprintHash, entropyCost).send({ from: req.user.address });
    res.json({ txHash: tx.transactionHash });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// WebSocket for real-time entropy updates
io.on('connection', (socket) => {
  console.log('User connected');
  socket.on('subscribe-entropy', async () => {
    const daoContract = new web3.eth.Contract(require('./HomeostasisDAOABI.json'), process.env.DAO_CONTRACT_ADDRESS);
    const entropy = await daoContract.methods.getGlobalEntropy().call();
    socket.emit('entropy-update', entropy);
    // Poll every 10s for updates (in prod, use events)
    setInterval(async () => {
      const newEntropy = await daoContract.methods.getGlobalEntropy().call();
      socket.emit('entropy-update', newEntropy);
    }, 10000);
  });
});

server.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
