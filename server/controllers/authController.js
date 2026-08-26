const { query } = require('../db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

// Email transporter setup with explicit Gmail SMTP over SSL (Port 465)
const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    },
    tls: {
        rejectUnauthorized: false
    }
});

const login = async (req, res) => {
    const { email, password } = req.body;

    console.log('🔐 Login attempt:', { email });

    try {
        const result = await query(`
            SELECT u.*, t.name as tenant_name, t.subscription_type, t.is_active as tenant_active
            FROM users u
            LEFT JOIN tenants t ON u.tenant_id = t.tenant_id
            WHERE u.email = $1
        `, [email]);

        if (result.rows.length === 0) {
            console.log('❌ User not found:', email);
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const user = result.rows[0];
        console.log('✅ User found:', { id: user.id, email: user.email, name: user.name });

        // Check if tenant is active
        if (user.tenant_id && !user.tenant_active) {
            console.log('❌ Tenant inactive:', user.tenant_id);
            return res.status(403).json({
                success: false,
                message: 'Your shop account is inactive. Please contact admin.'
            });
        }

        // ALWAYS use bcrypt compare
let isMatch = false;

// Try bcrypt first
isMatch = await bcrypt.compare(password, user.password);

// If bcrypt fails, check for plain-text password
if (!isMatch && user.password === password) {
    console.log("⚠️ Plain text password detected. Auto hashing...");

    isMatch = true;

    const hashedPassword = await bcrypt.hash(password, 10);

    await query(
        'UPDATE users SET password = $1 WHERE id = $2',
        [hashedPassword, user.id]
    );

    console.log("✅ Password auto-hashed successfully!");
}
        console.log('✅ Password match:', isMatch);

        if (!isMatch) {
            console.log('❌ Password does not match');
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        console.log('✅ Login successful for:', email);
        res.json({
            success: true,
            message: 'Login successful',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                tenant_id: user.tenant_id,
                tenant_name: user.tenant_name,
                subscription_type: user.subscription_type
            }
        });

    } catch (err) {
        console.error('❌ Login error:', err);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again.'
        });
    }
};

const forgotPassword = async (req, res) => {
    const { email } = req.body;

    // Validate email
    if (!email) {
        return res.status(400).json({
            success: false,
            message: 'Email is required'
        });
    }

    try {
        // Check if user exists
        const result = await query(
            'SELECT id, email, name FROM users WHERE email = $1',
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No account found with this email address.'
            });
        }

        const user = result.rows[0];

        // Generate reset token
        const resetToken = crypto.randomBytes(32).toString('hex');
        const resetTokenExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        // Save token in database
        await query(
            'UPDATE users SET reset_token = $1, reset_token_expiry = $2 WHERE id = $3',
            [resetToken, resetTokenExpiry, user.id]
        );

        // Send email
        const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

        // Format expiry time string for email
        const formattedExpiryTime = resetTokenExpiry.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: 'Password Reset Request - Car Rental System',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e0e0e0; border-radius: 12px; background-color: #ffffff;">
                    <h2 style="color: #1a73e8; margin-top: 0;">Password Reset Request</h2>
                    <p style="font-size: 15px; color: #333333;">Hello <strong>${user.name}</strong>,</p>
                    <p style="font-size: 14px; color: #555555;">We received a request to reset your password for your Car Rental System account.</p>
                    
                    <div style="background-color: #fff8e1; border-left: 4px solid #f59e0b; padding: 12px 16px; margin: 20px 0; border-radius: 4px;">
                        <p style="margin: 0; color: #b45309; font-size: 14px; font-weight: bold;">
                            ⏱️ Expiry Time: This link will expire at ${formattedExpiryTime} (valid for 10 minutes).
                        </p>
                    </div>

                    <p style="font-size: 14px; color: #555555;">Click the button below to reset your password:</p>
                    <div style="text-align: center; margin: 25px 0;">
                        <a href="${resetUrl}" style="background-color: #1a73e8; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; font-size: 15px;">
                            Reset Password
                        </a>
                    </div>
                    <p style="font-size: 13px; color: #666666;">Or copy and paste this link into your browser:</p>
                    <p style="word-break: break-all; color: #1a73e8; font-size: 13px; background: #f1f5f9; padding: 10px; border-radius: 6px;">${resetUrl}</p>
                    <p style="font-size: 13px; color: #888888; margin-top: 20px;">If you didn't request this, please ignore this email.</p>
                    <hr style="margin: 25px 0; border: none; border-top: 1px solid #e0e0e0;" />
                    <p style="color: #999999; font-size: 12px; margin-bottom: 0;">This is an automated message, please do not reply to this email.</p>
                </div>
            `
        };

        // Send email synchronously to ensure delivery before completing request
        console.log('\n==================================================');
        console.log('🔑 SENDING PASSWORD RESET EMAIL TO:', user.email);
        console.log('🔗 URL:', resetUrl);
        console.log('⏱️ EXPIRES AT:', resetTokenExpiry);
        console.log('==================================================\n');

        let mailSent = false;
        try {
            const mailInfo = await transporter.sendMail(mailOptions);
            console.log('✅ Email sent successfully to:', user.email, '| Response:', mailInfo.response);
            mailSent = true;
        } catch (sendErr) {
            console.error('❌ Nodemailer Error sending password reset email:', sendErr.message || sendErr);
        }

        return res.json({
            success: true,
            message: mailSent 
                ? 'Password reset link has been sent to your email! Please check your inbox (expires in 10 minutes).'
                : 'Reset token generated! Note: Could not dispatch live email via SMTP (Network/Recipient restriction), but token is generated.',
            resetUrl: resetUrl,
            mailSent: mailSent
        });

    } catch (error) {
        console.error('❌ Forgot password error:', error);
        res.status(500).json({
            success: false,
            message: 'Error processing request. Please try again.'
        });
    }
};

// Reset Password
const resetPassword = async (req, res) => {
    const { token, newPassword } = req.body;

    try {
        // Find user with valid token
        const result = await query(
            `SELECT id, email, reset_token_expiry
             FROM users
             WHERE reset_token = $1 AND reset_token_expiry > NOW()`,
            [token]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset token.'
            });
        }

        const user = result.rows[0];

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Update password and clear reset token
        await query(
            'UPDATE users SET password = $1, reset_token = NULL, reset_token_expiry = NULL WHERE id = $2',
            [hashedPassword, user.id]
        );

        res.json({
            success: true,
            message: 'Password has been reset successfully. You can now login with your new password.'
        });

    } catch (error) {
        console.error('❌ Reset password error:', error);
        res.status(500).json({
            success: false,
            message: 'Error resetting password. Please try again.'
        });
    }
};

// Verify Reset Token Endpoint
const verifyResetToken = async (req, res) => {
    const { token } = req.query;
    if (!token) {
        return res.status(400).json({ valid: false, message: 'Token is required' });
    }

    try {
        const result = await query(
            `SELECT id, email, reset_token_expiry
             FROM users
             WHERE reset_token = $1 AND reset_token_expiry > NOW()`,
            [token]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({ valid: false, message: 'Invalid or expired reset token.' });
        }

        const user = result.rows[0];
        res.json({
            valid: true,
            message: 'Token is valid',
            expiry: user.reset_token_expiry
        });
    } catch (error) {
        console.error('❌ Token verification error:', error);
        res.status(500).json({ valid: false, message: 'Server error checking token validity.' });
    }
};

module.exports = { login, forgotPassword, resetPassword, verifyResetToken };