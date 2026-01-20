const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { ethers } = require('ethers');

// Load environment variables
dotenv.config();

// Database connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/homeostasis-dao', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected for initialization');
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  }
};

// Define Schemas
const proposalSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  proposer: { type: String, required: true },
  description: { type: String, required: true },
  entropyImpact: { type: Number, required: true },
  votesFor: { type: Number, default: 0 },
  votesAgainst: { type: Number, default: 0 },
  deadline: { type: Date, required: true },
  executed: { type: Boolean, default: false },
  aiScore: { type: String },
  createdAt: { type: Date, default: Date.now },
});

const sensorSchema = new mongoose.Schema({
  sensorId: { type: Number, required: true, unique: true },
  location: { type: String, required: true },
  type: { type: String, enum: ['entropy', 'resource'], required: true },
  data: [{
    timestamp: { type: Date, default: Date.now },
    entropyLevel: { type: Number, required: true },
    resourceAvailability: { type: Number },
    temperature: { type: Number },
    anomalyDetected: { type: Boolean, default: false },
  }],
  lastUpdated: { type: Date, default: Date.now },
});

const assemblySchema = new mongoose.Schema({
  blueprintHash: { type: String, required: true, unique: true },
  userAddress: { type: String, required: true },
  entropyCost: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'in-progress', 'completed', 'failed'], default: 'pending' },
  actualEntropyReduction: { type: Number },
  createdAt: { type: Date, default: Date.now },
  completedAt: { type: Date },
});

const entropyLogSchema = new mongoose.Schema({
  globalEntropy: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now },
  source: { type: String, enum: ['sensor', 'proposal', 'assembly'], required: true },
  details: { type: mongoose.Schema.Types.Mixed },  // Flexible for additional data
});

// Create Models
const Proposal = mongoose.model('Proposal', proposalSchema);
const Sensor = mongoose.model('Sensor', sensorSchema);
const Assembly = mongoose.model('Assembly', assemblySchema);
const EntropyLog = mongoose.model('EntropyLog', entropyLogSchema);

// Indexes for performance
const createIndexes = async () => {
  await Proposal.createIndexes();
  await Sensor.createIndexes();
  await Assembly.createIndexes();
  await EntropyLog.createIndexes({ timestamp: -1 });  // Descending for time-series queries
  console.log('Indexes created');
};

// Seed data
const seedData = async () => {
  console.log('Seeding initial data...');

  // Seed proposals
  const proposals = [
    { id: 1, proposer: '0x123...', description: 'Reduce industrial emissions', entropyImpact: -100 },
    { id: 2, proposer: '0x456...', description: 'Increase renewable energy allocation', entropyImpact: -200 },
  ];
  for (const prop of proposals) {
    await Proposal.findOneAndUpdate({ id: prop.id }, prop, { upsert: true });
  }

  // Seed sensors
  const sensors = [
    { sensorId: 1, location: 'Zone-1', type: 'entropy' },
    { sensorId: 2, location: 'Zone-2', type: 'resource' },
  ];
  for (const sensor of sensors) {
    await Sensor.findOneAndUpdate({ sensorId: sensor.sensorId }, sensor, { upsert: true });
  }

  // Seed entropy logs
  const logs = [
    { globalEntropy: 1000, source: 'sensor', details: { sensorId: 1 } },
    { globalEntropy: 950, source: 'proposal', details: { proposalId: 1 } },
  ];
  await EntropyLog.insertMany(logs);

  console.log('Data seeded');
};

// Sync with blockchain (fetch recent proposals)
const syncWithBlockchain = async () => {
  console.log('Syncing with blockchain...');
  const provider = new ethers.providers.JsonRpcProvider(process.env.BLOCKCHAIN_RPC);
  const daoAbi = require('../../contracts/HomeostasisDAOABI.json');  // Adjust path
  const daoContract = new ethers.Contract(process.env.DAO_CONTRACT_ADDRESS, daoAbi, provider);

  try {
    const proposalCount = await daoContract.proposalCount();
    for (let i = 1; i <= proposalCount; i++) {
      const prop = await daoContract.getProposal(i);
      await Proposal.findOneAndUpdate({ id: i }, {
        id: i,
        proposer: prop.proposer,
        description: prop.description,
        entropyImpact: prop.entropyImpact,
        votesFor: prop.votesFor,
        votesAgainst: prop.votesAgainst,
        deadline: new Date(prop.deadline * 1000),
        executed: prop.executed,
        aiScore: prop.aiScore,
      }, { upsert: true });
    }
    console.log('Blockchain sync completed');
  } catch (err) {
    console.error('Blockchain sync failed:', err.message);
  }
};

// Migration support (for schema updates)
const runMigrations = async () => {
  console.log('Running migrations...');
  // Example: Add new field to existing documents
  await Sensor.updateMany({}, { $set: { firmwareVersion: '1.0' } });
  console.log('Migrations completed');
};

// Main initialization
const initDB = async () => {
  await connectDB();
  await createIndexes();
  await seedData();
  await syncWithBlockchain();
  await runMigrations();
  console.log('Database initialization completed successfully');
  process.exit(0);
};

// Error handling
process.on('unhandledRejection', (err) => {
  console.error('Unhandled error:', err.message);
  process.exit(1);
});

// Run if called directly
if (require.main === module) {
  initDB();
}

module.exports = { Proposal, Sensor, Assembly, EntropyLog, initDB };
