const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');

// Helper: Haversine distance formula to calculate distance in meters between two coordinates
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return Infinity;
  
  const R = 6371e3; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
      
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in meters
};

// Target office: Noida Sector 62 coordinates
const OFFICE_LAT = 28.5355;
const OFFICE_LON = 77.3910;
const GEOFENCE_RADIUS_METERS = 200; // 200m tolerance

/**
 * @desc    Get check-in / check-out state for logged in user today
 * @route   GET /api/attendance/today
 * @access  Private (Employee/Any)
 */
const getTodayStatus = async (req, res) => {
  if (!req.employee) {
    return res.status(400).json({ message: 'Employee profile not found' });
  }

  const todayStr = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  try {
    const record = await Attendance.findOne({
      employee: req.employee._id,
      date: todayStr,
    });

    res.status(200).json({
      date: todayStr,
      hasCheckedIn: !!record,
      hasCheckedOut: !!(record && record.checkOutTime),
      record: record || null,
    });
  } catch (error) {
    console.error('Error fetching today status:', error);
    res.status(500).json({ message: 'Error checking attendance status' });
  }
};

/**
 * @desc    Punch Check-in
 * @route   POST /api/attendance/check-in
 * @access  Private (Employee self-service)
 */
const checkIn = async (req, res) => {
  if (!req.employee) {
    return res.status(400).json({ message: 'Employee profile not found' });
  }

  const { latitude, longitude } = req.body;
  const todayStr = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  try {
    // Check if already checked in
    const existingRecord = await Attendance.findOne({
      employee: req.employee._id,
      date: todayStr,
    });

    if (existingRecord) {
      return res.status(400).json({ message: 'You have already checked in for today' });
    }

    const checkInTime = new Date();
    
    // Geofencing verification
    let isWithinGeofence = false;
    let distance = Infinity;
    if (latitude && longitude) {
      distance = calculateDistance(latitude, longitude, OFFICE_LAT, OFFICE_LON);
      isWithinGeofence = distance <= GEOFENCE_RADIUS_METERS;
    }

    // Determine status (Late if check-in is after 9:45 AM local server time)
    const hours = checkInTime.getHours();
    const minutes = checkInTime.getMinutes();
    const totalMinutes = hours * 60 + minutes;
    const cutOffMinutes = 9 * 60 + 45; // 9:45 AM
    const status = totalMinutes > cutOffMinutes ? 'Late' : 'Present';

    // Anomaly flags
    let anomalyFlag = false;
    let anomalyReason = '';

    if (!isWithinGeofence) {
      anomalyFlag = true;
      anomalyReason = `Checked in remotely (${Math.round(distance / 1000)} km from office). `;
    }

    if (status === 'Late') {
      anomalyFlag = true;
      anomalyReason += 'Late arrival (checked in after 9:45 AM).';
    }

    const record = await Attendance.create({
      employee: req.employee._id,
      date: todayStr,
      checkInTime,
      status,
      latitude: latitude || null,
      longitude: longitude || null,
      isWithinGeofence,
      anomalyFlag,
      anomalyReason: anomalyReason.trim(),
    });

    res.status(201).json({
      message: 'Checked in successfully',
      record,
    });
  } catch (error) {
    console.error('Error on check-in:', error);
    res.status(500).json({ message: 'Error checking in' });
  }
};

/**
 * @desc    Punch Check-out
 * @route   POST /api/attendance/check-out
 * @access  Private (Employee self-service)
 */
const checkOut = async (req, res) => {
  if (!req.employee) {
    return res.status(400).json({ message: 'Employee profile not found' });
  }

  const todayStr = new Date().toISOString().split('T')[0];

  try {
    const record = await Attendance.findOne({
      employee: req.employee._id,
      date: todayStr,
    });

    if (!record) {
      return res.status(400).json({ message: 'You must check-in first before checking out' });
    }

    if (record.checkOutTime) {
      return res.status(400).json({ message: 'You have already checked out for today' });
    }

    record.checkOutTime = new Date();
    await record.save();

    res.status(200).json({
      message: 'Checked out successfully',
      record,
    });
  } catch (error) {
    console.error('Error on check-out:', error);
    res.status(500).json({ message: 'Error checking out' });
  }
};

/**
 * @desc    Get attendance records (Filtered by date, page, department, and scoped permissions)
 * @route   GET /api/attendance
 * @access  Private
 */
const getAttendanceRecords = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 15;
    const skip = (page - 1) * limit;

    const query = {};

    // 1. Scoping according to permissions middleware
    if (req.permissionScope === 'team') {
      if (!req.employee || !req.employee.department) {
        return res.status(200).json({ records: [], totalPages: 0, currentPage: 1 });
      }
      // Get all employees in the manager's department
      const teamEmployees = await Employee.find({ department: req.employee.department._id }).select('_id');
      const teamIds = teamEmployees.map(e => e._id);
      query.employee = { $in: teamIds };
    } else if (req.permissionScope === 'own') {
      if (!req.employee) {
        return res.status(200).json({ records: [], totalPages: 0, currentPage: 1 });
      }
      query.employee = req.employee._id;
    }

    // 2. Date Range Filter
    if (req.query.date) {
      query.date = req.query.date; // single date YYYY-MM-DD
    } else if (req.query.startDate && req.query.endDate) {
      query.date = {
        $gte: req.query.startDate,
        $lte: req.query.endDate,
      };
    }

    // 3. Status filter
    if (req.query.status) {
      query.status = req.query.status;
    }

    // 4. Anomaly filter
    if (req.query.anomaly === 'true') {
      query.anomalyFlag = true;
    }

    // 5. Employee search
    if (req.query.search && req.permissionScope !== 'own') {
      const searchRegex = new RegExp(req.query.search.trim(), 'i');
      const matchedEmployees = await Employee.find({
        $or: [
          { firstName: searchRegex },
          { lastName: searchRegex },
        ],
      }).select('_id');
      const matchedIds = matchedEmployees.map(e => e._id);

      // Intersect with existing query if applicable
      if (query.employee) {
        // If team scoped, filter within teamIds
        if (query.employee.$in) {
          query.employee.$in = query.employee.$in.filter(id => matchedIds.some(mId => mId.toString() === id.toString()));
        } else {
          // Compare single ID
          query.employee = matchedIds.includes(query.employee) ? query.employee : null;
        }
      } else {
        query.employee = { $in: matchedIds };
      }
    }

    const records = await Attendance.find(query)
      .populate({
        path: 'employee',
        select: 'firstName lastName photo department position',
        populate: [
          { path: 'department', select: 'name' },
          { path: 'position', select: 'title' },
        ],
      })
      .sort({ date: -1, checkInTime: -1 })
      .skip(skip)
      .limit(limit);

    const totalRecords = await Attendance.countDocuments(query);
    const totalPages = Math.ceil(totalRecords / limit);

    res.status(200).json({
      records,
      currentPage: page,
      totalPages,
      totalRecords,
    });
  } catch (error) {
    console.error('Error fetching attendance records:', error);
    res.status(500).json({ message: 'Error fetching attendance logs' });
  }
};

module.exports = {
  getTodayStatus,
  checkIn,
  checkOut,
  getAttendanceRecords,
};
