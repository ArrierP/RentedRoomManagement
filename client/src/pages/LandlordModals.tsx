import { useState, type FormEvent } from 'react';
import { Icon, ModalActions, ModalShell } from '../components/ui';
import { apiFetch, downloadInvoicePdf } from '../lib/api';
import { formatDate, formatVnd, invoiceStatusLabel, roomStatusLabel } from '../lib/format';
import type { Contract, Invoice, MeterRow, Occupant, PrimaryTenant, Room, RoomStatus } from '../types';

export function RoomModal({
  initial,
  tenants,
  close,
  onSaved,
  toast,
}: {
  initial?: Room | null;
  tenants: PrimaryTenant[];
  close: () => void;
  onSaved: () => void;
  toast: (msg: string) => void;
}) {
  const [form, setForm] = useState({
    roomCode: initial?.room_code ?? '',
    areaM2: String(initial?.area_m2 ?? '20'),
    basePrice: String(initial?.base_price ?? ''),
    maxOccupants: String(initial?.max_occupants ?? '2'),
    status: (initial?.status ?? 'TRONG') as RoomStatus,
    description: initial?.description ?? '',
    tenantId: initial?.tenant_id ? String(initial.tenant_id) : '',
  });
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        roomCode: form.roomCode.trim(),
        areaM2: Number(form.areaM2),
        basePrice: Number(form.basePrice),
        maxOccupants: Number(form.maxOccupants),
        status: form.tenantId ? 'DANG_THUE' : form.status,
        description: form.description.trim(),
        tenantId: form.tenantId ? Number(form.tenantId) : null,
      };
      if (initial) {
        await apiFetch(`/rooms/${initial.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        toast(`Đã cập nhật phòng ${payload.roomCode}`);
      } else {
        await apiFetch('/rooms', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast(`Đã thêm phòng ${payload.roomCode}`);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu phòng');
    }
  };

  return (
    <ModalShell title={initial ? `Sửa phòng ${initial.room_code}` : 'Thêm phòng mới'} close={close}>
      <form onSubmit={submit} noValidate>
        {error && <div className="form-alert">{error}</div>}
        <div className="form-grid">
          <label>
            Mã phòng *
            <input
              value={form.roomCode}
              onChange={(e) => setForm({ ...form, roomCode: e.target.value })}
              placeholder="Ví dụ: P.301"
              required
            />
          </label>
          <label>
            Diện tích (m²) *
            <input
              type="number"
              value={form.areaM2}
              onChange={(e) => setForm({ ...form, areaM2: e.target.value })}
              min={1}
              required
            />
          </label>
        </div>
        <div className="form-grid">
          <label>
            Giá thuê mỗi tháng (VNĐ) *
            <input
              type="number"
              value={form.basePrice}
              onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
              placeholder="3200000"
              min={0}
              required
            />
          </label>
          <label>
            Khách thuê (Người thuê chính)
            <select
              value={form.tenantId}
              onChange={(e) => setForm({ ...form, tenantId: e.target.value })}
            >
              <option value="">— Chưa có khách thuê —</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name} ({t.phone})
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-grid">
          <label>
            Số người tối đa
            <select
              value={form.maxOccupants}
              onChange={(e) => setForm({ ...form, maxOccupants: e.target.value })}
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} người
                </option>
              ))}
            </select>
          </label>
          <label>
            Trạng thái
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as RoomStatus })}
            >
              <option value="TRONG">Trống</option>
              <option value="DANG_THUE">Đang thuê</option>
              <option value="SAP_TRA">Sắp trả</option>
              <option value="BAO_TRI">Bảo trì</option>
            </select>
          </label>
        </div>
        <label>
          Mô tả
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Gác lửng, máy lạnh, ban công..."
          />
        </label>
        <ModalActions close={close} />
      </form>
    </ModalShell>
  );
}

export function RoomDetailModal({
  room,
  close,
  onEdit,
}: {
  room: Room;
  close: () => void;
  onEdit: () => void;
}) {
  return (
    <ModalShell title={`Chi tiết phòng ${room.room_code}`} close={close}>
      <div className="detail-hero">
        <strong>{room.room_code}</strong>
        <span className="tag">{roomStatusLabel[room.status]}</span>
      </div>
      <div className="detail-list">
        <div>
          <span>Khách thuê hiện tại</span>
          <strong>{room.tenant_name ?? 'Chưa có'}</strong>
        </div>
        <div>
          <span>Diện tích</span>
          <strong>{room.area_m2} m²</strong>
        </div>
        <div>
          <span>Giá thuê mỗi tháng</span>
          <strong>{formatVnd(room.base_price)}</strong>
        </div>
        <div>
          <span>Số người đang ở / tối đa</span>
          <strong>
            {room.current_occupants} / {room.max_occupants} người
          </strong>
        </div>
        <div>
          <span>Mô tả</span>
          <strong>{room.description || '—'}</strong>
        </div>
      </div>
      <div className="modal-actions">
        <button onClick={close}>Đóng</button>
        <button className="primary-button" onClick={onEdit}>
          <Icon name="edit" size={16} /> Chỉnh sửa
        </button>
      </div>
    </ModalShell>
  );
}

export function TenantModal({
  initial,
  rooms,
  close,
  onSaved,
  toast,
}: {
  initial?: Occupant | null;
  rooms: Room[];
  close: () => void;
  onSaved: () => void;
  toast: (msg: string) => void;
}) {
  const emptyRooms = rooms.filter((r) => r.status === 'TRONG');
  const [form, setForm] = useState({
    fullName: initial?.full_name ?? '',
    cccd: initial?.cccd ?? '',
    phone: initial?.phone ?? '',
    hometown: initial?.hometown ?? '',
    roomId: '',
    createAccount: true,
    password: '',
  });
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (initial) {
        await apiFetch(`/tenants/${initial.record_id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            fullName: form.fullName.trim(),
            cccd: form.cccd.trim(),
            phone: form.phone.trim(),
            hometown: form.hometown.trim(),
          }),
        });
        toast(`Đã cập nhật thông tin ${form.fullName}`);
      } else {
        await apiFetch('/tenants', {
          method: 'POST',
          body: JSON.stringify({
            fullName: form.fullName.trim(),
            cccd: form.cccd.trim(),
            phone: form.phone.trim(),
            hometown: form.hometown.trim(),
            roomId: form.roomId ? Number(form.roomId) : null,
            createAccount: form.createAccount,
            password: form.password || undefined,
          }),
        });
        toast('Đã thêm khách thuê mới');
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu khách thuê');
    }
  };

  return (
    <ModalShell title={initial ? `Sửa hồ sơ ${initial.full_name}` : 'Thêm khách thuê mới'} close={close}>
      <form onSubmit={submit} noValidate>
        {error && <div className="form-alert">{error}</div>}
        <label>
          Họ và tên *
          <input
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            placeholder="Nguyễn Văn A"
            required
          />
        </label>
        <div className="form-grid">
          <label>
            Số CCCD (12 số) *
            <input
              value={form.cccd}
              onChange={(e) => setForm({ ...form, cccd: e.target.value })}
              placeholder="079204001234"
              required
            />
          </label>
          <label>
            Số điện thoại *
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="0901234567"
              required
            />
          </label>
        </div>
        <div className={initial ? '' : 'form-grid'}>
          <label>
            Quê quán
            <input
              value={form.hometown}
              onChange={(e) => setForm({ ...form, hometown: e.target.value })}
              placeholder="TP. Hồ Chí Minh"
            />
          </label>
          {!initial && (
            <label>
              Gán vào phòng trống (tùy chọn)
              <select
                value={form.roomId}
                onChange={(e) => setForm({ ...form, roomId: e.target.value })}
              >
                <option value="">— Chưa gán phòng —</option>
                {emptyRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.room_code} ({formatVnd(r.base_price)})
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {!initial && (
          <>
            <label className="check-label">
              <input
                type="checkbox"
                checked={form.createAccount}
                onChange={(e) => setForm({ ...form, createAccount: e.target.checked })}
              />
              <span>Tạo tài khoản đăng nhập cho khách (SĐT làm tên đăng nhập)</span>
            </label>
            {form.createAccount && (
              <label>
                Mật khẩu mặc định (để trống = 123456)
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Tối thiểu 6 ký tự"
                />
              </label>
            )}
          </>
        )}
        <ModalActions close={close} />
      </form>
    </ModalShell>
  );
}

export function RoommateModal({
  initial,
  contracts,
  close,
  onSaved,
  toast,
}: {
  initial?: Occupant | null;
  contracts: Contract[];
  close: () => void;
  onSaved: () => void;
  toast: (msg: string) => void;
}) {
  const activeContracts = contracts.filter((c) => c.status !== 'DA_THANH_LY');
  const [form, setForm] = useState({
    contractId: String(initial?.contract_id ?? activeContracts[0]?.id ?? ''),
    fullName: initial?.full_name ?? '',
    cccd: initial?.cccd ?? '',
    phone: initial?.phone ?? '',
    hometown: initial?.hometown ?? '',
    relationship: 'Bạn ở ghép',
  });
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (initial) {
        await apiFetch(`/tenants/roommates/${initial.record_id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            fullName: form.fullName.trim(),
            cccd: form.cccd.trim(),
            phone: form.phone.trim(),
            hometown: form.hometown.trim(),
            relationship: form.relationship.trim(),
          }),
        });
        toast(`Đã cập nhật người ở ghép ${form.fullName}`);
      } else {
        await apiFetch('/tenants/roommates', {
          method: 'POST',
          body: JSON.stringify({
            contractId: Number(form.contractId),
            fullName: form.fullName.trim(),
            cccd: form.cccd.trim(),
            phone: form.phone.trim(),
            hometown: form.hometown.trim(),
            relationship: form.relationship.trim(),
          }),
        });
        toast('Đã thêm người ở ghép');
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu người ở ghép');
    }
  };

  return (
    <ModalShell
      title={initial ? `Sửa người ở ghép ${initial.full_name}` : 'Thêm người ở ghép (Kiểm tra R2)'}
      close={close}
    >
      <form onSubmit={submit} noValidate>
        {error && <div className="form-alert">{error}</div>}
        {!initial && (
          <label>
            Phòng / Hợp đồng *
            <select
              value={form.contractId}
              onChange={(e) => setForm({ ...form, contractId: e.target.value })}
              required
            >
              {activeContracts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.room_code} — {c.tenant_name} ({c.current_occupants}/{c.max_occupants} người)
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Họ và tên *
          <input
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            required
          />
        </label>
        <div className="form-grid">
          <label>
            CCCD (12 số) *
            <input
              value={form.cccd}
              onChange={(e) => setForm({ ...form, cccd: e.target.value })}
              required
            />
          </label>
          <label>
            Số điện thoại *
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
          </label>
        </div>
        <div className="form-grid">
          <label>
            Quê quán
            <input
              value={form.hometown}
              onChange={(e) => setForm({ ...form, hometown: e.target.value })}
            />
          </label>
          <label>
            Quan hệ
            <input
              value={form.relationship}
              onChange={(e) => setForm({ ...form, relationship: e.target.value })}
            />
          </label>
        </div>
        <ModalActions close={close} />
      </form>
    </ModalShell>
  );
}

export function ContractModal({
  rooms,
  tenants,
  close,
  onSaved,
  toast,
}: {
  rooms: Room[];
  tenants: PrimaryTenant[];
  close: () => void;
  onSaved: () => void;
  toast: (msg: string) => void;
}) {
  const emptyRooms = rooms.filter((r) => r.status === 'TRONG');
  const today = new Date().toISOString().slice(0, 10);
  const nextYear = new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10);
  const [form, setForm] = useState({
    roomId: String(emptyRooms[0]?.id ?? ''),
    tenantId: String(tenants[0]?.id ?? ''),
    startDate: today,
    endDate: nextYear,
    monthlyRent: String(emptyRooms[0]?.base_price ?? 3000000),
    depositAmount: String(emptyRooms[0]?.base_price ?? 3000000),
  });
  const [error, setError] = useState('');

  const handleRoomChange = (roomId: string) => {
    const r = emptyRooms.find((x) => String(x.id) === roomId);
    setForm({
      ...form,
      roomId,
      monthlyRent: String(r?.base_price ?? form.monthlyRent),
      depositAmount: String(r?.base_price ?? form.depositAmount),
    });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/contracts', {
        method: 'POST',
        body: JSON.stringify({
          roomId: Number(form.roomId),
          tenantId: Number(form.tenantId),
          startDate: form.startDate,
          endDate: form.endDate,
          monthlyRent: Number(form.monthlyRent),
          depositAmount: Number(form.depositAmount),
        }),
      });
      toast('Đã lập hợp đồng mới và chuyển phòng sang Đang thuê');
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lập hợp đồng');
    }
  };

  return (
    <ModalShell title="Lập hợp đồng thuê mới" close={close}>
      <form onSubmit={submit} noValidate>
        {error && <div className="form-alert">{error}</div>}
        <div className="form-grid">
          <label>
            Phòng trống (BR02) *
            <select
              value={form.roomId}
              onChange={(e) => handleRoomChange(e.target.value)}
              required
            >
              {emptyRooms.length === 0 ? (
                <option value="">Không có phòng trống</option>
              ) : (
                emptyRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.room_code} ({formatVnd(r.base_price)})
                  </option>
                ))
              )}
            </select>
          </label>
          <label>
            Khách thuê *
            <select
              value={form.tenantId}
              onChange={(e) => setForm({ ...form, tenantId: e.target.value })}
              required
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name} — {t.phone}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-grid">
          <label>
            Ngày bắt đầu *
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              required
            />
          </label>
          <label>
            Ngày kết thúc *
            <input
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              required
            />
          </label>
        </div>
        <div className="form-grid">
          <label>
            Giá thuê hàng tháng *
            <input
              type="number"
              value={form.monthlyRent}
              onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })}
              required
            />
          </label>
          <label>
            Tiền đặt cọc *
            <input
              type="number"
              value={form.depositAmount}
              onChange={(e) => setForm({ ...form, depositAmount: e.target.value })}
              required
            />
          </label>
        </div>
        <ModalActions close={close} disabled={emptyRooms.length === 0} />
      </form>
    </ModalShell>
  );
}

export function RenewModal({
  contract,
  close,
  onSaved,
  toast,
}: {
  contract: Contract;
  close: () => void;
  onSaved: () => void;
  toast: (msg: string) => void;
}) {
  const [endDate, setEndDate] = useState(contract.end_date.slice(0, 10));
  const [monthlyRent, setMonthlyRent] = useState(String(contract.monthly_rent));
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/contracts/${contract.id}/renew`, {
        method: 'PATCH',
        body: JSON.stringify({ endDate, monthlyRent: Number(monthlyRent) }),
      });
      toast(`Đã gia hạn hợp đồng ${contract.contract_code}`);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gia hạn');
    }
  };

  return (
    <ModalShell title={`Gia hạn ${contract.contract_code}`} close={close}>
      <form onSubmit={submit} noValidate>
        {error && <div className="form-alert">{error}</div>}
        <div className="detail-summary">
          <span>
            Phòng <strong>{contract.room_code}</strong>
          </span>
          <span>
            Khách thuê <strong>{contract.tenant_name}</strong>
          </span>
        </div>
        <label>
          Thời hạn hiện tại
          <input
            value={`${formatDate(contract.start_date)} — ${formatDate(contract.end_date)}`}
            readOnly
          />
        </label>
        <div className="form-grid">
          <label>
            Ngày kết thúc mới *
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
            />
          </label>
          <label>
            Giá thuê mới
            <input
              type="number"
              value={monthlyRent}
              onChange={(e) => setMonthlyRent(e.target.value)}
              required
            />
          </label>
        </div>
        <ModalActions close={close} />
      </form>
    </ModalShell>
  );
}

export function LiquidateModal({
  contract,
  close,
  onSaved,
  toast,
}: {
  contract: Contract;
  close: () => void;
  onSaved: () => void;
  toast: (msg: string) => void;
}) {
  const [liquidationDate, setLiquidationDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [deductionAmount, setDeductionAmount] = useState('0');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const refund = contract.deposit_amount - Number(deductionAmount || 0);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/contracts/${contract.id}/liquidate`, {
        method: 'POST',
        body: JSON.stringify({
          liquidationDate,
          deductionAmount: Number(deductionAmount || 0),
          note,
        }),
      });
      toast(`Đã thanh lý hợp đồng ${contract.contract_code}. Phòng ${contract.room_code} đã về trạng thái Trống.`);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thanh lý hợp đồng');
    }
  };

  return (
    <ModalShell title={`Thanh lý hợp đồng ${contract.contract_code}`} close={close}>
      <form onSubmit={submit} noValidate>
        {error && <div className="form-alert">{error}</div>}
        <div className="detail-summary">
          <span>
            Phòng <strong>{contract.room_code}</strong>
          </span>
          <span>
            Tiền cọc ban đầu <strong>{formatVnd(contract.deposit_amount)}</strong>
          </span>
        </div>
        <div className="form-grid">
          <label>
            Ngày thanh lý *
            <input
              type="date"
              value={liquidationDate}
              onChange={(e) => setLiquidationDate(e.target.value)}
              required
            />
          </label>
          <label>
            Khoản khấu trừ (hư hỏng/điện nước cuối)
            <input
              type="number"
              min={0}
              value={deductionAmount}
              onChange={(e) => setDeductionAmount(e.target.value)}
            />
          </label>
        </div>
        <label>
          Ghi chú thanh lý
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Hiện trạng phòng, lý do khấu trừ..."
          />
        </label>
        <div className="calculation">
          <span>{refund >= 0 ? 'Tiền hoàn cọc cho khách:' : 'Khách cần đóng thêm:'}</span>
          <strong>{formatVnd(Math.abs(refund))}</strong>
        </div>
        <ModalActions close={close} submitLabel="Hoàn tất thanh lý" />
      </form>
    </ModalShell>
  );
}

export function MeterModal({
  meters,
  month,
  year,
  initialRow,
  close,
  onSaved,
  toast,
}: {
  meters: MeterRow[];
  month: number;
  year: number;
  initialRow?: MeterRow | null;
  close: () => void;
  onSaved: () => void;
  toast: (msg: string) => void;
}) {
  const [roomId, setRoomId] = useState(String(initialRow?.room_id ?? meters[0]?.room_id ?? ''));
  const selected = meters.find((m) => String(m.room_id) === roomId) ?? initialRow ?? null;

  const [electricOld, setElectricOld] = useState(String(selected?.electric_old ?? 0));
  const [electricNew, setElectricNew] = useState(
    selected?.electric_new !== null && selected?.electric_new !== undefined
      ? String(selected.electric_new)
      : ''
  );
  const [waterOld, setWaterOld] = useState(String(selected?.water_old ?? 0));
  const [waterNew, setWaterNew] = useState(
    selected?.water_new !== null && selected?.water_new !== undefined
      ? String(selected.water_new)
      : ''
  );
  const [error, setError] = useState('');

  const handleRoomChange = (nextRoomId: string) => {
    setRoomId(nextRoomId);
    const m = meters.find((x) => String(x.room_id) === nextRoomId);
    setElectricOld(String(m?.electric_old ?? 0));
    setElectricNew(m?.electric_new != null ? String(m.electric_new) : '');
    setWaterOld(String(m?.water_old ?? 0));
    setWaterNew(m?.water_new != null ? String(m.water_new) : '');
  };

  const elecUse =
    electricNew !== '' && Number(electricNew) >= Number(electricOld)
      ? Number(electricNew) - Number(electricOld)
      : 0;
  const waterUse =
    waterNew !== '' && Number(waterNew) >= Number(waterOld)
      ? Number(waterNew) - Number(waterOld)
      : 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/meters', {
        method: 'POST',
        body: JSON.stringify({
          roomId: Number(roomId),
          billingMonth: month,
          billingYear: year,
          electricOld: Number(electricOld),
          electricNew: Number(electricNew),
          waterOld: Number(waterOld),
          waterNew: Number(waterNew),
        }),
      });
      toast(`Đã ghi chỉ số điện nước kỳ ${String(month).padStart(2, '0')}/${year}`);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể ghi chỉ số');
    }
  };

  return (
    <ModalShell title={`Ghi chỉ số kỳ ${String(month).padStart(2, '0')}/${year}`} close={close}>
      <form onSubmit={submit} noValidate>
        {error && <div className="form-alert">{error}</div>}
        <label>
          Phòng *
          <select value={roomId} onChange={(e) => handleRoomChange(e.target.value)} required>
            {meters.map((m) => (
              <option key={m.room_id} value={m.room_id}>
                {m.room_code} — {m.tenant_name}
              </option>
            ))}
          </select>
        </label>
        <div className="form-grid">
          <label>
            Chỉ số điện cũ
            <input
              type="number"
              value={electricOld}
              onChange={(e) => setElectricOld(e.target.value)}
              min={0}
              required
            />
          </label>
          <label>
            Chỉ số điện mới *
            <input
              type="number"
              value={electricNew}
              onChange={(e) => setElectricNew(e.target.value)}
              min={Number(electricOld)}
              required
            />
          </label>
        </div>
        <div className="form-grid">
          <label>
            Chỉ số nước cũ
            <input
              type="number"
              value={waterOld}
              onChange={(e) => setWaterOld(e.target.value)}
              min={0}
              required
            />
          </label>
          <label>
            Chỉ số nước mới *
            <input
              type="number"
              value={waterNew}
              onChange={(e) => setWaterNew(e.target.value)}
              min={Number(waterOld)}
              required
            />
          </label>
        </div>
        <div className="calculation">
          <span>
            Điện: <strong>{elecUse} kWh</strong>
          </span>
          <span>
            Nước: <strong>{waterUse} m³</strong>
          </span>
        </div>
        <ModalActions close={close} />
      </form>
    </ModalShell>
  );
}

export function InvoiceModal({
  contracts,
  close,
  onSaved,
  toast,
}: {
  contracts: Contract[];
  close: () => void;
  onSaved: () => void;
  toast: (msg: string) => void;
}) {
  const activeContracts = contracts.filter((c) => c.status !== 'DA_THANH_LY');
  const now = new Date();
  const [contractId, setContractId] = useState(String(activeContracts[0]?.id ?? ''));
  const [period, setPeriod] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  );
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const [y, m] = period.split('-').map(Number);
    try {
      await apiFetch('/invoices/generate', {
        method: 'POST',
        body: JSON.stringify({
          contractId: Number(contractId),
          billingMonth: m,
          billingYear: y,
        }),
      });
      toast('Đã lập hóa đơn tháng thành công');
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lập hóa đơn');
    }
  };

  return (
    <ModalShell title="Lập hóa đơn tháng (Tự động tính điện nước)" close={close}>
      <form onSubmit={submit} noValidate>
        {error && <div className="form-alert">{error}</div>}
        <label>
          Phòng / Hợp đồng *
          <select value={contractId} onChange={(e) => setContractId(e.target.value)} required>
            {activeContracts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.room_code} — {c.tenant_name} ({formatVnd(c.monthly_rent)})
              </option>
            ))}
          </select>
        </label>
        <label>
          Kỳ hóa đơn *
          <input
            type="month"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            required
          />
        </label>
        <p className="confirm-note">
          Hệ thống sẽ tự động lấy chỉ số điện nước đã chốt của kỳ này để tính thành tiền.
        </p>
        <ModalActions close={close} submitLabel="Lập hóa đơn" />
      </form>
    </ModalShell>
  );
}

export function InvoiceDetailModal({
  invoice,
  close,
  toast,
}: {
  invoice: Invoice;
  close: () => void;
  toast: (msg: string) => void;
}) {
  const handlePdf = async () => {
    try {
      await downloadInvoicePdf(invoice.id, invoice.invoice_code);
      toast(`Đã tải file ${invoice.invoice_code}.pdf`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể tải PDF');
    }
  };

  return (
    <ModalShell title={`Phiếu thu ${invoice.invoice_code}`} close={close}>
      <div className="receipt-head">
        <div>
          <span>PHÒNG · KHÁCH THUÊ</span>
          <strong>
            {invoice.room_code} — {invoice.tenant_name}
          </strong>
        </div>
        <div>
          <span>KỲ THANH TOÁN</span>
          <strong>
            {String(invoice.billing_month).padStart(2, '0')}/{invoice.billing_year}
          </strong>
        </div>
      </div>
      <div className="receipt-lines">
        <div>
          <span>Tiền thuê phòng</span>
          <strong>{formatVnd(invoice.room_fee)}</strong>
        </div>
        {invoice.items?.map((item) => (
          <div key={item.id}>
            <span>
              {item.service_name} ({Number(item.quantity)} {item.unit} ×{' '}
              {formatVnd(item.unit_price)})
            </span>
            <strong>{formatVnd(item.amount)}</strong>
          </div>
        ))}
        <div className="receipt-total">
          <span>Tổng cộng</span>
          <strong>{formatVnd(invoice.total_amount)}</strong>
        </div>
      </div>
      <div className="receipt-status">
        <span>Trạng thái</span>
        <span className="tag">{invoiceStatusLabel[invoice.status]}</span>
      </div>
      <div className="modal-actions">
        <button onClick={close}>Đóng</button>
        <button className="primary-button" onClick={() => void handlePdf()}>
          <Icon name="print" size={16} /> Tải PDF (Server)
        </button>
      </div>
    </ModalShell>
  );
}

export function PayInvoiceModal({
  invoice,
  close,
  onSaved,
  toast,
}: {
  invoice: Invoice;
  close: () => void;
  onSaved: () => void;
  toast: (msg: string) => void;
}) {
  const [paymentMethod, setPaymentMethod] = useState<'TIEN_MAT' | 'CHUYEN_KHOAN'>(
    'CHUYEN_KHOAN'
  );
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/invoices/${invoice.id}/pay`, {
        method: 'POST',
        body: JSON.stringify({
          paymentMethod,
          paidAmount: invoice.total_amount,
        }),
      });
      toast(`Đã xác nhận thanh toán hóa đơn ${invoice.invoice_code}`);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xác nhận thanh toán');
    }
  };

  return (
    <ModalShell title={`Xác nhận thu tiền ${invoice.invoice_code}`} close={close}>
      <form onSubmit={submit}>
        {error && <div className="form-alert">{error}</div>}
        <div className="detail-summary">
          <span>
            Phòng <strong>{invoice.room_code}</strong> ({invoice.tenant_name})
          </span>
          <span>
            Tổng tiền <strong>{formatVnd(invoice.total_amount)}</strong>
          </span>
        </div>
        <label>
          Hình thức thanh toán
          <select
            value={paymentMethod}
            onChange={(e) =>
              setPaymentMethod(e.target.value as 'TIEN_MAT' | 'CHUYEN_KHOAN')
            }
          >
            <option value="CHUYEN_KHOAN">Chuyển khoản</option>
            <option value="TIEN_MAT">Tiền mặt</option>
          </select>
        </label>
        <ModalActions close={close} submitLabel="Xác nhận đã thu đủ" />
      </form>
    </ModalShell>
  );
}
