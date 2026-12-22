import { PoolClient } from 'pg';
import { query } from '../database/pool';
import { UserRole } from '../middlewares/auth.middleware';

export interface AccountWithUserRow {
  account_id: number;
  user_id: number;
  username: string;
  password_hash: string;
  is_active: boolean;
  full_name: string;
  phone: string;
  cccd: string;
  hometown: string;
  role: UserRole;
}

export async function findAccountByUsername(
  username: string
): Promise<AccountWithUserRow | null> {
  const res = await query<AccountWithUserRow>(
    `SELECT a.id AS account_id, a.user_id, a.username, a.password_hash, a.is_active,
            u.full_name, u.phone, u.cccd, u.hometown, u.role
     FROM accounts a
     JOIN users u ON u.id = a.user_id
     WHERE LOWER(a.username) = LOWER($1) OR u.phone = $1
     LIMIT 1`,
    [username]
  );
  return res.rows[0] ?? null;
}

export async function findUserById(userId: number) {
  const res = await query<{
    id: number;
    full_name: string;
    phone: string;
    cccd: string;
    hometown: string;
    role: UserRole;
    username: string;
  }>(
    `SELECT u.id, u.full_name, u.phone, u.cccd, u.hometown, u.role, a.username
     FROM users u
     JOIN accounts a ON a.user_id = u.id
     WHERE u.id = $1`,
    [userId]
  );
  return res.rows[0] ?? null;
}

export async function findUserByPhoneOrCccd(
  client: PoolClient,
  phone: string,
  cccd: string
) {
  const res = await client.query<{ id: number; role: UserRole }>(
    `SELECT id, role FROM users WHERE phone = $1 OR cccd = $2 LIMIT 1`,
    [phone, cccd]
  );
  return res.rows[0] ?? null;
}

export async function findAccountByUserId(client: PoolClient, userId: number) {
  const res = await client.query<{ id: number }>(
    `SELECT id FROM accounts WHERE user_id = $1 LIMIT 1`,
    [userId]
  );
  return res.rows[0] ?? null;
}

export async function createUserRecord(
  client: PoolClient,
  data: {
    fullName: string;
    phone: string;
    cccd: string;
    hometown: string;
    role: UserRole;
  }
) {
  const res = await client.query<{ id: number; role: UserRole; full_name: string }>(
    `INSERT INTO users (full_name, phone, cccd, hometown, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, role, full_name`,
    [data.fullName, data.phone, data.cccd, data.hometown, data.role]
  );
  return res.rows[0];
}

export async function createAccountRecord(
  client: PoolClient,
  data: { userId: number; username: string; passwordHash: string }
) {
  const res = await client.query<{ id: number; username: string }>(
    `INSERT INTO accounts (user_id, username, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, username`,
    [data.userId, data.username, data.passwordHash]
  );
  return res.rows[0];
}
