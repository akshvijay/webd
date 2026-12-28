// Load and save all records of the logged-in user.
import { Router } from 'express';
import { requireLogin } from './auth.js';
import { ApiError, pool } from './db.js';

export const vaultRouter = Router();
vaultRouter.use(requireLogin);

// Name in the app -> column in the table
const PROFILE = {
  fullName: 'full_name',
  dateOfBirth: 'date_of_birth',
  bloodType: 'blood_type',
  height: 'height',
  weight: 'weight',
  primaryPhysician: 'primary_physician',
  insuranceProvider: 'insurance_provider',
  policyNumber: 'policy_number',
  emergencyContactName: 'emergency_contact_name',
  emergencyContactRelation: 'emergency_contact_relation',
  emergencyContactPhone: 'emergency_contact_phone',
};

const TABLES = {
  prescriptions: {
    id: 'id',
    medicationName: 'medication_name',
    dosage: 'dosage',
    form: 'form',
    frequency: 'frequency',
    prescribedBy: 'prescribed_by',
    specialty: 'specialty',
    startDate: 'start_date',
    endDate: 'end_date',
    refillsRemaining: 'refills_remaining',
    pharmacy: 'pharmacy',
    status: 'status',
    instructions: 'instructions',
    updatedAt: 'updated_at',
  },
  reports: {
    id: 'id',
    title: 'title',
    category: 'category',
    date: 'report_date',
    provider: 'provider',
    facility: 'facility',
    status: 'status',
    summary: 'summary',
    updatedAt: 'updated_at',
  },
  allergies: {
    id: 'id',
    allergen: 'allergen',
    category: 'category',
    severity: 'severity',
    reaction: 'reaction',
    diagnosedDate: 'diagnosed_date',
    verifiedBy: 'verified_by',
    emergencyAction: 'emergency_action',
    active: 'active',
    updatedAt: 'updated_at',
  },
  appointments: {
    id: 'id',
    title: 'title',
    doctorName: 'doctor_name',
    specialty: 'specialty',
    facility: 'facility',
    visitType: 'visit_type',
    date: 'visit_date',
    time: 'visit_time',
    status: 'status',
    reason: 'reason',
    notes: 'notes',
    followUpAction: 'follow_up_action',
    updatedAt: 'updated_at',
  },
};

const DATES = ['dateOfBirth', 'startDate', 'endDate', 'date', 'diagnosedDate'];
const OPTIONAL = ['endDate', 'followUpAction'];
const PART_SIZE = 500_000;

/** App record -> column values */
function toRow(record, columns) {
  const row = {};
  for (const [field, column] of Object.entries(columns)) {
    const value = record[field] ?? null;
    if (value !== null && typeof value === 'object') {
      throw new ApiError(422, `Invalid value for ${field}.`);
    }
    if (DATES.includes(field)) row[column] = value === '' ? null : value;
    else if (field === 'refillsRemaining' || field === 'active') row[column] = Number(value) || 0;
    else if (OPTIONAL.includes(field)) row[column] = value;
    else row[column] = String(value ?? '');
  }
  return row;
}

/** Table row -> app record */
function fromRow(row, columns) {
  const record = {};
  for (const [field, column] of Object.entries(columns)) {
    const value = row[column];
    if (value === null && OPTIONAL.includes(field)) continue;
    record[field] = field === 'active' ? Boolean(value) : (value ?? '');
  }
  return record;
}

/**
 * INSERT a new row, or UPDATE it if the key already exists.
 * Table and column names come only from the constants above; values go in as parameters.
 */
async function saveRow(db, table, row) {
  const names = Object.keys(row);
  const marks = names.map(() => '?').join(', ');
  const updates = names.map((name) => `${name} = VALUES(${name})`).join(', ');
  await db.execute(
    `INSERT INTO ${table} (${names.join(', ')}) VALUES (${marks})
     ON DUPLICATE KEY UPDATE ${updates}`,
    Object.values(row)
  );
}

async function saveReportDetails(db, userId, report) {
  const key = [userId, report.id];
  await db.execute('DELETE FROM lab_metrics WHERE user_id = ? AND report_id = ?', key);
  for (const [i, metric] of (report.keyFindings ?? []).entries()) {
    await db.execute(
      `INSERT INTO lab_metrics (user_id, report_id, position, label, value, unit, flag)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        ...key,
        i,
        String(metric.label ?? ''),
        String(metric.value ?? ''),
        metric.unit ?? null,
        metric.flag ?? null,
      ]
    );
  }

  await db.execute('DELETE FROM attachment_parts WHERE user_id = ? AND report_id = ?', key);
  if (!report.attachment) return;
  const data = String(report.attachment.dataUrl ?? '');
  // Only real data: URLs, so an edited backup file cannot plant a script link.
  if (!data.startsWith('data:')) throw new ApiError(422, 'Invalid attachment.');
  for (let part = 0; part * PART_SIZE < data.length; part++) {
    await db.execute(
      'INSERT INTO attachment_parts (user_id, report_id, part_no, data) VALUES (?, ?, ?, ?)',
      [...key, part, data.slice(part * PART_SIZE, (part + 1) * PART_SIZE)]
    );
  }
}

async function saveVault(db, userId, vault) {
  await saveRow(db, 'profiles', { user_id: userId, ...toRow(vault.profile, PROFILE) });

  for (const [table, columns] of Object.entries(TABLES)) {
    const ids = [];
    for (const [i, record] of vault[table].entries()) {
      if (typeof record?.id !== 'string' || record.id === '') {
        throw new ApiError(422, `A record in ${table} has no id.`);
      }
      ids.push(record.id);
      const row = { user_id: userId, ...toRow(record, columns), sort_order: i };
      if (table === 'reports') {
        row.attachment_name = record.attachment?.name ?? null;
        row.attachment_type = record.attachment?.type ?? null;
        row.attachment_size = record.attachment?.size ?? null;
      }
      await saveRow(db, table, row);
      if (table === 'reports') await saveReportDetails(db, userId, record);
    }
    // Remove the rows that the user deleted in the app.
    const keep = ids.length ? ` AND id NOT IN (${ids.map(() => '?').join(', ')})` : '';
    await db.execute(`DELETE FROM ${table} WHERE user_id = ?${keep}`, [userId, ...ids]);
  }
}

async function loadVault(userId) {
  const [profiles] = await pool.execute('SELECT * FROM profiles WHERE user_id = ?', [userId]);
  if (profiles.length === 0) return null;
  const vault = { version: 1, profile: fromRow(profiles[0], PROFILE) };

  const [metrics] = await pool.execute(
    'SELECT * FROM lab_metrics WHERE user_id = ? ORDER BY report_id, position',
    [userId]
  );
  const [parts] = await pool.execute(
    'SELECT report_id, data FROM attachment_parts WHERE user_id = ? ORDER BY report_id, part_no',
    [userId]
  );

  for (const [table, columns] of Object.entries(TABLES)) {
    const [rows] = await pool.execute(
      `SELECT * FROM ${table} WHERE user_id = ? ORDER BY sort_order`,
      [userId]
    );
    vault[table] = rows.map((row) => fromRow(row, columns));
    if (table !== 'reports') continue;

    for (const [i, row] of rows.entries()) {
      const report = vault.reports[i];
      report.keyFindings = metrics
        .filter((m) => m.report_id === row.id)
        .map((m) => ({
          label: m.label,
          value: m.value,
          ...(m.unit !== null && { unit: m.unit }),
          ...(m.flag !== null && { flag: m.flag }),
        }));
      if (row.attachment_name !== null) {
        report.attachment = {
          name: row.attachment_name,
          type: row.attachment_type,
          size: row.attachment_size,
          dataUrl: parts
            .filter((p) => p.report_id === row.id)
            .map((p) => p.data)
            .join(''),
        };
      }
    }
  }
  return vault;
}

// All records of the user, or null for a new account
vaultRouter.get('/', async (req, res) => {
  res.json({ vault: await loadVault(req.session.userId) });
});

vaultRouter.put('/', async (req, res) => {
  const vault = req.body;
  if (!vault.profile || Object.keys(TABLES).some((table) => !Array.isArray(vault[table]))) {
    throw new ApiError(422, 'The archive is incomplete.');
  }
  // All or nothing: if any query fails, no change is kept.
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    await saveVault(db, req.session.userId, vault);
    await db.commit();
  } catch (err) {
    await db.rollback().catch(() => {});
    throw err;
  } finally {
    db.release();
  }
  res.json({ ok: true });
});
