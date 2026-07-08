const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const User = require('../models/User');
const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Position = require('../models/Position');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Payroll = require('../models/Payroll');
const Otp = require('../models/Otp');
const Holiday = require('../models/Holiday');

const seedData = async () => {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/mobi_hr');
    console.log('Database connected.');

    // Clear all existing collections
    console.log('Cleaning existing database collections...');
    await User.deleteMany({});
    await Employee.deleteMany({});
    await Department.deleteMany({});
    await Position.deleteMany({});
    await Attendance.deleteMany({});
    await Leave.deleteMany({});
    await Payroll.deleteMany({});
    await Otp.deleteMany({});
    await Holiday.deleteMany({});
    console.log('Database cleaned.');

    // 1. Create Login Users
    console.log('Seeding Users...');
    const adminUser = await User.create({
      email: 'admin@mobihr.com',
      password: 'Password123',
      role: 'Admin',
      isOtpEnabled: true,
    });

    const managerUser = await User.create({
      email: 'manager@mobihr.com',
      password: 'Password123',
      role: 'Manager',
      isOtpEnabled: true,
    });

    const employeeUser = await User.create({
      email: 'employee@mobihr.com',
      password: 'Password123',
      role: 'Employee',
      isOtpEnabled: true,
    });

    // Extra team members
    const user4 = await User.create({ email: 'rahul@mobihr.com', password: 'Password123', role: 'Employee' });
    const user5 = await User.create({ email: 'priya@mobihr.com', password: 'Password123', role: 'Employee' });
    const user6 = await User.create({ email: 'amit@mobihr.com', password: 'Password123', role: 'Employee' });

    // 2. Create Departments
    console.log('Seeding Departments...');
    const deptHR = await Department.create({ name: 'Human Resources' });
    const deptEng = await Department.create({ name: 'Engineering' });
    const deptMktg = await Department.create({ name: 'Marketing' });

    // 3. Create Positions
    console.log('Seeding Positions...');
    const posHRHead = await Position.create({ title: 'HR Director', department: deptHR._id });
    const posHRSpecialist = await Position.create({ title: 'HR Specialist', department: deptHR._id });
    const posTechLead = await Position.create({ title: 'Engineering Tech Lead', department: deptEng._id });
    const posSSE = await Position.create({ title: 'Senior Software Engineer', department: deptEng._id });
    const posMktgExec = await Position.create({ title: 'Marketing Executive', department: deptMktg._id });

    // 4. Create Employee Profiles
    console.log('Seeding Employees...');
    
    // Admin Employee
    const empAdmin = await Employee.create({
      user: adminUser._id,
      firstName: 'Aarav',
      lastName: 'Mehta',
      phone: '+91 9876543210',
      address: '102, Connaught Place, New Delhi, India',
      department: deptHR._id,
      position: posHRHead._id,
      salary: 125000,
      status: 'Active',
      joiningDate: new Date('2024-01-15'),
      photo: '', // Blank defaults to placeholder initials in UI
    });

    // Set Admin as Head of HR
    deptHR.head = empAdmin._id;
    await deptHR.save();

    // Manager Employee
    const empManager = await Employee.create({
      user: managerUser._id,
      firstName: 'Vikram',
      lastName: 'Singh',
      phone: '+91 9812345678',
      address: 'Sector 15, Noida, Uttar Pradesh, India',
      department: deptEng._id,
      position: posTechLead._id,
      salary: 95000,
      status: 'Active',
      joiningDate: new Date('2024-06-10'),
    });

    // Set Manager as Head of Engineering
    deptEng.head = empManager._id;
    await deptEng.save();

    // Employee 1 (Main User)
    const empEmployee = await Employee.create({
      user: employeeUser._id,
      firstName: 'Rohan',
      lastName: 'Gupta',
      phone: '+91 9988776655',
      address: 'GK-II, South Delhi, Delhi, India',
      department: deptEng._id,
      position: posSSE._id,
      salary: 65000,
      status: 'Active',
      joiningDate: new Date('2025-02-01'),
    });

    // Extra Employees for manager's team
    const empRahul = await Employee.create({
      user: user4._id,
      firstName: 'Rahul',
      lastName: 'Sharma',
      phone: '+91 9811223344',
      address: 'Sector 62, Noida, India',
      department: deptEng._id,
      position: posSSE._id,
      salary: 58000,
      status: 'Active',
      joiningDate: new Date('2025-05-15'),
    });

    const empPriya = await Employee.create({
      user: user5._id,
      firstName: 'Priya',
      lastName: 'Nair',
      phone: '+91 9822334455',
      address: 'Indiranagar, Bangalore, Karnataka, India',
      department: deptEng._id,
      position: posSSE._id,
      salary: 60000,
      status: 'Active',
      joiningDate: new Date('2025-03-20'),
    });

    // Marketing employee (Other department)
    const empAmit = await Employee.create({
      user: user6._id,
      firstName: 'Amit',
      lastName: 'Verma',
      phone: '+91 9833445566',
      address: 'Andheri West, Mumbai, Maharashtra, India',
      department: deptMktg._id,
      position: posMktgExec._id,
      salary: 45000,
      status: 'Active',
      joiningDate: new Date('2025-01-10'),
    });

    // 5. Seed Attendance Logs (Past 7 Days)
    console.log('Seeding Attendance records...');
    const staff = [empAdmin, empManager, empEmployee, empRahul, empPriya, empAmit];
    
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];

      // Skip Sundays
      if (d.getDay() === 0) continue;

      for (const person of staff) {
        // Randomly check in between 9:00 AM and 10:15 AM
        const randomHour = Math.floor(Math.random() * 2) + 9; // 9 or 10
        const randomMinute = Math.floor(Math.random() * 60);

        const checkIn = new Date(d);
        checkIn.setHours(randomHour, randomMinute, 0, 0);

        // Determine status (cutoff: 9:45 AM)
        const checkInMinutes = randomHour * 60 + randomMinute;
        const status = checkInMinutes > 9 * 60 + 45 ? 'Late' : 'Present';

        // 10% chance of anomaly (remote check-in)
        const isRemote = Math.random() < 0.15;
        const lat = isRemote ? 19.0760 : 28.5355; // Mumbai vs Noida
        const lon = isRemote ? 72.8777 : 77.3910;
        const isWithinGeofence = !isRemote;

        let anomalyFlag = isRemote || status === 'Late';
        let anomalyReason = '';
        if (isRemote) anomalyReason = 'Checked in remotely. ';
        if (status === 'Late') anomalyReason += 'Late arrival (checked in after 9:45 AM).';

        // 5% chance of absence
        if (Math.random() < 0.05 && person._id !== empAdmin._id) {
          await Attendance.create({
            employee: person._id,
            date: dateStr,
            status: 'Absent',
            anomalyFlag: true,
            anomalyReason: 'Unexcused absence, check-in log missing.',
          });
          continue;
        }

        // Punch out 8-9 hours later
        const checkOut = new Date(checkIn);
        checkOut.setHours(checkIn.getHours() + 8, checkIn.getMinutes() + Math.floor(Math.random() * 60));

        await Attendance.create({
          employee: person._id,
          date: dateStr,
          checkInTime: checkIn,
          checkOutTime: checkOut,
          status,
          latitude: lat,
          longitude: lon,
          isWithinGeofence,
          anomalyFlag,
          anomalyReason: anomalyReason.trim(),
        });
      }
    }

    // 6. Seed Leaves
    console.log('Seeding Leaves...');
    
    // Rohan's approved leave
    await Leave.create({
      employee: empEmployee._id,
      leaveType: 'Casual',
      startDate: new Date('2026-06-01'),
      endDate: new Date('2026-06-03'),
      totalDays: 3,
      reason: 'Family function at hometown.',
      status: 'Approved',
      reviewedBy: empManager._id,
    });

    // Priya's pending leave
    await Leave.create({
      employee: empPriya._id,
      leaveType: 'Sick',
      startDate: new Date('2026-07-15'),
      endDate: new Date('2026-07-16'),
      totalDays: 2,
      reason: 'Suffering from severe flu.',
      status: 'Pending',
    });

    // Rahul's pending leave (creating overlap for Rohan's upcoming leave)
    const upcomingStart = new Date();
    upcomingStart.setDate(upcomingStart.getDate() + 2);
    const upcomingEnd = new Date(upcomingStart);
    upcomingEnd.setDate(upcomingEnd.getDate() + 3);

    const overlapStart = new Date(upcomingStart);
    overlapStart.setDate(overlapStart.getDate() + 1);
    const overlapEnd = new Date(overlapStart);
    overlapEnd.setDate(overlapEnd.getDate() + 2);

    // Leave 1: Rohan's pending leave
    const leaveRohan = await Leave.create({
      employee: empEmployee._id,
      leaveType: 'Earned',
      startDate: upcomingStart,
      endDate: upcomingEnd,
      totalDays: 4,
      reason: 'Personal vacation.',
      status: 'Pending',
    });

    // Leave 2: Overlapping leave from Rahul (triggers manager alert)
    await Leave.create({
      employee: empRahul._id,
      leaveType: 'Casual',
      startDate: overlapStart,
      endDate: overlapEnd,
      totalDays: 3,
      reason: 'Medical checkup and rest.',
      status: 'Pending',
    });

    // Amit's rejected leave
    await Leave.create({
      employee: empAmit._id,
      leaveType: 'Earned',
      startDate: new Date('2026-05-10'),
      endDate: new Date('2026-05-15'),
      totalDays: 6,
      reason: 'Going out of town for wedding.',
      status: 'Rejected',
      reviewedBy: empAdmin._id,
      rejectionReason: 'Rejected due to critical project delivery deadlines during this week.',
    });

    // 7. Seed Payroll history (Past 2 Months)
    console.log('Seeding Payroll details...');
    const payrollTargets = [empEmployee, empRahul, empPriya];
    const monthsToSeed = [
      { month: 5, year: 2026 },
      { month: 6, year: 2026 },
    ];

    for (const person of payrollTargets) {
      for (const period of monthsToSeed) {
        const basic = person.salary;
        
        // Itemized Allowances
        const allowances = [
          { type: 'House Rent Allowance (HRA)', amount: Math.round(basic * 0.4) },
          { type: 'Medical Allowance', amount: 1250 },
          { type: 'Special Allowance', amount: 3000 },
        ];
        const totAll = allowances.reduce((sum, item) => sum + item.amount, 0);

        // Itemized Deductions
        const deductions = [
          { type: 'Provident Fund (PF)', amount: Math.round(basic * 0.12) },
          { type: 'Professional Tax', amount: 200 },
          { type: 'TDS / Income Tax', amount: Math.round(basic * 0.05) },
        ];
        const totDed = deductions.reduce((sum, item) => sum + item.amount, 0);

        const netSalary = basic + totAll - totDed;

        await Payroll.create({
          employee: person._id,
          month: period.month,
          year: period.year,
          basicSalary: basic,
          allowances,
          deductions,
          netSalary,
          status: 'Paid',
          paidAt: new Date(period.year, period.month - 1, 30),
          emailSent: true,
        });
      }
    }

    // 8. Seed Public Holidays
    console.log('Seeding Public Holidays...');
    await Holiday.create([
      { date: new Date('2026-01-26'), name: 'Republic Day' },
      { date: new Date('2026-03-03'), name: 'Holi' },
      { date: new Date('2026-08-15'), name: 'Independence Day' },
      { date: new Date('2026-10-02'), name: 'Gandhi Jayanti' },
      { date: new Date('2026-12-25'), name: 'Christmas Day' },
    ]);

    console.log('All mock data seeded successfully.');
    mongoose.connection.close();
    console.log('Database connection closed.');
  } catch (error) {
    console.error('Error seeding database:', error);
    if (mongoose.connection) {
      mongoose.connection.close();
    }
  }
};

seedData();
