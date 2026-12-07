require('dotenv').config();
const express = require('express');
const path = require('path');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// CloudWatch Live Request Logger
app.use((req, res, next) => {
  if (req.path.startsWith("/api")) {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  }
  next();
});
app.use(express.static(path.join(__dirname, 'public')));

// PostgreSQL Pool Configuration (Supports Local & AWS RDS with SSL)
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  database: process.env.DB_NAME || 'bmw_showroom',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

// Auto-initialize PostgreSQL table on startup
async function initDatabase() {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS enquiries (
      id SERIAL PRIMARY KEY,
      enquiry_ref VARCHAR(20) UNIQUE NOT NULL,
      full_name VARCHAR(120) NOT NULL,
      email VARCHAR(150) NOT NULL,
      phone VARCHAR(15) NOT NULL,
      city VARCHAR(80) NOT NULL,
      model VARCHAR(120) NOT NULL,
      enquiry_type VARCHAR(80) NOT NULL,
      timeline VARCHAR(60) NOT NULL,
      message TEXT,
      status VARCHAR(40) DEFAULT 'New',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
  try {
    await pool.query(createTableQuery);
    console.log('✅ PostgreSQL connected & "enquiries" table verified/created.');
  } catch (err) {
    console.error('❌ Database initialization error:', err.message);
  }
}

// BMW Lineup Data (Indian Ex-Showroom Specs & Pricing)
const BMW_LINEUP = [
  {
    id: 'm340i',
    name: 'BMW M340i xDrive',
    category: 'M-Performance',
    tags: ['Sedan', 'M-Performance'],
    price: '₹ 72.90 Lakh',
    engine: '3.0L M TwinPower Turbo Inline-6',
    horsepower: '374 HP / 500 Nm',
    zeroToHundred: '4.4 sec',
    powertrain: 'Petrol • xDrive AWD',
    badge: 'M-SPORT ICON',
    image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: '3-series-gl',
    name: 'BMW 3 Series Gran Limousine',
    category: 'Sedan',
    tags: ['Sedan'],
    price: '₹ 60.60 Lakh',
    engine: '2.0L TwinPower Turbo 4-Cyl',
    horsepower: '258 HP / 400 Nm',
    zeroToHundred: '6.2 sec',
    powertrain: 'Petrol / Diesel • RWD',
    badge: 'LONG WHEELBASE',
    image: 'https://images.unsplash.com/photo-1556189250-72ba954cfc2b?auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: '5-series-lwb',
    name: 'BMW 5 Series LWB',
    category: 'Sedan',
    tags: ['Sedan'],
    price: '₹ 72.90 Lakh',
    engine: '2.0L TwinPower Turbo + 48V Mild Hybrid',
    horsepower: '258 HP / 400 Nm',
    zeroToHundred: '6.5 sec',
    powertrain: 'Petrol Mild-Hybrid • RWD',
    badge: 'EXECUTIVE LUXURY',
    image: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: '7-series',
    name: 'BMW 7 Series',
    category: 'Sedan',
    tags: ['Sedan'],
    price: '₹ 1.81 Crore',
    engine: '3.0L Inline-6 TwinPower Turbo',
    horsepower: '381 HP / 520 Nm',
    zeroToHundred: '5.4 sec',
    powertrain: 'Petrol • 8-Speed Steptronic',
    badge: 'FLAGSHIP SEDAN',
    image: 'https://images.unsplash.com/photo-1607853554439-0069ec0f29b6?auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'x1',
    name: 'BMW X1',
    category: 'SUV / X-Series',
    tags: ['SUV / X-Series'],
    price: '₹ 49.50 Lakh',
    engine: '2.0L TwinPower Turbo Diesel / 1.5L Petrol',
    horsepower: '150 HP / 360 Nm',
    zeroToHundred: '8.9 sec',
    powertrain: 'Diesel / Petrol • FWD',
    badge: 'COMPACT SAV',
    image: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'x5',
    name: 'BMW X5',
    category: 'SUV / X-Series',
    tags: ['SUV / X-Series'],
    price: '₹ 97.00 Lakh',
    engine: '3.0L Inline-6 TwinPower Turbo + 48V',
    horsepower: '381 HP / 520 Nm',
    zeroToHundred: '5.4 sec',
    powertrain: 'Petrol / Diesel • xDrive AWD',
    badge: 'LUXURY SAV',
    image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'x7',
    name: 'BMW X7',
    category: 'SUV / X-Series',
    tags: ['SUV / X-Series', 'M-Performance'],
    price: '₹ 1.30 Crore',
    engine: '3.0L TwinPower Turbo Inline-6',
    horsepower: '381 HP / 520 Nm',
    zeroToHundred: '5.8 sec',
    powertrain: 'Petrol / Diesel • xDrive AWD',
    badge: 'FLAGSHIP X-SERIES',
    image: 'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'i7',
    name: 'BMW i7 xDrive60',
    category: 'Electric / i-Series',
    tags: ['Electric / i-Series', 'Sedan'],
    price: '₹ 2.03 Crore',
    engine: 'Dual BMW eDrive Synchronous Motors (101.7 kWh)',
    horsepower: '544 HP / 745 Nm',
    zeroToHundred: '4.7 sec',
    powertrain: 'All-Electric • 625 km Range',
    badge: 'PURE ELECTRIC',
    image: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'i4',
    name: 'BMW i4 eDrive40',
    category: 'Electric / i-Series',
    tags: ['Electric / i-Series', 'Sedan'],
    price: '₹ 72.50 Lakh',
    engine: '5th Gen BMW eDrive Motor (83.9 kWh)',
    horsepower: '340 HP / 430 Nm',
    zeroToHundred: '5.7 sec',
    powertrain: 'All-Electric • 590 km Range',
    badge: 'ELECTRIC GRAN COUPÉ',
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=80'
  }
];

// 1. Health Check Route (for AWS ALB/EC2 monitoring)
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      status: 'OK',
      server: 'Running',
      database: 'Connected',
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({
      status: 'ERROR',
      server: 'Running',
      database: 'Disconnected',
      error: err.message
    });
  }
});

// 2. Get BMW Cars Lineup
app.get('/api/cars', (req, res) => {
  res.json(BMW_LINEUP);
});

// 3. Submit Customer Enquiry
app.post('/api/enquiries', async (req, res) => {
  const {
    full_name,
    email,
    phone,
    city,
    model,
    enquiry_type,
    timeline,
    message
  } = req.body;

  if (!full_name || !email || !phone || !city || !model || !enquiry_type || !timeline) {
    return res.status(400).json({ error: 'All required fields must be filled.' });
  }

  const cleanPhone = String(phone).replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
  }

  const enquiryRef = `BMW-${Math.floor(100000 + Math.random() * 900000)}`;

  try {
    const query = `
      INSERT INTO enquiries (enquiry_ref, full_name, email, phone, city, model, enquiry_type, timeline, message)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *;
    `;
    const values = [
      enquiryRef,
      full_name.trim(),
      email.trim(),
      cleanPhone,
      city.trim(),
      model.trim(),
      enquiry_type,
      timeline,
      message ? message.trim() : ''
    ];

    const result = await pool.query(query, values);
    console.log(`🚗 NEW BMW ENQUIRY [${enquiryRef}] | Customer: ${full_name.trim()} | Model: ${model.trim()} | City: ${city.trim()}`);
    res.status(201).json({
      message: 'Enquiry registered successfully!',
      enquiry: result.rows[0]
    });
  } catch (err) {
    console.error('Error saving enquiry:', err.message);
    res.status(500).json({ error: 'Failed to save enquiry to database.' });
  }
});

// 4. Fetch All Enquiries (Newest First)
app.get('/api/enquiries', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM enquiries ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching enquiries:', err.message);
    res.status(500).json({ error: 'Failed to fetch enquiries.' });
  }
});

// 5. Update Lead Status
app.patch('/api/enquiries/:id', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const allowedStatuses = ['New', 'Contacted', 'Test Drive Scheduled'];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status value.' });
  }

  try {
    const result = await pool.query(
      'UPDATE enquiries SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Enquiry not found.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error updating status:', err.message);
    res.status(500).json({ error: 'Failed to update enquiry status.' });
  }
});

// 6. Delete Enquiry
app.delete('/api/enquiries/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM enquiries WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Enquiry not found.' });
    }
    res.json({ message: 'Enquiry deleted successfully.', id });
  } catch (err) {
    console.error('Error deleting enquiry:', err.message);
    res.status(500).json({ error: 'Failed to delete enquiry.' });
  }
});

// Fallback to index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

initDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 BMW Showroom Server running at http://localhost:${PORT}`);
  });
});