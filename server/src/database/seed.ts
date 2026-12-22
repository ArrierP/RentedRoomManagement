import bcrypt from 'bcryptjs';
import { pool, withTransaction } from './pool';
import { logger } from '../config/logger';

async function seed(): Promise<void> {
  await withTransaction(async (client) => {
    const existingUsers = await client.query('SELECT COUNT(*)::int AS count FROM users');
    if (existingUsers.rows[0].count > 0) {
      logger.info('Database already seeded, skipping');
      return;
    }

    const landlordPass = await bcrypt.hash('123456', 10);
    const tenantPass = await bcrypt.hash('123456', 10);

    // 1. Landlord
    const landlordRes = await client.query<{ id: number }>(
      `INSERT INTO users (full_name, phone, cccd, hometown, role)
       VALUES ($1, $2, $3, $4, 'LANDLORD') RETURNING id`,
      ['Tiêu Trọng Vĩnh (Chủ trọ)', '0901234567', '079200000001', 'TP. Hồ Chí Minh']
    );
    await client.query(
      `INSERT INTO accounts (user_id, username, password_hash) VALUES ($1, $2, $3)`,
      [landlordRes.rows[0].id, 'chutro@nhatro.vn', landlordPass]
    );

    // 2. Tenants (matching client mockup)
    const t1 = await client.query<{ id: number }>(
      `INSERT INTO users (full_name, phone, cccd, hometown, role)
       VALUES ($1, $2, $3, $4, 'TENANT') RETURNING id`,
      ['Nguyễn Minh Anh', '0905128831', '079204001823', 'Bình Định']
    );
    await client.query(
      `INSERT INTO accounts (user_id, username, password_hash) VALUES ($1, $2, $3)`,
      [t1.rows[0].id, '0905128831', tenantPass]
    );

    const t2 = await client.query<{ id: number }>(
      `INSERT INTO users (full_name, phone, cccd, hometown, role)
       VALUES ($1, $2, $3, $4, 'TENANT') RETURNING id`,
      ['Trần Quốc Huy', '0938160942', '079199005624', 'Đà Nẵng']
    );
    await client.query(
      `INSERT INTO accounts (user_id, username, password_hash) VALUES ($1, $2, $3)`,
      [t2.rows[0].id, '0938160942', tenantPass]
    );

    const t3 = await client.query<{ id: number }>(
      `INSERT INTO users (full_name, phone, cccd, hometown, role)
       VALUES ($1, $2, $3, $4, 'TENANT') RETURNING id`,
      ['Lê Thanh Hà', '0982264410', '079201002918', 'Bến Tre']
    );
    await client.query(
      `INSERT INTO accounts (user_id, username, password_hash) VALUES ($1, $2, $3)`,
      [t3.rows[0].id, '0982264410', tenantPass]
    );

    // 3. Services
    const svcRes = await client.query<{ id: number; code: string; unit_price: number }>(
      `INSERT INTO services (code, name, unit, unit_price, is_metered) VALUES
       ('ELECTRIC', 'Tiền điện', 'kWh', 3500, TRUE),
       ('WATER', 'Tiền nước', 'm³', 18000, TRUE),
       ('INTERNET', 'Internet / Wi-Fi', 'tháng', 100000, FALSE),
       ('TRASH', 'Vệ sinh & Rác', 'tháng', 30000, FALSE)
       RETURNING id, code, unit_price`
    );
    const svcMap = new Map(svcRes.rows.map((s) => [s.code, s.id]));

    // 4. Rooms
    const r101 = await client.query<{ id: number }>(
      `INSERT INTO rooms (room_code, area_m2, base_price, max_occupants, status, description)
       VALUES ('P.101', 22, 3200000, 2, 'DANG_THUE', 'Phòng tầng 1 có gác lửng, ban công') RETURNING id`
    );
    const r102 = await client.query<{ id: number }>(
      `INSERT INTO rooms (room_code, area_m2, base_price, max_occupants, status, description)
       VALUES ('P.102', 20, 2800000, 2, 'SAP_TRA', 'Phòng tầng 1 cửa sổ thoáng') RETURNING id`
    );
    await client.query(
      `INSERT INTO rooms (room_code, area_m2, base_price, max_occupants, status, description)
       VALUES ('P.103', 21, 3000000, 2, 'TRONG', 'Phòng tầng 1 mới sơn sửa')`
    );
    const r201 = await client.query<{ id: number }>(
      `INSERT INTO rooms (room_code, area_m2, base_price, max_occupants, status, description)
       VALUES ('P.201', 26, 3500000, 3, 'DANG_THUE', 'Phòng tầng 2 rộng rãi, máy lạnh') RETURNING id`
    );
    await client.query(
      `INSERT INTO rooms (room_code, area_m2, base_price, max_occupants, status, description)
       VALUES ('P.202', 22, 3200000, 2, 'BAO_TRI', 'Đang bảo trì hệ thống ống nước')`
    );

    // 5. Contracts
    const c1 = await client.query<{ id: number }>(
      `INSERT INTO contracts (contract_code, room_id, tenant_id, start_date, end_date, monthly_rent, deposit_amount, status)
       VALUES ('HD-0261', $1, $2, '2025-08-12', '2026-08-12', 3200000, 3200000, 'HIEU_LUC') RETURNING id`,
      [r101.rows[0].id, t1.rows[0].id]
    );
    const c2 = await client.query<{ id: number }>(
      `INSERT INTO contracts (contract_code, room_id, tenant_id, start_date, end_date, monthly_rent, deposit_amount, status)
       VALUES ('HD-0248', $1, $2, '2025-06-01', '2026-05-23', 2800000, 2800000, 'SAP_HET_HAN') RETURNING id`,
      [r102.rows[0].id, t2.rows[0].id]
    );
    const c3 = await client.query<{ id: number }>(
      `INSERT INTO contracts (contract_code, room_id, tenant_id, start_date, end_date, monthly_rent, deposit_amount, status)
       VALUES ('HD-0274', $1, $2, '2025-11-16', '2026-11-16', 3500000, 3500000, 'HIEU_LUC') RETURNING id`,
      [r201.rows[0].id, t3.rows[0].id]
    );

    // Attach all 4 services to active contracts
    for (const cid of [c1.rows[0].id, c2.rows[0].id, c3.rows[0].id]) {
      for (const sid of svcMap.values()) {
        await client.query(
          `INSERT INTO contract_services (contract_id, service_id) VALUES ($1, $2)`,
          [cid, sid]
        );
      }
    }

    // 6. Roommates
    await client.query(
      `INSERT INTO roommates (contract_id, full_name, cccd, phone, hometown, relationship)
       VALUES ($1, 'Đỗ Hoàng Nam', '079203008712', '0933452011', 'Đồng Nai', 'Bạn ở ghép')`,
      [c1.rows[0].id]
    );

    // 7. Meter Readings (Tháng 5/2026)
    await client.query(
      `INSERT INTO meter_readings (room_id, contract_id, billing_month, billing_year, electric_old, electric_new, water_old, water_new)
       VALUES
       ($1, $2, 5, 2026, 1200, 1348, 80, 89),
       ($3, $4, 5, 2026, 940, 1055, 52, 60),
       ($5, $6, 5, 2026, 1510, 1650, 102, 110)`,
      [r101.rows[0].id, c1.rows[0].id, r102.rows[0].id, c2.rows[0].id, r201.rows[0].id, c3.rows[0].id]
    );

    // 8. Invoices (Tháng 5/2026)
    const inv1 = await client.query<{ id: number }>(
      `INSERT INTO invoices (invoice_code, contract_id, billing_month, billing_year, room_fee, service_total, total_amount, status, payment_method, paid_at)
       VALUES ('HD-0526-01', $1, 5, 2026, 3200000, 810000, 4010000, 'DA_THANH_TOAN', 'CHUYEN_KHOAN', NOW()) RETURNING id`,
      [c1.rows[0].id]
    );
    await client.query(
      `INSERT INTO invoice_items (invoice_id, service_id, service_name, unit, quantity, unit_price, amount) VALUES
       ($1, $2, 'Tiền điện', 'kWh', 148, 3500, 518000),
       ($1, $3, 'Tiền nước', 'm³', 9, 18000, 162000),
       ($1, $4, 'Internet / Wi-Fi', 'tháng', 1, 100000, 100000),
       ($1, $5, 'Vệ sinh & Rác', 'tháng', 1, 30000, 30000)`,
      [inv1.rows[0].id, svcMap.get('ELECTRIC'), svcMap.get('WATER'), svcMap.get('INTERNET'), svcMap.get('TRASH')]
    );

    const inv2 = await client.query<{ id: number }>(
      `INSERT INTO invoices (invoice_code, contract_id, billing_month, billing_year, room_fee, service_total, total_amount, status)
       VALUES ('HD-0526-02', $1, 5, 2026, 2800000, 676500, 3476500, 'CHUA_THANH_TOAN') RETURNING id`,
      [c2.rows[0].id]
    );
    await client.query(
      `INSERT INTO invoice_items (invoice_id, service_id, service_name, unit, quantity, unit_price, amount) VALUES
       ($1, $2, 'Tiền điện', 'kWh', 115, 3500, 402500),
       ($1, $3, 'Tiền nước', 'm³', 8, 18000, 144000),
       ($1, $4, 'Internet / Wi-Fi', 'tháng', 1, 100000, 100000),
       ($1, $5, 'Vệ sinh & Rác', 'tháng', 1, 30000, 30000)`,
      [inv2.rows[0].id, svcMap.get('ELECTRIC'), svcMap.get('WATER'), svcMap.get('INTERNET'), svcMap.get('TRASH')]
    );

    logger.info('Database seeded successfully');
  });
}

if (require.main === module) {
  seed()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      logger.error({ err }, 'Seed failed');
      await pool.end();
      process.exit(1);
    });
}
