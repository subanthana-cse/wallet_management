const PDFDocument = require('pdfkit');

function generateCSV(data, headers) {
  if (!data || !data.length) {
    return headers.join(',') + '\n';
  }

  const csvRows = [];
  csvRows.push(headers.join(','));

  for (const row of data) {
    const values = headers.map(header => {
      const val = row[header] !== undefined && row[header] !== null ? String(row[header]) : '';
      const escaped = val.replace(/"/g, '""');
      return `"${escaped}"`;
    });
    csvRows.push(values.join(','));
  }

  return csvRows.join('\n');
}

function generatePDFReport(title, subtitle, transactions, summary = null) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const buffers = [];

    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      const pdfData = Buffer.concat(buffers);
      resolve(pdfData);
    });
    doc.on('error', reject);

    // Header Branding
    doc.fillColor('#4F46E5').fontSize(22).text('DIGITAL WALLET SYSTEM', { align: 'left' });
    doc.fillColor('#6B7280').fontSize(14).text(title, { align: 'left' });
    doc.fontSize(10).text(`Generated on: ${new Date().toLocaleString()}`, { align: 'left' });
    doc.moveDown(1);

    if (subtitle) {
      doc.fillColor('#374151').fontSize(11).text(subtitle);
      doc.moveDown(1);
    }

    // Summary Box if provided
    if (summary) {
      doc.rect(40, doc.y, 515, 60).fill('#F3F4F6').stroke('#E5E7EB');
      doc.moveUp();
      doc.fillColor('#111827').fontSize(11).text(`Total Volume: INR ${summary.totalVolume || 0}  |  Total Transactions: ${summary.totalCount || 0}`, 50, doc.y + 10);
      doc.fillColor('#059669').text(`Deposits: INR ${summary.totalDeposits || 0}`, 50, doc.y + 5);
      doc.fillColor('#DC2626').text(`Withdrawals: INR ${summary.totalWithdrawals || 0}`, 220, doc.y - 12);
      doc.moveDown(3);
    }

    // Table Header
    const tableTop = doc.y;
    doc.fillColor('#1F2937').fontSize(10).font('Helvetica-Bold');
    doc.text('Ref Number', 40, tableTop);
    doc.text('Type', 170, tableTop);
    doc.text('Amount (INR)', 250, tableTop);
    doc.text('Status', 360, tableTop);
    doc.text('Date', 450, tableTop);

    doc.moveTo(40, tableTop + 15).lineTo(555, tableTop + 15).stroke('#D1D5DB');

    let y = tableTop + 22;
    doc.font('Helvetica').fontSize(9).fillColor('#374151');

    transactions.forEach((tx) => {
      if (y > 750) {
        doc.addPage();
        y = 50;
      }
      doc.text(tx.transaction_ref || `TXN-${tx.id}`, 40, y);
      doc.text(tx.type, 170, y);
      doc.text(Number(tx.amount).toFixed(2), 250, y);
      doc.text(tx.status, 360, y);
      doc.text(new Date(tx.created_at).toLocaleDateString(), 450, y);
      y += 18;
    });

    doc.end();
  });
}

module.exports = {
  generateCSV,
  generatePDFReport
};
