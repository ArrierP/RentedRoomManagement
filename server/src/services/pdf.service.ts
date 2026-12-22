import fs from 'fs';
import PDFDocument from 'pdfkit';

interface InvoicePdfData {
  invoice_code: string;
  room_code: string;
  contract_code: string;
  tenant_name: string;
  tenant_phone: string;
  billing_month: number;
  billing_year: number;
  room_fee: number;
  service_total: number;
  total_amount: number;
  status: string;
  payment_method: string | null;
  paid_at: string | Date | null;
  created_at: string | Date;
  items: Array<{
    service_name: string;
    unit: string;
    quantity: string | number;
    unit_price: number;
    amount: number;
  }>;
}

function formatVnd(amount: number): string {
  return `${Number(amount).toLocaleString('vi-VN')} đ`;
}

export function generateInvoicePdfBuffer(invoice: InvoicePdfData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const regularFontPath = 'C:\\Windows\\Fonts\\arial.ttf';
    const boldFontPath = 'C:\\Windows\\Fonts\\arialbd.ttf';
    const hasUnicodeFont = fs.existsSync(regularFontPath) && fs.existsSync(boldFontPath);

    if (hasUnicodeFont) {
      doc.registerFont('Regular', regularFontPath);
      doc.registerFont('Bold', boldFontPath);
      doc.font('Regular');
    } else {
      doc.registerFont('Regular', 'Helvetica');
      doc.registerFont('Bold', 'Helvetica-Bold');
      doc.font('Regular');
    }

    // Header
    doc.font('Bold').fontSize(18).text('PHIẾU BÁO TIỀN PHÒNG TRỌ', { align: 'center' });
    doc.moveDown(0.3);
    doc
      .font('Regular')
      .fontSize(11)
      .fillColor('#444444')
      .text(
        `Mã hóa đơn: ${invoice.invoice_code}   |   Kỳ thu: Tháng ${String(invoice.billing_month).padStart(2, '0')}/${invoice.billing_year}`,
        { align: 'center' }
      );
    doc.moveDown(1.2);
    doc.fillColor('#000000');

    // Tenant & Room info box
    const infoTop = doc.y;
    doc.rect(48, infoTop, 499, 76).stroke('#cccccc');
    doc.font('Bold').fontSize(11).text(`Phòng: ${invoice.room_code}`, 62, infoTop + 12);
    doc.font('Regular').text(`Hợp đồng: ${invoice.contract_code}`, 300, infoTop + 12);
    doc.text(`Khách thuê: ${invoice.tenant_name}`, 62, infoTop + 32);
    doc.text(`Số điện thoại: ${invoice.tenant_phone}`, 300, infoTop + 32);
    const statusLabel =
      invoice.status === 'DA_THANH_TOAN' ? 'Đã thanh toán' : 'Chưa thanh toán';
    doc.text(`Trạng thái: ${statusLabel}`, 62, infoTop + 52);
    if (invoice.payment_method) {
      const methodLabel =
        invoice.payment_method === 'CHUYEN_KHOAN' ? 'Chuyển khoản' : 'Tiền mặt';
      doc.text(`Hình thức: ${methodLabel}`, 300, infoTop + 52);
    }

    doc.y = infoTop + 94;

    // Table header
    const tableTop = doc.y;
    doc.font('Bold').fontSize(10.5);
    doc.rect(48, tableTop, 499, 24).fill('#f3f4f6');
    doc.fillColor('#111827');
    doc.text('Khoản mục', 58, tableTop + 7, { width: 190 });
    doc.text('Số lượng', 250, tableTop + 7, { width: 80, align: 'right' });
    doc.text('Đơn giá', 335, tableTop + 7, { width: 95, align: 'right' });
    doc.text('Thành tiền', 435, tableTop + 7, { width: 102, align: 'right' });

    let y = tableTop + 30;
    doc.font('Regular').fontSize(10.5).fillColor('#000000');

    // Room fee row
    doc.text('Tiền thuê phòng', 58, y, { width: 190 });
    doc.text('1 tháng', 250, y, { width: 80, align: 'right' });
    doc.text(formatVnd(invoice.room_fee), 335, y, { width: 95, align: 'right' });
    doc.text(formatVnd(invoice.room_fee), 435, y, { width: 102, align: 'right' });
    y += 22;

    // Service items
    for (const item of invoice.items) {
      doc.text(item.service_name, 58, y, { width: 190 });
      doc.text(`${Number(item.quantity)} ${item.unit}`, 250, y, {
        width: 80,
        align: 'right',
      });
      doc.text(formatVnd(item.unit_price), 335, y, { width: 95, align: 'right' });
      doc.text(formatVnd(item.amount), 435, y, { width: 102, align: 'right' });
      y += 22;
    }

    // Divider & Totals
    doc.moveTo(48, y + 6).lineTo(547, y + 6).stroke('#cccccc');
    y += 18;
    doc.font('Regular').text('Tổng tiền dịch vụ:', 280, y, { width: 145, align: 'right' });
    doc.text(formatVnd(invoice.service_total), 435, y, { width: 102, align: 'right' });
    y += 22;
    doc.font('Bold').fontSize(13).text('TỔNG CỘNG THANH TOÁN:', 230, y, {
      width: 195,
      align: 'right',
    });
    doc.text(formatVnd(invoice.total_amount), 435, y, { width: 102, align: 'right' });

    doc.moveDown(3);
    doc
      .font('Regular')
      .fontSize(9.5)
      .fillColor('#666666')
      .text(
        `Ngày xuất phiếu: ${new Date().toLocaleDateString('vi-VN')} — Hệ thống Quản lý Phòng trọ`,
        48,
        doc.y,
        { align: 'center' }
      );

    doc.end();
  });
}
