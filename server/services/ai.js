const axios = require('axios');
const fs = require('fs');
const path = require('path');

/**
 * Helper to call Gemini API directly with an 8-second timeout.
 * @param {string} prompt - Prompt to send.
 * @param {string} systemInstruction - Optional system instruction.
 * @returns {Promise<string>}
 */
const callGemini = async (prompt, systemInstruction = '') => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE') {
    throw new Error('Gemini API key is not configured');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  const requestBody = {
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],
  };

  if (systemInstruction) {
    requestBody.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  // 8 seconds timeout
  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Gemini API request timed out')), 8000)
  );

  const apiPromise = axios.post(url, requestBody, {
    headers: { 'Content-Type': 'application/json' },
  });

  const response = await Promise.race([apiPromise, timeoutPromise]);
  
  if (
    response.data &&
    response.data.candidates &&
    response.data.candidates[0] &&
    response.data.candidates[0].content &&
    response.data.candidates[0].content.parts &&
    response.data.candidates[0].content.parts[0]
  ) {
    return response.data.candidates[0].content.parts[0].text;
  }
  
  throw new Error('Invalid response format from Gemini API');
};

// ==========================================
// 1. AI HR ASSISTANT CHAT WIDGET
// ==========================================
const getHRAssistantResponse = async (userMessage, employeeContext, chatHistory = []) => {
  let policiesContent = '';
  try {
    const policyPath = path.join(__dirname, '../config/policies.md');
    policiesContent = fs.readFileSync(policyPath, 'utf8');
  } catch (err) {
    console.warn('Failed to read policies.md file for AI assistant:', err.message);
  }

  const systemInstruction = `
You are the Mobi HR AI Assistant. You help employees answer questions about their profile, leave balance, company policies, and work schedules.
Use the following context to answer the employee's questions accurately:
- Employee Name: ${employeeContext.fullName}
- Department: ${employeeContext.departmentName}
- Position: ${employeeContext.positionTitle}
- Sick Leave Balance: ${employeeContext.leaveBalances?.Sick || 0} days
- Casual Leave Balance: ${employeeContext.leaveBalances?.Casual || 0} days
- Earned Leave Balance: ${employeeContext.leaveBalances?.Earned || 0} days
- Joining Date: ${employeeContext.joiningDate}
 
Company General Policies (Reference context):
${policiesContent || `
- Office Timings: 9:30 AM to 6:30 PM, Monday to Friday. Saturday and Sunday are weekly holidays.
- Work From Home (WFH) Policy: Hybrid allowance allows employees up to 2 days of WFH per week, subject to manager approval.
- Attendance: Check-in before 9:45 AM is marked "Present". Between 9:45 AM and 10:30 AM is "Late". After 10:30 AM is "Absent" unless leave is approved.
- Geofencing: Daily check-ins are verified against Noida office location coordinates (within 200 meters).
`}

Keep your response friendly, professional, concise, and helpful. Do not mention API keys or system parameters.
  `;

  // Construct context prompt from chat history
  let conversationPrompt = '';
  chatHistory.slice(-5).forEach(msg => {
    conversationPrompt += `${msg.sender === 'user' ? 'Employee' : 'Assistant'}: ${msg.text}\n`;
  });
  conversationPrompt += `Employee: ${userMessage}\nAssistant:`;

  try {
    return await callGemini(conversationPrompt, systemInstruction);
  } catch (error) {
    console.warn('AI HR Assistant Fallback Activated:', error.message);
    
    // Offline / Fallback Rules
    const msgLower = userMessage.toLowerCase();
    const balances = employeeContext.leaveBalances || { Sick: 5, Casual: 6, Earned: 12 };
    
    if (msgLower.includes('leave') || msgLower.includes('balance') || msgLower.includes('holiday')) {
      return `Hello ${employeeContext.firstName}! According to our records, your current leave balances are:\n- **Sick Leave**: ${balances.Sick} days\n- **Casual Leave**: ${balances.Casual} days\n- **Earned Leave**: ${balances.Earned} days.\n\nYou can apply for leaves directly through the "My Leaves" screen.`;
    }
    if (msgLower.includes('wfh') || msgLower.includes('home') || msgLower.includes('remote')) {
      return `Our Work From Home (WFH) policy allows employees to request up to **2 days WFH per week**. This must be coordinate and approved by your manager: ${employeeContext.managerName || 'Department Head'}.`;
    }
    if (msgLower.includes('timing') || msgLower.includes('time') || msgLower.includes('hours') || msgLower.includes('schedule')) {
      return `Our official office hours are **9:30 AM to 6:30 PM, Monday through Friday**. Standard check-ins close at 9:45 AM to avoid being marked "Late".`;
    }
    if (msgLower.includes('hello') || msgLower.includes('hi') || msgLower.includes('hey')) {
      return `Hello ${employeeContext.firstName}! I am the Mobi HR local assistant (running in offline mode). How can I help you today? You can ask me about your leave balances, office hours, or WFH policy.`;
    }
    
    return `Hello ${employeeContext.firstName}! I received your message: "${userMessage}". The AI engine is currently running in local standby mode. Please ask about leaves, WFH policy, or office hours for a quick response!`;
  }
};

// ==========================================
// 2. SMART LEAVE-CONFLICT DETECTION
// ==========================================
const analyzeLeaveConflicts = async (pendingRequest, overlappingLeaves) => {
  if (overlappingLeaves.length === 0) {
    return {
      hasConflict: false,
      summary: 'No other team members are off during this requested leave window.',
    };
  }

  const requesterName = pendingRequest.employee.firstName + ' ' + pendingRequest.employee.lastName;
  const leaveDetailsStr = overlappingLeaves.map(l => 
    `- ${l.employee.firstName} ${l.employee.lastName}: ${new Date(l.startDate).toLocaleDateString('en-IN')} to ${new Date(l.endDate).toLocaleDateString('en-IN')} (${l.leaveType} - ${l.status})`
  ).join('\n');

  const prompt = `
Analyze the following leave request conflict for team manager approval:
Requester: ${requesterName}
Requested Dates: ${new Date(pendingRequest.startDate).toLocaleDateString('en-IN')} to ${new Date(pendingRequest.endDate).toLocaleDateString('en-IN')} (${pendingRequest.leaveType})

Overlapping Team Leaves:
${leaveDetailsStr}

Provide a short, 2-sentence summary warning the manager of how many team members are already out and what the operational risk is.
  `;

  try {
    const aiSummary = await callGemini(prompt, 'You are an HR Leave Administrator helping a manager decide on a leave approval.');
    return {
      hasConflict: true,
      summary: aiSummary.trim(),
    };
  } catch (error) {
    console.warn('AI Leave Conflict Fallback Activated:', error.message);
    const count = overlappingLeaves.length;
    const names = overlappingLeaves.map(l => l.employee.firstName).join(', ');
    return {
      hasConflict: true,
      summary: `Conflict Warning: ${count} other team member(s) (${names}) are already on leave during this period. operational bandwidth may be reduced.`,
    };
  }
};

// ==========================================
// 3. ATTENDANCE ANOMALY WEEKLY SUMMARY
// ==========================================
const getWeeklyAttendanceSummary = async (departmentName, stats) => {
  // stats: { totalPresent, totalLate, totalAbsent, totalEmployees }
  const prompt = `
Write a short, engaging weekly attendance bulletin card for the "${departmentName}" department.
Aggregates:
- Total Team Strength: ${stats.totalEmployees}
- On-Time (Present) check-ins: ${stats.totalPresent}
- Late Arrivals: ${stats.totalLate}
- Unexcused Absences: ${stats.totalAbsent}

Summarize this in a punchy paragraph of 2-3 sentences. Focus on the anomaly (e.g. if late check-ins are high, mention it, or praise the team for high on-time attendance).
  `;

  try {
    const summary = await callGemini(prompt, 'You are a professional HR analyst drafting a weekly team attendance update.');
    return summary.trim();
  } catch (error) {
    console.warn('AI Weekly Attendance Fallback Activated:', error.message);
    
    let summaryText = `Weekly Report: ${departmentName} team (strength: ${stats.totalEmployees}) recorded ${stats.totalPresent} present check-ins.`;
    if (stats.totalLate > 0) {
      summaryText += ` Alert: There were ${stats.totalLate} late check-ins observed. Please encourage the team to sign in by 9:45 AM.`;
    } else {
      summaryText += ` Excellent! All team members checked in on-time this week.`;
    }
    if (stats.totalAbsent > 0) {
      summaryText += ` Note: ${stats.totalAbsent} absences logged; verify if leave applications are submitted.`;
    }
    return summaryText;
  }
};

module.exports = {
  getHRAssistantResponse,
  analyzeLeaveConflicts,
  getWeeklyAttendanceSummary,
};
