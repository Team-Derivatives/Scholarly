
import nodemailer from "nodemailer";

const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const smtpFrom = process.env.SMTP_FROM;

if (!smtpUser || !smtpPass || !smtpFrom) {
  throw new Error("SMTP environment variables are missing");
}

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 465,
  secure: true,
  auth: {
    user: smtpUser,
    pass: smtpPass,
  },
});

export const sendOtpEmail = async (to: string, otp: string) => {
  await transporter.sendMail({
    from: smtpFrom,
    to,
    subject: `${otp} - Your Scholarly Verification Code`,
    text: `Your Scholarly verification code is ${otp}. It expires in 5 minutes.`,
    html: `
      <!DOCTYPE html>
      <html>
      <body style="margin:0;padding:0;background:#f4f5fb;font-family:Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="padding:35px 12px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0"
                style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden;">

                <tr>
                  <td style="background:linear-gradient(135deg,#4338ca,#7c3aed);padding:35px 25px;text-align:center;">
                    <div style="font-size:30px;font-weight:800;color:#ffffff;letter-spacing:1px;">
                      Scholarly<span style="color:#c4b5fd;">.</span>
                    </div>
                    <p style="color:#e0e7ff;font-size:13px;margin:10px 0 0;">
                      LEARN · GROW · ACHIEVE
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="padding:35px 30px 20px;">
                    <p style="color:#7c3aed;font-size:12px;font-weight:bold;letter-spacing:2px;">
                      EMAIL VERIFICATION
                    </p>

                    <h1 style="color:#17172e;font-size:25px;margin:12px 0;">
                      Verify your email address
                    </h1>

                    <p style="color:#64748b;font-size:15px;line-height:1.7;">
                      Welcome to Scholarly! Use the verification code below
                      to complete your registration and start your learning journey.
                    </p>

                    <div style="background:#f5f3ff;border:1px solid #ddd6fe;border-radius:14px;padding:25px 15px;text-align:center;margin:28px 0;">
                      <p style="color:#7c3aed;font-size:12px;font-weight:bold;letter-spacing:2px;margin:0 0 12px;">
                        YOUR VERIFICATION CODE
                      </p>
                      <div style="font-size:34px;font-weight:800;letter-spacing:9px;color:#4338ca;">
                        ${otp}
                      </div>
                    </div>

                    <p style="color:#64748b;font-size:14px;line-height:1.7;">
                      <strong style="color:#334155;">Important:</strong>
                      This code expires in 5 minutes. Please do not share it with anyone.
                    </p>

                    <div style="border-top:1px solid #e2e8f0;margin-top:28px;padding-top:22px;">
                      <p style="color:#94a3b8;font-size:12px;line-height:1.6;">
                        If you did not create a Scholarly account, you can safely
                        ignore this email.
                      </p>
                    </div>
                  </td>
                </tr>

                <tr>
                  <td style="background:#f8fafc;padding:22px;text-align:center;">
                    <p style="color:#4338ca;font-size:14px;font-weight:bold;margin:0;">
                      Scholarly — Your Learning Journey Starts Here.
                    </p>
                    <p style="color:#94a3b8;font-size:11px;margin:9px 0 0;">
                      © ${new Date().getFullYear()} Scholarly. All rights reserved.
                    </p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  });
};



export const sendWelcomeEmail = async (
  to: string,
  name: string,
) => {
  await transporter.sendMail({
    from: smtpFrom,
    to,
    subject: "Welcome to Scholarly! 🎉",
    text: `Hi ${name}, welcome to Scholarly! Your email has been verified successfully. Start your learning journey with us.`,
    html: `
      <!DOCTYPE html>
      <html>
      <body style="margin:0;padding:0;background:#f4f5fb;font-family:Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0"
          style="padding:35px 12px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0"
                style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden;">

                <tr>
                  <td style="background:linear-gradient(135deg,#4338ca,#7c3aed);padding:35px 25px;text-align:center;">
                    <h1 style="color:#ffffff;font-size:30px;margin:0;">
                      Scholarly.
                    </h1>
                    <p style="color:#e0e7ff;font-size:13px;">
                      LEARN · GROW · ACHIEVE
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="padding:35px 30px;">
                    <h1 style="color:#17172e;font-size:25px;">
                      Welcome, ${name}! 🎉
                    </h1>

                    <p style="color:#64748b;font-size:15px;line-height:1.8;">
                      Congratulations! Your email address has been
                      successfully verified.
                    </p>

                    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:18px;text-align:center;margin:25px 0;">
                      <h2 style="color:#15803d;margin:0;font-size:18px;">
                        ✓ Email Verified
                      </h2>
                    </div>

                    <p style="color:#64748b;font-size:15px;line-height:1.8;">
                      We're excited to have you as part of Scholarly.
                      Explore courses, learn new skills, complete
                      assessments, and achieve your goals.
                    </p>

                    <p style="color:#4338ca;font-weight:bold;font-size:15px;">
                      Your learning journey starts here!
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="background:#f8fafc;padding:22px;text-align:center;">
                    <p style="color:#4338ca;font-weight:bold;">
                      Scholarly — Your Learning Journey Starts Here.
                    </p>
                    <p style="color:#94a3b8;font-size:11px;">
                      © ${new Date().getFullYear()} Scholarly.
                      All rights reserved.
                    </p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  });
};


export const sendPasswordResetEmail = async (
  to: string,
  otp: string,
) => {
  await transporter.sendMail({
    from: smtpFrom,
    to,
    subject: "Scholarly - Password Reset Code",
    text: `Your password reset code is ${otp}. It expires in 5 minutes. Do not share this code.`,
    html: `
      <!DOCTYPE html>
      <html>
      <body style="margin:0;padding:30px 12px;background:#f4f5fb;font-family:Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center">
              <table width="100%" style="max-width:520px;background:#fff;border-radius:16px;overflow:hidden;">
                <tr>
                  <td style="background:#4338ca;padding:30px;text-align:center;">
                    <h1 style="color:#fff;margin:0;">Scholarly.</h1>
                    <p style="color:#e0e7ff;">PASSWORD RECOVERY</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px;">
                    <h2 style="color:#17172e;">Reset your password</h2>
                    <p style="color:#64748b;line-height:1.7;">
                      We received a request to reset your Scholarly account password.
                      Use the code below to continue.
                    </p>
                    <div style="background:#f5f3ff;border:1px solid #ddd6fe;border-radius:12px;padding:25px;text-align:center;">
                      <p style="color:#7c3aed;font-size:12px;font-weight:bold;">
                        PASSWORD RESET CODE
                      </p>
                      <h1 style="color:#4338ca;letter-spacing:9px;">
                        ${otp}
                      </h1>
                    </div>
                    <p style="color:#64748b;line-height:1.7;">
                      This code expires in 5 minutes. Never share it with anyone.
                    </p>
                    <p style="color:#94a3b8;font-size:12px;">
                      If you did not request a password reset, please ignore this email.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="background:#f8fafc;padding:20px;text-align:center;color:#94a3b8;font-size:12px;">
                    © ${new Date().getFullYear()} Scholarly. All rights reserved.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  });
};


export const sendResendOtpEmail = async (
  to: string,
  otp: string,
) => {
  await transporter.sendMail({
    from: smtpFrom,
    to,
    subject: "Scholarly - Your New Verification Code",
    text: `Your new Scholarly verification code is ${otp}. It expires in 5 minutes. Your previous code should no longer be used.`,
    html: `
      <!DOCTYPE html>
      <html>
      <body style="margin:0;padding:30px 12px;background:#f4f5fb;font-family:Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center">
              <table width="100%" style="max-width:520px;background:#fff;border-radius:16px;overflow:hidden;">
                <tr>
                  <td style="background:#4338ca;padding:30px;text-align:center;">
                    <h1 style="color:#fff;margin:0;">Scholarly.</h1>
                    <p style="color:#e0e7ff;">NEW VERIFICATION CODE</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px;">
                    <h2 style="color:#17172e;">Your new OTP is ready!</h2>
                    <p style="color:#64748b;line-height:1.7;">
                      You requested a new verification code.
                      Use the code below to verify your email address.
                    </p>
                    <div style="background:#f5f3ff;border:1px solid #ddd6fe;border-radius:12px;padding:25px;text-align:center;">
                      <p style="color:#7c3aed;font-size:12px;font-weight:bold;">
                        YOUR NEW CODE
                      </p>
                      <h1 style="color:#4338ca;letter-spacing:9px;">
                        ${otp}
                      </h1>
                    </div>
                    <p style="color:#64748b;line-height:1.7;">
                      This code expires in 5 minutes.
                      Please do not share it with anyone.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="background:#f8fafc;padding:20px;text-align:center;color:#94a3b8;font-size:12px;">
                    © ${new Date().getFullYear()} Scholarly. All rights reserved.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  });
};
