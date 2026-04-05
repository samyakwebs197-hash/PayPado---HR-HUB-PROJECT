// This is a mock email service for the frontend prototype.
// In a live production environment, this would be replaced by a backend API call
// to a service like Resend, SendGrid, or AWS SES via Supabase Edge Functions.

export const emailService = {
  sendWelcomeEmail: (email: string, name: string, companyName: string) => {
    const subject = `Welcome to ${companyName}!`;
    const body = `Hi ${name},\n\nCongratulations and welcome to ${companyName}! Your employee account has been successfully created.\n\nYou can now log in to the Employee Portal to mark your attendance, apply for leaves, and view your payslips.\n\nBest Regards,\nHR Team at ${companyName}`;
    
    console.log(`[EMAIL SENT] To: ${email}\nSubject: ${subject}\nBody:\n${body}`);
    
    // Show a browser alert to simulate the email being sent for the client demo
    alert(`📧 MOCK EMAIL SENT\n\nTo: ${email}\nSubject: ${subject}\n\n(Check console for full body)`);
  },

  sendLeaveStatusEmail: (email: string, name: string, status: 'approved' | 'rejected', companyName: string) => {
    const subject = `Leave Request ${status.charAt(0).toUpperCase() + status.slice(1)}`;
    const body = `Hi ${name},\n\nYour recent leave request has been ${status} by the HR department.\n\nPlease log in to the Employee Portal for more details.\n\nBest Regards,\nHR Team at ${companyName}`;
    
    console.log(`[EMAIL SENT] To: ${email}\nSubject: ${subject}\nBody:\n${body}`);
    
    // Show a browser alert to simulate the email being sent for the client demo
    alert(`📧 MOCK EMAIL SENT\n\nTo: ${email}\nSubject: ${subject}\n\n(Check console for full body)`);
  }
};
