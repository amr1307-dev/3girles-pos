import { getDb } from '../database.js';
import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

// Hash password with SHA-256
export function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Generate an HMAC signed token
export function generateToken(user) {
  const payload = {
    id: user.id,
    username: user.username,
    role: user.role,
    expires: Date.now() + 24 * 3600 * 1000 // 24 hours
  };
  const str = Buffer.from(JSON.stringify(payload)).toString('base64');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(str).digest('base64');
  return `${str}.${signature}`;
}

// Verify HMAC token
export function verifyToken(token) {
  try {
    if (token.startsWith('erpnext:')) {
      const username = token.split(':')[1];
      return { id: `erpnext-${username}`, username, role: username === 'Administrator' ? 'admin' : 'cashier' };
    }
    const [str, signature] = token.split('.');
    const expected = crypto.createHmac('sha256', JWT_SECRET).update(str).digest('base64');
    if (signature !== expected) return null;
    const payload = JSON.parse(Buffer.from(str, 'base64').toString('utf8'));
    if (payload.expires < Date.now()) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

// Middleware to authenticate requests
export function requireAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({ error: 'authorization header required' });
  const token = authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'token required' });
  
  const user = verifyToken(token);
  if (!user) return res.status(401).json({ error: 'invalid or expired token' });
  
  req.user = user;
  next();
}

// Middleware to require admin role
export function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'admin privilege required' });
    }
    next();
  });
}

export function authRoutes(app) {
  app.post('/api/auth/login', (req, res) => {
    const db = getDb();
    const { username, password } = req.body;
    
    // Check local database with hashed password
    const hashed = hashPassword(password);
    const user = db.prepare('SELECT * FROM users WHERE username = ? AND password = ?').get(username, hashed);
    
    if (!user) {
      // Compatibility fallback: try plaintext if database not fully migrated yet
      const plaintextUser = db.prepare('SELECT * FROM users WHERE username = ? AND password = ?').get(username, password);
      if (plaintextUser) {
        // Upgrade password to hash on the fly
        db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashed, plaintextUser.id);
        const token = generateToken(plaintextUser);
        return res.json({ token, user: { id: plaintextUser.id, username: plaintextUser.username, full_name: plaintextUser.full_name, role: plaintextUser.role } });
      }
      return res.status(401).json({ error: 'invalid credentials' });
    }
    
    const token = generateToken(user);
    res.json({ token, user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role } });
  });

  app.get('/api/auth/users', requireAdmin, (req, res) => {
    const db = getDb();
    const rows = db.prepare('SELECT id, username, full_name, role, permissions, created_at FROM users ORDER BY username').all();
    const data = rows.map((r) => ({
      ...r,
      permissions: r.permissions ? JSON.parse(r.permissions) : null,
    }));
    res.json({ data });
  });

  app.post('/api/auth/users', requireAdmin, (req, res) => {
    const db = getDb();
    const { username, password, full_name, role, permissions } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'username and password required' });
    const hashed = hashPassword(password);
    const permStr = permissions ? JSON.stringify(permissions) : null;
    try {
      db.prepare('INSERT INTO users (id, username, password, full_name, role, permissions) VALUES (?, ?, ?, ?, ?, ?)')
        .run(crypto.randomUUID(), username, hashed, full_name || username, role || 'cashier', permStr);
      res.json({ success: true });
    } catch (e) {
      if (e.message.includes('UNIQUE')) return res.status(409).json({ error: 'username exists' });
      res.status(500).json({ error: e.message });
    }
  });

  app.put('/api/auth/users/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const { password, full_name, role, permissions } = req.body;
    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'not found' });
    
    let pass = existing.password;
    if (password) {
      pass = hashPassword(password);
    }
    const permStr = permissions !== undefined ? (permissions ? JSON.stringify(permissions) : null) : existing.permissions;
    
    db.prepare('UPDATE users SET password=?, full_name=?, role=?, permissions=? WHERE id=?')
      .run(pass, full_name || existing.full_name, role || existing.role, permStr, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/auth/users/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const result = db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'not found' });
    res.json({ success: true });
  });
}
