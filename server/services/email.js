const nodemailer = require('nodemailer');

// Create reusable transporter object using SMTP transport or debug console fallback
const createTransporter = () => {
  const isTest = process.env.NODE_ENV === 'test';
  const hasSMTPConfig =
    !isTest &&
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS;

  if (hasSMTPConfig) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  // Fallback transporter that logs to console
  return {
    sendMail: async (mailOptions) => {
      console.log('\n=================== DUMMY EMAIL SENT ===================');
      console.log(`TO:      ${mailOptions.to}`);
      console.log(`SUBJECT: ${mailOptions.subject}`);
      console.log(`BODY:\n${mailOptions.html || mailOptions.text}`);
      if (mailOptions.attachments) {
        console.log(`ATTACHMENTS: ${mailOptions.attachments.map(a => a.filename).join(', ')}`);
      }
      console.log('========================================================\n');
      return { messageId: 'console-debug-mode-id' };
    },
  };
};

const transporter = createTransporter();

/**
 * Send OTP Code Email
 */
const sendOtpEmail = async (email, otpCode) => {
  const mailOptions = {
    from: `"Mobi HR" <${process.env.SMTP_FROM || 'no-reply@mobihr.com'}>`,
    to: email,
    subject: 'Mobi HR Security - Your Login OTP Code',
    html: `
      <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; padding: 24px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
        <h2 style="color: #7C3AED; margin-top: 0;">Mobi HR System</h2>
        <p style="font-size: 16px; color: #333;">Hello,</p>
        <p style="font-size: 16px; color: #333;">You have requested a secure login to Mobi HR. Use the verification code below to complete your login:</p>
        <div style="background-color: #F3F4F6; border-radius: 6px; padding: 16px; text-align: center; margin: 24px 0;">
          <span style="font-family: 'JetBrains Mono', monospace; font-size: 32px; font-weight: bold; color: #4F46E5; letter-spacing: 4px;">${otpCode}</span>
        </div>
        <p style="font-size: 14px; color: #666;">This code is valid for 5 minutes and can only be used once. Please do not share this OTP with anyone.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
        <p style="font-size: 12px; color: #999; text-align: center; margin-bottom: 0;">&copy; 2026 Mobi HR. India's Best Employee Management System.</p>
      </div>
    `,
  };

  return transporter.sendMail(mailOptions);
};

/**
 * Send Leave Request Status Update Email
 */
const sendLeaveStatusEmail = async (email, employeeName, leaveDetails) => {
  const { leaveType, startDate, endDate, status, rejectionReason } = leaveDetails;
  const formattedStart = new Date(startDate).toLocaleDateString('en-IN');
  const formattedEnd = new Date(endDate).toLocaleDateString('en-IN');
  const statusColor = status === 'Approved' ? '#10B981' : '#EF4444';

  const mailOptions = {
    from: `"Mobi HR" <${process.env.SMTP_FROM || 'no-reply@mobihr.com'}>`,
    to: email,
    subject: `Leave Application Update - ${status}`,
    html: `
      <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; padding: 24px;">
        <h2 style="color: #7C3AED; margin-top: 0;">Mobi HR</h2>
        <p style="font-size: 16px; color: #333;">Dear ${employeeName},</p>
        <p style="font-size: 16px; color: #333;">The status of your leave application has been updated.</p>
        <div style="border-left: 4px solid ${statusColor}; padding: 12px 16px; margin: 20px 0; background-color: #FAFAFA;">
          <p style="margin: 4px 0;"><strong>Leave Type:</strong> ${leaveType}</p>
          <p style="margin: 4px 0;"><strong>Duration:</strong> ${formattedStart} to ${formattedEnd}</p>
          <p style="margin: 4px 0;"><strong>Status:</strong> <span style="color: ${statusColor}; font-weight: bold;">${status}</span></p>
          ${status === 'Rejected' && rejectionReason ? `<p style="margin: 4px 0; color: #EF4444;"><strong>Reason:</strong> ${rejectionReason}</p>` : ''}
        </div>
        <p style="font-size: 14px; color: #666;">You can check your leave balances and history on your dashboard.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
        <p style="font-size: 12px; color: #999; text-align: center;">&copy; 2026 Mobi HR.</p>
      </div>
    `,
  };

  return transporter.sendMail(mailOptions);
};

/**
 * Send Payroll Payslip Email
 */
const sendPayslipEmail = async (email, employeeName, payrollDetails, pdfBuffer) => {
  const { month, year, netSalary } = payrollDetails;
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const monthName = monthNames[month - 1];
  const formattedNet = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(netSalary);

  const mailOptions = {
    from: `"Mobi HR" <${process.env.SMTP_FROM || 'no-reply@mobihr.com'}>`,
    to: email,
    subject: `Payslip for ${monthName} ${year} - Mobi HR`,
    html: `
      <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; padding: 24px;">
        <h2 style="color: #7C3AED; margin-top: 0;">Mobi HR Payroll</h2>
        <p style="font-size: 16px; color: #333;">Dear ${employeeName},</p>
        <p style="font-size: 16px; color: #333;">Your salary statement and payslip for <strong>${monthName} ${year}</strong> has been generated.</p>
        <div style="background-color: #EEF2F6; border-radius: 6px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0; font-size: 14px; color: #475569;">Net Salary Disbursed:</p>
          <p style="margin: 4px 0 0 0; font-size: 24px; font-weight: bold; color: #1E293B;">${formattedNet}</p>
        </div>
        <p style="font-size: 14px; color: #666;">We have attached a detailed itemized PDF payslip to this email for your records.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
        <p style="font-size: 12px; color: #999; text-align: center;">&copy; 2026 Mobi HR.</p>
      </div>
    `,
    attachments: [
      {
        filename: `Payslip_${employeeName.replace(/\s+/g, '_')}_${monthName}_${year}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  };

  return transporter.sendMail(mailOptions);
};

module.exports = { sendOtpEmail, sendLeaveStatusEmail, sendPayslipEmail };
