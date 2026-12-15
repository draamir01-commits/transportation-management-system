import express from 'express';
import { db } from './db.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function initDb() {
// Initialize Database Tables
db.exec(`
  CREATE TABLE IF NOT EXISTS master_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    driver_name TEXT NOT NULL,
    vehicle_number TEXT UNIQUE NOT NULL,
    truck_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Active',
    notes TEXT,
    driver_contact_number TEXT,
    contractor_company_name TEXT,
    contractor_contact_number TEXT,
    arranged_by TEXT,
    commission_per_delivery REAL DEFAULT 0,
    agreed_rate_per_delivery REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS trips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id TEXT UNIQUE NOT NULL,
    master_record_id INTEGER,
    select_driver_or_vehicle TEXT,
    driver_name TEXT,
    driver_contact_number TEXT,
    vehicle_number TEXT,
    trailer_type TEXT,
    supplier_contractor TEXT,
    description TEXT,
    number_of_pipes_loaded INTEGER DEFAULT 0,
    loading_site TEXT,
    loading_date TEXT,
    loading_time TEXT,
    offloading_site TEXT,
    unloading_date TEXT,
    unloading_time TEXT,
    manual_rate REAL,
    trip_rate_applied REAL,
    waiting_charges_applicable TEXT DEFAULT 'Not Applicable',
    waiting_detention_charges REAL DEFAULT 0,
    delivery_status TEXT DEFAULT 'Pending Loading',
    delivery_completed_date TEXT,
    trips INTEGER DEFAULT 1,
    total_payable REAL DEFAULT 0,
    driver_vehicle_arranged_by TEXT,
    commission REAL DEFAULT 0,
    remarks TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (master_record_id) REFERENCES master_records(id)
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL DEFAULT 'Operations',
    active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    entity_type TEXT,
    entity_id TEXT,
    action TEXT,
    old_values TEXT,
    new_values TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS application_settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`);

// Seed default settings if empty
const settingsCount = await db.prepare('SELECT COUNT(*) as cnt FROM application_settings').get() as { cnt: number };
if (settingsCount.cnt === 0) {
  const insertSetting = db.prepare('INSERT INTO application_settings (key, value) VALUES (?, ?)');
  await insertSetting.run('company_name', 'Al-Naqil Logistics & Transport');
  await insertSetting.run('currency', 'SAR');
  await insertSetting.run('date_format', 'YYYY-MM-DD');
  await insertSetting.run('time_format', 'HH:mm');
}

// Seed default user if empty
const userCount = await db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
if (userCount.cnt === 0) {
  const insertUser = db.prepare('INSERT INTO users (name, email, role, active) VALUES (?, ?, ?, ?)');
  await insertUser.run('System Administrator', 'admin@transport.com', 'Administrator', 1);
  await insertUser.run('Operations Manager', 'ops@transport.com', 'Operations', 1);
  await insertUser.run('Finance Controller', 'finance@transport.com', 'Finance', 1);
}

// Seed Master Records if empty
const masterCount = await db.prepare('SELECT COUNT(*) as cnt FROM master_records').get() as { cnt: number };
if (masterCount.cnt === 0) {
  const seedMaster = db.prepare(`
    INSERT INTO master_records (driver_name, vehicle_number, truck_type, status, notes, driver_contact_number, contractor_company_name, contractor_contact_number, arranged_by, commission_per_delivery, agreed_rate_per_delivery)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  await seedMaster.run('Ahmed Al-Balushi', 'ABC-1234', 'Flatbed 40ft', 'Active', 'Primary fleet truck', '+966 50 111 2233', 'Gulf Logistics Contracting', '+966 11 444 5566', 'Mohammed Khan', 150, 1900);
  await seedMaster.run('Salem Al-Harbi', 'XYZ-5678', 'Lowbed 50ft', 'Active', 'Heavy pipes specialist', '+966 55 222 3344', 'Arabian Heavy Haul', '+966 12 555 6677', 'Mohammed Khan', 200, 2400);
  await seedMaster.run('Rashid Al-Kaabi', 'DEF-9012', 'Curtainsider', 'Active', 'Standard regional runs', '+966 56 333 4455', 'Desert Star Transport', '+966 13 666 7788', 'Ali Hassan', 120, 1600);
  await seedMaster.run('Khalid Al-Mutairi', 'GHI-3456', 'Flatbed 40ft', 'Active', 'Express delivery unit', '+966 54 444 5566', 'Gulf Logistics Contracting', '+966 11 444 5566', 'Ali Hassan', 150, 1950);
}

// Seed Trips if empty
const tripCount = await db.prepare('SELECT COUNT(*) as cnt FROM trips').get() as { cnt: number };
if (tripCount.cnt === 0) {
  const seedTrip = db.prepare(`
    INSERT INTO trips (
      trip_id, master_record_id, select_driver_or_vehicle, driver_name, driver_contact_number, vehicle_number,
      trailer_type, supplier_contractor, description, number_of_pipes_loaded, loading_site, loading_date, loading_time,
      offloading_site, unloading_date, unloading_time, manual_rate, trip_rate_applied, waiting_charges_applicable,
      waiting_detention_charges, delivery_status, delivery_completed_date, trips, total_payable, driver_vehicle_arranged_by,
      commission, remarks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  // Get master record
  const m1 = await db.prepare('SELECT * FROM master_records WHERE id = 1').get() as any;
  const m2 = await db.prepare('SELECT * FROM master_records WHERE id = 2').get() as any;
  const m3 = await db.prepare('SELECT * FROM master_records WHERE id = 3').get() as any;

  if (m1) {
    await seedTrip.run(
      'TR-00001', m1.id, `${m1.driver_name} / ${m1.vehicle_number}`, m1.driver_name, m1.driver_contact_number, m1.vehicle_number,
      m1.truck_type, m1.contractor_company_name, 'Steel Line Pipes 24inch', 42, 'Jubail Industrial Port', '2026-02-01', '08:30',
      'Riyadh Storage Yard 3', '2026-02-02', '14:00', null, m1.agreed_rate_per_delivery, 'Applicable', 500,
      'Delivered', '2026-02-02', 1, m1.agreed_rate_per_delivery + 500, m1.arranged_by, m1.commission_per_delivery, 'Completed on schedule'
    );
  }
  if (m2) {
    await seedTrip.run(
      'TR-00002', m2.id, `${m2.driver_name} / ${m2.vehicle_number}`, m2.driver_name, m2.driver_contact_number, m2.vehicle_number,
      m2.truck_type, m2.contractor_company_name, 'Coated Carbon Steel Pipes', 28, 'Dammam Port Yard B', '2026-02-03', '09:15',
      'NEOM Logistics Hub', '2026-02-05', '16:30', 2500, 2500, 'Not Applicable', 0,
      'Delivered', '2026-02-05', 1, 2500, m2.arranged_by, m2.commission_per_delivery, 'Manual rate applied due to long distance'
    );
  }
  if (m3) {
    await seedTrip.run(
      'TR-00003', m3.id, `${m3.driver_name} / ${m3.vehicle_number}`, m3.driver_name, m3.driver_contact_number, m3.vehicle_number,
      m3.truck_type, m3.contractor_company_name, 'Polyethylene Water Pipes', 65, 'Jeddah Pipe Plant', '2026-02-10', '07:00',
      'Mecca Distribution Centre', '2026-02-10', '19:00', null, m3.agreed_rate_per_delivery, 'Applicable', 300,
      'Dispatched to Offloading', null, 1, m3.agreed_rate_per_delivery + 300, m3.arranged_by, m3.commission_per_delivery, 'In transit'
    );
  }
}

}
const ready = initDb();

const app = express();
app.use(express.json());
app.use(async (_req, res, next) => {
  try { await ready; next(); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Helper calculation functions
function calculateTripValues(input: any, masterRecord: any) {
  const status = input.delivery_status || 'Pending Loading';
  const isCancelled = status === 'Cancelled';
  const isBlank = !status || status === '';

  const trips = (isBlank || isCancelled) ? 0 : 1;
  const manualRate = input.manual_rate !== undefined && input.manual_rate !== null && input.manual_rate !== '' ? Number(input.manual_rate) : null;
  const agreedRate = masterRecord ? Number(masterRecord.agreed_rate_per_delivery || 0) : Number(input.trip_rate_applied || 0);
  const tripRateApplied = manualRate !== null ? manualRate : agreedRate;

  const waitingApplicable = input.waiting_charges_applicable === 'Applicable';
  const waitingCharges = waitingApplicable ? Number(input.waiting_detention_charges || 0) : 0;

  const totalPayable = (isBlank || isCancelled) ? 0 : (tripRateApplied * trips) + waitingCharges;
  const commission = isCancelled ? 0 : Number(masterRecord ? masterRecord.commission_per_delivery || 0 : (input.commission || 0));

  return {
    trips,
    trip_rate_applied: tripRateApplied,
    total_payable: totalPayable,
    commission
  };
}

// --- MASTER RECORDS API ---
app.get('/api/master-records', async (req, res) => {
  try {
    const rows = await db.prepare('SELECT * FROM master_records ORDER BY id DESC').all();
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/master-records', async (req, res) => {
  try {
    const {
      driver_name, vehicle_number, truck_type, status, notes,
      driver_contact_number, contractor_company_name, contractor_contact_number,
      arranged_by, commission_per_delivery, agreed_rate_per_delivery
    } = req.body;

    const stmt = db.prepare(`
      INSERT INTO master_records (
        driver_name, vehicle_number, truck_type, status, notes,
        driver_contact_number, contractor_company_name, contractor_contact_number,
        arranged_by, commission_per_delivery, agreed_rate_per_delivery
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const info = await stmt.run(
      driver_name, vehicle_number, truck_type || 'Flatbed', status || 'Active', notes || '',
      driver_contact_number || '', contractor_company_name || '', contractor_contact_number || '',
      arranged_by || '', Number(commission_per_delivery || 0), Number(agreed_rate_per_delivery || 0)
    );
    res.json({ id: info.lastInsertRowid, success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/master-records/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      driver_name, vehicle_number, truck_type, status, notes,
      driver_contact_number, contractor_company_name, contractor_contact_number,
      arranged_by, commission_per_delivery, agreed_rate_per_delivery
    } = req.body;

    const stmt = db.prepare(`
      UPDATE master_records SET
        driver_name = ?, vehicle_number = ?, truck_type = ?, status = ?, notes = ?,
        driver_contact_number = ?, contractor_company_name = ?, contractor_contact_number = ?,
        arranged_by = ?, commission_per_delivery = ?, agreed_rate_per_delivery = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    await stmt.run(
      driver_name, vehicle_number, truck_type, status, notes,
      driver_contact_number, contractor_company_name, contractor_contact_number,
      arranged_by, Number(commission_per_delivery || 0), Number(agreed_rate_per_delivery || 0), id
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/master-records/:id', async (req, res) => {
  try {
    const { id } = req.params;
    // Check if referenced in trips
    const tripCheck = await db.prepare('SELECT COUNT(*) as cnt FROM trips WHERE master_record_id = ?').get(id) as { cnt: number };
    if (tripCheck.cnt > 0) {
      return res.status(400).json({ error: 'Cannot delete master record with existing trips. Deactivate it instead.' });
    }
    await db.prepare('DELETE FROM master_records WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// --- TRIPS API ---
app.get('/api/trips', async (req, res) => {
  try {
    const rows = await db.prepare('SELECT * FROM trips ORDER BY id DESC').all();
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/trips', async (req, res) => {
  try {
    const body = req.body;

    // Generate Trip ID e.g. TR-00005
    const lastTrip = await db.prepare('SELECT trip_id FROM trips ORDER BY id DESC LIMIT 1').get() as { trip_id: string } | undefined;
    let nextNum = 1;
    if (lastTrip && lastTrip.trip_id) {
      const match = lastTrip.trip_id.match(/TR-(\d+)/);
      if (match) {
        nextNum = parseInt(match[1], 10) + 1;
      }
    }
    const trip_id = `TR-${String(nextNum).padStart(5, '0')}`;

    // Lookup Master Record if master_record_id or vehicle/driver is given
    let masterRecord: any = null;
    if (body.master_record_id) {
      masterRecord = await db.prepare('SELECT * FROM master_records WHERE id = ?').get(body.master_record_id);
    } else if (body.vehicle_number) {
      masterRecord = await db.prepare('SELECT * FROM master_records WHERE vehicle_number = ?').get(body.vehicle_number);
    }

    const driver_name = masterRecord ? masterRecord.driver_name : (body.driver_name || '');
    const driver_contact_number = masterRecord ? masterRecord.driver_contact_number : (body.driver_contact_number || '');
    const vehicle_number = masterRecord ? masterRecord.vehicle_number : (body.vehicle_number || '');
    const trailer_type = masterRecord ? masterRecord.truck_type : (body.trailer_type || '');
    const supplier_contractor = masterRecord ? masterRecord.contractor_company_name : (body.supplier_contractor || '');
    const driver_vehicle_arranged_by = masterRecord ? masterRecord.arranged_by : (body.driver_vehicle_arranged_by || '');

    const calc = calculateTripValues({
      ...body,
      manual_rate: body.manual_rate,
      waiting_charges_applicable: body.waiting_charges_applicable,
      waiting_detention_charges: body.waiting_detention_charges,
      delivery_status: body.delivery_status
    }, masterRecord);

    const stmt = db.prepare(`
      INSERT INTO trips (
        trip_id, master_record_id, select_driver_or_vehicle, driver_name, driver_contact_number, vehicle_number,
        trailer_type, supplier_contractor, description, number_of_pipes_loaded, loading_site, loading_date, loading_time,
        offloading_site, unloading_date, unloading_time, manual_rate, trip_rate_applied, waiting_charges_applicable,
        waiting_detention_charges, delivery_status, delivery_completed_date, trips, total_payable, driver_vehicle_arranged_by,
        commission, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    await stmt.run(
      trip_id,
      masterRecord ? masterRecord.id : null,
      body.select_driver_or_vehicle || `${driver_name} / ${vehicle_number}`,
      driver_name,
      driver_contact_number,
      vehicle_number,
      trailer_type,
      supplier_contractor,
      body.description || '',
      Number(body.number_of_pipes_loaded || 0),
      body.loading_site || '',
      body.loading_date || '',
      body.loading_time || '',
      body.offloading_site || '',
      body.unloading_date || '',
      body.unloading_time || '',
      body.manual_rate !== undefined && body.manual_rate !== '' ? Number(body.manual_rate) : null,
      calc.trip_rate_applied,
      body.waiting_charges_applicable || 'Not Applicable',
      Number(body.waiting_detention_charges || 0),
      body.delivery_status || 'Pending Loading',
      body.delivery_completed_date || null,
      calc.trips,
      calc.total_payable,
      driver_vehicle_arranged_by,
      calc.commission,
      body.remarks || ''
    );

    res.json({ success: true, trip_id });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/trips/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const body = req.body;

    let masterRecord: any = null;
    if (body.master_record_id) {
      masterRecord = await db.prepare('SELECT * FROM master_records WHERE id = ?').get(body.master_record_id);
    } else if (body.vehicle_number) {
      masterRecord = await db.prepare('SELECT * FROM master_records WHERE vehicle_number = ?').get(body.vehicle_number);
    }

    const driver_name = masterRecord ? masterRecord.driver_name : (body.driver_name || '');
    const driver_contact_number = masterRecord ? masterRecord.driver_contact_number : (body.driver_contact_number || '');
    const vehicle_number = masterRecord ? masterRecord.vehicle_number : (body.vehicle_number || '');
    const trailer_type = masterRecord ? masterRecord.truck_type : (body.trailer_type || '');
    const supplier_contractor = masterRecord ? masterRecord.contractor_company_name : (body.supplier_contractor || '');
    const driver_vehicle_arranged_by = masterRecord ? masterRecord.arranged_by : (body.driver_vehicle_arranged_by || '');

    const calc = calculateTripValues({
      ...body,
      manual_rate: body.manual_rate,
      waiting_charges_applicable: body.waiting_charges_applicable,
      waiting_detention_charges: body.waiting_detention_charges,
      delivery_status: body.delivery_status
    }, masterRecord);

    const stmt = db.prepare(`
      UPDATE trips SET
        master_record_id = ?, select_driver_or_vehicle = ?, driver_name = ?, driver_contact_number = ?,
        vehicle_number = ?, trailer_type = ?, supplier_contractor = ?, description = ?,
        number_of_pipes_loaded = ?, loading_site = ?, loading_date = ?, loading_time = ?,
        offloading_site = ?, unloading_date = ?, unloading_time = ?, manual_rate = ?,
        trip_rate_applied = ?, waiting_charges_applicable = ?, waiting_detention_charges = ?,
        delivery_status = ?, delivery_completed_date = ?, trips = ?, total_payable = ?,
        driver_vehicle_arranged_by = ?, commission = ?, remarks = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    await stmt.run(
      masterRecord ? masterRecord.id : body.master_record_id,
      body.select_driver_or_vehicle || `${driver_name} / ${vehicle_number}`,
      driver_name,
      driver_contact_number,
      vehicle_number,
      trailer_type,
      supplier_contractor,
      body.description,
      Number(body.number_of_pipes_loaded || 0),
      body.loading_site,
      body.loading_date,
      body.loading_time,
      body.offloading_site,
      body.unloading_date,
      body.unloading_time,
      body.manual_rate !== undefined && body.manual_rate !== '' ? Number(body.manual_rate) : null,
      calc.trip_rate_applied,
      body.waiting_charges_applicable || 'Not Applicable',
      Number(body.waiting_detention_charges || 0),
      body.delivery_status,
      body.delivery_completed_date || null,
      calc.trips,
      calc.total_payable,
      driver_vehicle_arranged_by,
      calc.commission,
      body.remarks || '',
      id
    );

    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/trips/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { delivery_status, delivery_completed_date } = req.body;

    const trip = await db.prepare('SELECT * FROM trips WHERE id = ?').get(id) as any;
    if (!trip) return res.status(404).json({ error: 'Trip not found' });

    let masterRecord = null;
    if (trip.master_record_id) {
      masterRecord = await db.prepare('SELECT * FROM master_records WHERE id = ?').get(trip.master_record_id);
    }

    const calc = calculateTripValues({
      ...trip,
      delivery_status
    }, masterRecord);

    const completedDate = delivery_status === 'Delivered' ? (delivery_completed_date || trip.delivery_completed_date || new Date().toISOString().split('T')[0]) : (delivery_status === 'Cancelled' ? null : trip.delivery_completed_date);

    await db.prepare(`
      UPDATE trips SET
        delivery_status = ?, delivery_completed_date = ?, trips = ?, total_payable = ?, commission = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(delivery_status, completedDate, calc.trips, calc.total_payable, calc.commission, id);

    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/trips/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await db.prepare('DELETE FROM trips WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// --- CLIENT STATUS API ---
app.get('/api/client-status', async (req, res) => {
  try {
    const rows = await db.prepare(`
      SELECT trip_id, description, number_of_pipes_loaded as number_of_pipes, driver_name, vehicle_number as vehicle_no,
             trailer_type, loading_site, loading_date, loading_time, offloading_site, unloading_date, unloading_time,
             delivery_status, delivery_completed_date as completed_date, waiting_charges_applicable,
             waiting_detention_charges as waiting_charges
      FROM trips ORDER BY id DESC
    `).all();
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- CLIENT DELIVERY REPORT API ---
app.get('/api/client-report', async (req, res) => {
  try {
    const { startDate, endDate, dateType = 'loading_date', status = 'All', showUndated = 'No' } = req.query;

    let query = 'SELECT * FROM trips WHERE 1=1';
    const params: any[] = [];

    if (startDate && endDate) {
      if (showUndated === 'Yes') {
        query += ` AND (${dateType} BETWEEN ? AND ? OR ${dateType} IS NULL OR ${dateType} = '')`;
        params.push(startDate, endDate);
      } else {
        query += ` AND ${dateType} BETWEEN ? AND ?`;
        params.push(startDate, endDate);
      }
    }

    if (status !== 'All') {
      if (status === 'In Progress') {
        query += ` AND delivery_status NOT IN ('Delivered', 'Cancelled')`;
      } else {
        query += ` AND delivery_status = ?`;
        params.push(status);
      }
    }

    query += ' ORDER BY loading_date DESC';
    const rows = await db.prepare(query).all(...params);

    // Calculate totals for report
    let totalTrips = rows.length;
    let deliveredTrips = rows.filter((r: any) => r.delivery_status === 'Delivered').length;
    let totalPipes = rows.reduce((acc: number, r: any) => acc + Number(r.number_of_pipes_loaded || 0), 0);
    let totalWaitingCharges = rows.reduce((acc: number, r: any) => acc + (r.waiting_charges_applicable === 'Applicable' ? Number(r.waiting_detention_charges || 0) : 0), 0);

    res.json({
      rows: rows.map((r: any, idx: number) => ({
        s_no: idx + 1,
        trip_id: r.trip_id,
        loading_date: r.loading_date,
        description: r.description,
        pipes: r.number_of_pipes_loaded,
        driver_name: r.driver_name,
        vehicle_no: r.vehicle_number,
        trailer_type: r.trailer_type,
        loading_site: r.loading_site,
        offloading_site: r.offloading_site,
        unloading_date: r.unloading_date,
        delivery_status: r.delivery_status,
        waiting_charges: r.waiting_charges_applicable === 'Applicable' ? r.waiting_detention_charges : 0
      })),
      totals: {
        totalTrips,
        deliveredTrips,
        totalPipes,
        totalWaitingCharges
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- FINANCIAL SUMMARY API ---
app.get('/api/financial-summary', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const start = startDate || '2026-01-01';
    const end = endDate || '2026-12-31';

    // 1. Total trips (not cancelled): loading_date in period, status != Cancelled
    const totalTripsQuery = await db.prepare(`
      SELECT COUNT(*) as cnt FROM trips 
      WHERE loading_date BETWEEN ? AND ? AND delivery_status != 'Cancelled'
    `).get(start, end) as { cnt: number };

    // 2. Completed deliveries: delivery_completed_date in period, status = Delivered
    const completedDeliveriesQuery = await db.prepare(`
      SELECT COUNT(*) as cnt FROM trips 
      WHERE delivery_completed_date BETWEEN ? AND ? AND delivery_status = 'Delivered'
    `).get(start, end) as { cnt: number };

    // 3. Payable to suppliers: delivery_completed_date in period, status = Delivered, sum total_payable
    const payableQuery = await db.prepare(`
      SELECT SUM(total_payable) as sum_payable FROM trips 
      WHERE delivery_completed_date BETWEEN ? AND ? AND delivery_status = 'Delivered'
    `).get(start, end) as { sum_payable: number | null };

    // 4. Pending / in-progress trips: loading_date in period, status NOT IN ('Delivered', 'Cancelled')
    const pendingQuery = await db.prepare(`
      SELECT COUNT(*) as cnt FROM trips 
      WHERE loading_date BETWEEN ? AND ? AND delivery_status NOT IN ('Delivered', 'Cancelled')
    `).get(start, end) as { cnt: number };

    // 5. Waiting charges: delivery_completed_date in period, status = Delivered, waiting Applicable
    const waitingQuery = await db.prepare(`
      SELECT SUM(waiting_detention_charges) as sum_waiting FROM trips 
      WHERE delivery_completed_date BETWEEN ? AND ? AND delivery_status = 'Delivered' AND waiting_charges_applicable = 'Applicable'
    `).get(start, end) as { sum_waiting: number | null };

    // 6. Commission payable: delivery_completed_date in period, status = Delivered, sum commission
    const commissionQuery = await db.prepare(`
      SELECT SUM(commission) as sum_commission FROM trips 
      WHERE delivery_completed_date BETWEEN ? AND ? AND delivery_status = 'Delivered'
    `).get(start, end) as { sum_commission: number | null };

    // Truck-wise Summary
    const truckSummary = await db.prepare(`
      SELECT vehicle_number, driver_name, 
             COUNT(*) as trips, 
             SUM(CASE WHEN delivery_status = 'Delivered' AND delivery_completed_date BETWEEN ? AND ? THEN 1 ELSE 0 END) as completed_deliveries,
             SUM(CASE WHEN delivery_status = 'Delivered' AND delivery_completed_date BETWEEN ? AND ? THEN total_payable ELSE 0 END) as payable_amount
      FROM trips 
      GROUP BY vehicle_number, driver_name
    `).all(start, end, start, end);

    // Driver-wise Summary
    const driverSummary = await db.prepare(`
      SELECT driver_name, 
             COUNT(*) as trips, 
             SUM(CASE WHEN delivery_status = 'Delivered' AND delivery_completed_date BETWEEN ? AND ? THEN 1 ELSE 0 END) as completed_deliveries,
             SUM(CASE WHEN delivery_status = 'Delivered' AND delivery_completed_date BETWEEN ? AND ? THEN total_payable ELSE 0 END) as payable_amount
      FROM trips 
      GROUP BY driver_name
    `).all(start, end, start, end);

    res.json({
      metrics: {
        totalTrips: totalTripsQuery.cnt || 0,
        completedDeliveries: completedDeliveriesQuery.cnt || 0,
        payableToSuppliers: payableQuery.sum_payable || 0,
        pendingTrips: pendingQuery.cnt || 0,
        waitingCharges: waitingQuery.sum_waiting || 0,
        commissionPayable: commissionQuery.sum_commission || 0
      },
      truckSummary,
      driverSummary
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- COMMISSION REPORT API ---
app.get('/api/commission-report', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate || '2026-01-01';
    const end = endDate || '2026-12-31';

    const rows = await db.prepare(`
      SELECT driver_vehicle_arranged_by as arranged_by,
             COUNT(*) as trips,
             SUM(CASE WHEN delivery_status = 'Delivered' THEN 1 ELSE 0 END) as completed_deliveries,
             SUM(CASE WHEN delivery_status = 'Delivered' THEN commission ELSE 0 END) as commission
      FROM trips
      WHERE delivery_completed_date BETWEEN ? AND ? AND delivery_status = 'Delivered'
      GROUP BY driver_vehicle_arranged_by
    `).all(start, end);

    const totalCommission = rows.reduce((acc: number, r: any) => acc + Number(r.commission || 0), 0);

    res.json({
      rows,
      totalCommission
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- SUPPLIER REPORT API ---
app.get('/api/supplier-report', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate || '2026-01-01';
    const end = endDate || '2026-12-31';

    const rows = await db.prepare(`
      SELECT supplier_contractor as supplier, driver_name, vehicle_number, driver_contact_number,
             SUM(CASE WHEN delivery_status != 'Cancelled' AND loading_date BETWEEN ? AND ? THEN 1 ELSE 0 END) as total_trips,
             SUM(CASE WHEN delivery_status = 'Delivered' AND delivery_completed_date BETWEEN ? AND ? THEN 1 ELSE 0 END) as completed_trips,
             SUM(CASE WHEN delivery_status = 'Delivered' AND delivery_completed_date BETWEEN ? AND ? THEN number_of_pipes_loaded ELSE 0 END) as pipes_delivered,
             SUM(CASE WHEN delivery_status = 'Delivered' AND delivery_completed_date BETWEEN ? AND ? THEN total_payable ELSE 0 END) as payable
      FROM trips
      GROUP BY supplier_contractor, driver_name, vehicle_number
    `).all(start, end, start, end, start, end, start, end);

    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- DASHBOARD API ---
app.get('/api/dashboard', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate || '2026-01-01';
    const end = endDate || '2026-12-31';

    // KPIs same as Financial Summary
    const totalTripsQuery = await db.prepare(`
      SELECT COUNT(*) as cnt FROM trips WHERE loading_date BETWEEN ? AND ? AND delivery_status != 'Cancelled'
    `).get(start, end) as { cnt: number };

    const completedDeliveriesQuery = await db.prepare(`
      SELECT COUNT(*) as cnt FROM trips WHERE delivery_completed_date BETWEEN ? AND ? AND delivery_status = 'Delivered'
    `).get(start, end) as { cnt: number };

    const payableQuery = await db.prepare(`
      SELECT SUM(total_payable) as sum_payable FROM trips WHERE delivery_completed_date BETWEEN ? AND ? AND delivery_status = 'Delivered'
    `).get(start, end) as { sum_payable: number | null };

    const pendingQuery = await db.prepare(`
      SELECT COUNT(*) as cnt FROM trips WHERE loading_date BETWEEN ? AND ? AND delivery_status NOT IN ('Delivered', 'Cancelled')
    `).get(start, end) as { cnt: number };

    const commissionQuery = await db.prepare(`
      SELECT SUM(commission) as sum_commission FROM trips WHERE delivery_completed_date BETWEEN ? AND ? AND delivery_status = 'Delivered'
    `).get(start, end) as { sum_commission: number | null };

    // Charts data
    const tripsByTruck = await db.prepare(`
      SELECT vehicle_number as truck, COUNT(*) as trips FROM trips WHERE loading_date BETWEEN ? AND ? GROUP BY vehicle_number
    `).all(start, end);

    const completedPayableByTruck = await db.prepare(`
      SELECT vehicle_number as truck, SUM(total_payable) as payable FROM trips WHERE delivery_completed_date BETWEEN ? AND ? AND delivery_status = 'Delivered' GROUP BY vehicle_number
    `).all(start, end);

    const tripsByDriver = await db.prepare(`
      SELECT driver_name as driver, COUNT(*) as trips FROM trips WHERE loading_date BETWEEN ? AND ? GROUP BY driver_name
    `).all(start, end);

    // Supplier breakdown at bottom
    const supplierBreakdown = await db.prepare(`
      SELECT supplier_contractor as supplier, driver_name, vehicle_number,
             SUM(CASE WHEN delivery_status = 'Delivered' AND delivery_completed_date BETWEEN ? AND ? THEN 1 ELSE 0 END) as completed_trips,
             SUM(CASE WHEN delivery_status = 'Delivered' AND delivery_completed_date BETWEEN ? AND ? THEN number_of_pipes_loaded ELSE 0 END) as pipes_delivered,
             SUM(CASE WHEN delivery_status = 'Delivered' AND delivery_completed_date BETWEEN ? AND ? THEN total_payable ELSE 0 END) as payable
      FROM trips GROUP BY supplier_contractor, driver_name, vehicle_number
    `).all(start, end, start, end, start, end);

    res.json({
      kpis: {
        totalTrips: totalTripsQuery.cnt || 0,
        completedDeliveries: completedDeliveriesQuery.cnt || 0,
        payableToSuppliers: payableQuery.sum_payable || 0,
        pendingTrips: pendingQuery.cnt || 0,
        commissionPayable: commissionQuery.sum_commission || 0
      },
      charts: {
        tripsByTruck,
        completedPayableByTruck,
        tripsByDriver
      },
      supplierBreakdown
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- USERS & SETTINGS API ---
app.get('/api/users', async (req, res) => {
  res.json(await db.prepare('SELECT * FROM users').all());
});

app.post('/api/users', async (req, res) => {
  try {
    const { name, email, role, active } = req.body;
    await db.prepare('INSERT INTO users (name, email, role, active) VALUES (?, ?, ?, ?)').run(name, email, role || 'Operations', active !== undefined ? active : 1);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role, active } = req.body;
    await db.prepare('UPDATE users SET name = ?, email = ?, role = ?, active = ? WHERE id = ?').run(name, email, role, active ? 1 : 0, id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await db.prepare('DELETE FROM users WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/settings', async (req, res) => {
  const rows = await db.prepare('SELECT key, value FROM application_settings').all();
  const settings: any = {};
  rows.forEach((r: any) => { settings[r.key] = r.value; });
  res.json(settings);
});

app.put('/api/settings', async (req, res) => {
  try {
    const settings = req.body;
    const upsert = db.prepare('INSERT OR REPLACE INTO application_settings (key, value) VALUES (?, ?)');
    for (const [key, value] of Object.entries(settings)) {
      await upsert.run(key, String(value));
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// --- AUDIT LOGS & IMPORT API ---
app.get('/api/audit-logs', async (req, res) => {
  try {
    const logs = await db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100').all();
    res.json(logs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/import/master-records', async (req, res) => {
  try {
    const { records } = req.body;
    if (!Array.isArray(records)) return res.status(400).json({ error: 'Invalid records format' });

    const insert = db.prepare(`
      INSERT OR REPLACE INTO master_records (
        driver_name, vehicle_number, truck_type, status, notes,
        driver_contact_number, contractor_company_name, contractor_contact_number,
        arranged_by, commission_per_delivery, agreed_rate_per_delivery
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let imported = 0;
    const statements: { sql: string; args: any[] }[] = [];
    {
      for (const r of records) {
        statements.push(insert.bind(
          r.driver_name || r['Driver Name'],
          r.vehicle_number || r['Vehicle Number'],
          r.truck_type || r['Truck Type'] || 'Flatbed',
          r.status || r['Status'] || 'Active',
          r.notes || r['Notes'] || '',
          r.driver_contact_number || r['Driver Contact Number'] || '',
          r.contractor_company_name || r['Contractor Company Name'] || '',
          r.contractor_contact_number || r['Contractor Contact Number'] || '',
          r.arranged_by || r['Arranged By'] || '',
          Number(r.commission_per_delivery || r['Commission per Delivery (SAR)'] || 0),
          Number(r.agreed_rate_per_delivery || r['Agreed Rate per Delivery (SAR)'] || 0)
        ));
        imported++;
      }
    }
    await db.batch(statements);

    await db.prepare('INSERT INTO audit_logs (entity_type, action, new_values) VALUES (?, ?, ?)').run('master_records', 'IMPORT', `Imported ${imported} records`);
    res.json({ success: true, imported });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/reset-all-data', async (req, res) => {
  try {
    await db.prepare('DELETE FROM trips').run();
    await db.prepare('DELETE FROM master_records').run();
    await db.prepare('DELETE FROM audit_logs').run();
    await db.prepare('INSERT INTO audit_logs (entity_type, action, new_values) VALUES (?, ?, ?)').run('system', 'RESET', 'All application data deleted and reset');
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- INTEGRATE VITE DEV SERVER / STATIC SERVING ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', async (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

// On Vercel the app is exported and run as a serverless function (see api/index.ts)
if (!process.env.VERCEL) {
  startServer();
}

export default app;
