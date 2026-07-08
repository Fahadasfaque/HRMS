const PDFDocument = require('pdfkit');

/**
 * Generates an itemized payslip PDF as a Buffer.
 * @param {Object} payroll - The Payroll document.
 * @param {Object} employee - The Employee document (populated with department and position).
 * @returns {Promise<Buffer>}
 */
const generatePayslipPdf = (payroll, employee) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const buffers = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });
      doc.on('error', (err) => reject(err));

      // Color Palette
      const primaryColor = '#4F46E5'; // Indigo
      const secondaryColor = '#7C3AED'; // Violet
      const darkColor = '#1F2937'; // Slate
      const lightBg = '#F3F4F6'; // Light Gray
      const borderLine = '#E5E7EB';

      // --- 1. HEADER SECTION ---
      doc.rect(0, 0, 595, 120).fill(primaryColor);
      
      doc.fillColor('#FFFFFF')
         .font('Helvetica-Bold')
         .fontSize(24)
         .text('MOBI HR', 50, 40)
         .fontSize(10)
         .font('Helvetica')
         .text("India's Reference Employee Management System", 50, 68);

      const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      const monthName = monthNames[payroll.month - 1];

      doc.fillColor('#FFFFFF')
         .font('Helvetica-Bold')
         .fontSize(16)
         .text('PAYSLIP STATEMENT', 380, 40, { align: 'right', width: 165 })
         .fontSize(10)
         .font('Helvetica')
         .text(`Pay Period: ${monthName} ${payroll.year}`, 380, 65, { align: 'right', width: 165 });

      // --- 2. EMPLOYEE DETAILS GRID ---
      doc.y = 150;
      doc.fillColor(darkColor).font('Helvetica-Bold').fontSize(12).text('Employee Summary', 50, 140);
      doc.moveTo(50, 155).lineTo(545, 155).strokeColor(borderLine).stroke();

      // Left Column
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#4B5563')
         .text('Employee Name:', 50, 170)
         .text('Employee ID:', 50, 185)
         .text('Department:', 50, 200)
         .text('Designation:', 50, 215);

      doc.font('Helvetica').fillColor(darkColor)
         .text(`${employee.firstName} ${employee.lastName}`, 150, 170)
         .text(employee._id.toString().toUpperCase().slice(-8), 150, 185)
         .text(employee.department ? employee.department.name : 'N/A', 150, 200)
         .text(employee.position ? employee.position.title : 'N/A', 150, 215);

      // Right Column
      doc.font('Helvetica-Bold').fillColor('#4B5563')
         .text('Statement Date:', 330, 170)
         .text('Status:', 330, 185)
         .text('Payment Mode:', 330, 200)
         .text('Joining Date:', 330, 215);

      const statusColor = payroll.status === 'Paid' ? '#10B981' : '#EF4444';
      const joiningStr = employee.joiningDate ? new Date(employee.joiningDate).toLocaleDateString('en-IN') : 'N/A';

      doc.font('Helvetica').fillColor(darkColor)
         .text(new Date(payroll.createdAt || Date.now()).toLocaleDateString('en-IN'), 430, 170)
         .fillColor(statusColor).font('Helvetica-Bold').text(payroll.status.toUpperCase(), 430, 185).fillColor(darkColor).font('Helvetica')
         .text('Bank Transfer', 430, 200)
         .text(joiningStr, 430, 215);

      // --- 3. ITEMIZATION TABLES ---
      doc.y = 250;
      doc.fillColor(darkColor).font('Helvetica-Bold').fontSize(12).text('Earnings & Deductions Breakdown', 50, 250);
      doc.moveTo(50, 265).lineTo(545, 265).strokeColor(borderLine).stroke();

      // Headers
      doc.rect(50, 275, 240, 20).fill(lightBg);
      doc.fillColor(darkColor).font('Helvetica-Bold').fontSize(9).text('Earnings / Allowances', 60, 281);
      doc.text('Amount (INR)', 210, 281, { align: 'right', width: 70 });

      doc.rect(305, 275, 240, 20).fill(lightBg);
      doc.fillColor(darkColor).font('Helvetica-Bold').fontSize(9).text('Deductions', 315, 281);
      doc.text('Amount (INR)', 465, 281, { align: 'right', width: 70 });

      let currentY = 305;
      
      // Calculate Total Allowances and list details
      let totalAllowances = 0;
      const earningsList = [
        { type: 'Basic Salary', amount: payroll.basicSalary },
        ...(payroll.allowances || [])
      ];

      // Calculate Total Deductions and list details
      let totalDeductions = 0;
      const deductionsList = payroll.deductions || [];

      const maxRows = Math.max(earningsList.length, deductionsList.length);

      for (let i = 0; i < maxRows; i++) {
        // Draw horizontal grid line
        doc.moveTo(50, currentY + 15).lineTo(545, currentY + 15).strokeColor('#F3F4F6').lineWidth(1).stroke();

        // Earnings Column
        if (i < earningsList.length) {
          const item = earningsList[i];
          doc.fillColor(darkColor).font('Helvetica').fontSize(9)
             .text(item.type, 60, currentY)
             .text(item.amount.toFixed(2), 210, currentY, { align: 'right', width: 70 });
          totalAllowances += item.amount;
        }

        // Deductions Column
        if (i < deductionsList.length) {
          const item = deductionsList[i];
          doc.fillColor(darkColor).font('Helvetica').fontSize(9)
             .text(item.type, 315, currentY)
             .text(item.amount.toFixed(2), 465, currentY, { align: 'right', width: 70 });
          totalDeductions += item.amount;
        }

        currentY += 20;
      }

      // --- 4. SUMMARY BAR ---
      doc.y = currentY + 10;
      doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor(primaryColor).lineWidth(1.5).stroke();

      doc.y = doc.y + 10;
      doc.font('Helvetica-Bold').fontSize(9)
         .text('Total Gross Earnings:', 50, doc.y)
         .text(totalAllowances.toFixed(2), 210, doc.y, { align: 'right', width: 70 })
         .text('Total Deductions:', 305, doc.y)
         .text(totalDeductions.toFixed(2), 465, doc.y, { align: 'right', width: 70 });

      // Net Pay Highlight Block
      doc.y = doc.y + 30;
      doc.rect(50, doc.y, 495, 45).fill(secondaryColor);
      
      const formattedNet = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
      }).format(payroll.netSalary);

      doc.fillColor('#FFFFFF')
         .font('Helvetica-Bold')
         .fontSize(10)
         .text('NET SALARY DISBURSED', 70, doc.y + 17)
         .fontSize(16)
         .text(formattedNet, 300, doc.y + 13, { align: 'right', width: 220 });

      // --- 5. SIGN-OFF & FOOTER ---
      doc.y = doc.y + 80;
      doc.fillColor('#7E8B9B')
         .font('Helvetica-Oblique')
         .fontSize(8)
         .text('Note: This is a system-generated salary slip and does not require a physical signature.', 50, doc.y);

      doc.fillColor('#9CA3AF')
         .font('Helvetica')
         .fontSize(8)
         .text('If you have questions regarding these disbursements, please contact the HR or Finance team.', 50, doc.y + 12);

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = { generatePayslipPdf };
