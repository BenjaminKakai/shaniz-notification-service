import { PrismaClient, NotificationType } from '@prisma/client';

const prisma = new PrismaClient();

const templates = [
  // Authentication & Security Templates
  {
    name: 'SMS OTP',
    type: NotificationType.SECURITY,
    smsTemplate: 'Your OTP is {{otp}}. It is valid for {{expires_at}} minutes. Do not share this OTP with anyone.',
    variables: { otp: 'The OTP code', expires_at: 'Expiration time in minutes' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Email OTP',
    type: NotificationType.SECURITY,
    emailSubject: 'Your OTP Code',
    emailTemplate: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Hi {{name}},</h2>
        <p>Your OTP is <strong>{{otp}}</strong>. It is valid for {{expires_at}} minutes.</p>
        <p style="color: #e74c3c;">Do not share this OTP with anyone.</p>
        <p>If you didn't request this, please ignore this email.</p>
      </div>
    `,
    variables: { name: 'User name', otp: 'The OTP code', expires_at: 'Expiration time in minutes' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Reset PIN',
    type: NotificationType.SECURITY,
    smsTemplate: 'Your PIN reset code is {{reset_pin}}. It is valid for {{expires_at}} minutes. Do not share this code with anyone.',
    variables: { reset_pin: 'Reset PIN code', expires_at: 'Expiration time in minutes' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Password Reset',
    type: NotificationType.SECURITY,
    emailSubject: 'Password Reset Request',
    emailTemplate: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Hi {{name}},</h2>
        <p>We received a request to reset your password. Click the link below to set a new password:</p>
        <p style="margin: 20px 0;">
          <a href="{{link}}" style="background-color: #3498db; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px;">Reset Password</a>
        </p>
        <p style="color: #7f8c8d;">This link will expire in {{expires_at}} minutes.</p>
        <p style="color: #e74c3c;">If you didn't request this, please ignore this email.</p>
      </div>
    `,
    variables: { name: 'User name', link: 'Password reset link', expires_at: 'Expiration time in minutes' },
    language: 'en',
    version: 1,
  },

  // Account Management Templates
  {
    name: 'Email Verification',
    type: NotificationType.ACCOUNT,
    emailSubject: 'Verify Your Email Address',
    emailTemplate: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Welcome {{name}}!</h2>
        <p>Thank you for signing up. Please verify your email address by clicking the link below:</p>
        <p style="margin: 20px 0;">
          <a href="{{verification_link}}" style="background-color: #27ae60; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px;">Verify Email</a>
        </p>
        <p style="color: #7f8c8d;">This link will expire in {{expires_at}} hours.</p>
      </div>
    `,
    variables: { name: 'User name', verification_link: 'Email verification link', expires_at: 'Expiration time in hours' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Account Verification Success',
    type: NotificationType.ACCOUNT,
    emailSubject: 'Account Verified Successfully',
    pushTitle: 'Account Verified',
    pushBody: 'Your account has been verified successfully!',
    emailTemplate: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Congratulations {{name}}!</h2>
        <p>Your account has been verified successfully. You can now enjoy all features.</p>
      </div>
    `,
    variables: { name: 'User name' },
    language: 'en',
    version: 1,
  },

  // Birthday Templates
  {
    name: 'Wishee Birthday Wish',
    type: NotificationType.SOCIAL,
    pushTitle: 'Happy Birthday! 🎂',
    pushBody: 'Happy Birthday {{name}}! 🎉 Wishing you an amazing day filled with joy and celebration!',
    inAppTitle: 'Happy Birthday! 🎂',
    inAppBody: 'Happy Birthday {{name}}! 🎉 Wishing you an amazing day filled with joy and celebration!',
    variables: { name: 'User name' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Wisher Birthday Wish',
    type: NotificationType.SOCIAL,
    pushTitle: 'Birthday Reminder 🎁',
    pushBody: "It's {{name}}'s birthday today! Send them your wishes! 🎂",
    inAppTitle: 'Birthday Reminder 🎁',
    inAppBody: "It's {{name}}'s birthday today! Send them your wishes! 🎂",
    variables: { name: 'Birthday person name' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Wishee Tomorrow Birthday',
    type: NotificationType.SOCIAL,
    pushTitle: 'Birthday Tomorrow! 🎉',
    pushBody: 'Hi {{name}}, your birthday is tomorrow! Get ready to celebrate! 🎂',
    inAppTitle: 'Birthday Tomorrow! 🎉',
    inAppBody: 'Hi {{name}}, your birthday is tomorrow! Get ready to celebrate! 🎂',
    variables: { name: 'User name' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Wisher Tomorrow Birthday',
    type: NotificationType.SOCIAL,
    pushTitle: 'Birthday Reminder 🎁',
    pushBody: "{{name}}'s birthday is tomorrow! Don't forget to wish them! 🎂",
    inAppTitle: 'Birthday Reminder 🎁',
    inAppBody: "{{name}}'s birthday is tomorrow! Don't forget to wish them! 🎂",
    variables: { name: 'Birthday person name' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Wishee Upcoming Birthday',
    type: NotificationType.SOCIAL,
    pushTitle: 'Upcoming Birthday 🎈',
    pushBody: 'Hi {{name}}, your birthday is on {{date}} ({{days}} days away)! 🎂',
    inAppTitle: 'Upcoming Birthday 🎈',
    inAppBody: 'Hi {{name}}, your birthday is on {{date}} ({{days}} days away)! 🎂',
    variables: { name: 'User name', date: 'Birthday date', days: 'Days until birthday' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Wisher Upcoming Birthday',
    type: NotificationType.SOCIAL,
    pushTitle: 'Birthday Reminder 🎁',
    pushBody: "{{name}}'s birthday is on {{date}} ({{days}} days away)! 🎂",
    inAppTitle: 'Birthday Reminder 🎁',
    inAppBody: "{{name}}'s birthday is on {{date}} ({{days}} days away)! 🎂",
    variables: { name: 'Birthday person name', date: 'Birthday date', days: 'Days until birthday' },
    language: 'en',
    version: 1,
  },

  // Social Notifications
  {
    name: 'Friend Request',
    type: NotificationType.SOCIAL,
    pushTitle: 'New Friend Request',
    pushBody: '{{name}} sent you a friend request',
    inAppTitle: 'New Friend Request',
    inAppBody: '{{name}} sent you a friend request',
    variables: { name: 'Sender name' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Friend Request Accepted',
    type: NotificationType.SOCIAL,
    pushTitle: 'Friend Request Accepted',
    pushBody: '{{name}} accepted your friend request',
    inAppTitle: 'Friend Request Accepted',
    inAppBody: '{{name}} accepted your friend request',
    variables: { name: 'User name' },
    language: 'en',
    version: 1,
  },
  {
    name: 'New Follower',
    type: NotificationType.SOCIAL,
    pushTitle: 'New Follower',
    pushBody: '{{name}} started following you',
    inAppTitle: 'New Follower',
    inAppBody: '{{name}} started following you',
    variables: { name: 'Follower name' },
    language: 'en',
    version: 1,
  },

  // Transaction Templates
  {
    name: 'Donation Received',
    type: NotificationType.TRANSACTION,
    emailSubject: 'Donation Received',
    pushTitle: 'Donation Received',
    pushBody: 'You received a donation of {{amount}} {{currency}} from {{donor_name}}',
    inAppTitle: 'Donation Received',
    inAppBody: 'You received a donation of {{amount}} {{currency}} from {{donor_name}}',
    emailTemplate: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Thank you!</h2>
        <p>You have received a donation of <strong>{{amount}} {{currency}}</strong> from {{donor_name}}.</p>
        <p>Message: {{message}}</p>
      </div>
    `,
    variables: { amount: 'Donation amount', currency: 'Currency', donor_name: 'Donor name', message: 'Donation message' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Donation Confirmation',
    type: NotificationType.TRANSACTION,
    emailSubject: 'Donation Successful',
    pushTitle: 'Donation Successful',
    pushBody: 'Your donation of {{amount}} {{currency}} was successful',
    emailTemplate: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Thank you for your donation!</h2>
        <p>Your donation of <strong>{{amount}} {{currency}}</strong> to {{recipient_name}} was successful.</p>
        <p>Transaction ID: {{transaction_id}}</p>
      </div>
    `,
    variables: { amount: 'Donation amount', currency: 'Currency', recipient_name: 'Recipient name', transaction_id: 'Transaction ID' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Withdrawal Request Approved',
    type: NotificationType.TRANSACTION,
    emailSubject: 'Withdrawal Approved',
    pushTitle: 'Withdrawal Approved',
    pushBody: 'Your withdrawal request of {{amount}} {{currency}} has been approved',
    inAppTitle: 'Withdrawal Approved',
    inAppBody: 'Your withdrawal request of {{amount}} {{currency}} has been approved',
    emailTemplate: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Withdrawal Approved</h2>
        <p>Your withdrawal request of <strong>{{amount}} {{currency}}</strong> has been approved.</p>
        <p>The funds will be transferred to your account within {{processing_time}}.</p>
      </div>
    `,
    variables: { amount: 'Withdrawal amount', currency: 'Currency', processing_time: 'Processing time' },
    language: 'en',
    version: 1,
  },

  // Campaign Templates
  {
    name: 'Campaign Approval Request',
    type: NotificationType.ALERT,
    emailSubject: 'Campaign Approval Required',
    inAppTitle: 'Campaign Approval Required',
    inAppBody: 'Campaign "{{campaign_name}}" requires your approval',
    emailTemplate: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Campaign Approval Required</h2>
        <p>The campaign <strong>{{campaign_name}}</strong> created by {{creator_name}} requires your approval.</p>
        <p style="margin: 20px 0;">
          <a href="{{approval_link}}" style="background-color: #3498db; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px;">Review Campaign</a>
        </p>
      </div>
    `,
    variables: { campaign_name: 'Campaign name', creator_name: 'Creator name', approval_link: 'Approval link' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Campaign Approved',
    type: NotificationType.ALERT,
    emailSubject: 'Campaign Approved',
    pushTitle: 'Campaign Approved',
    pushBody: 'Your campaign "{{campaign_name}}" has been approved',
    inAppTitle: 'Campaign Approved',
    inAppBody: 'Your campaign "{{campaign_name}}" has been approved',
    emailTemplate: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Campaign Approved!</h2>
        <p>Congratulations! Your campaign <strong>{{campaign_name}}</strong> has been approved.</p>
        <p>You can now start promoting it!</p>
      </div>
    `,
    variables: { campaign_name: 'Campaign name' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Campaign Rejected',
    type: NotificationType.ALERT,
    emailSubject: 'Campaign Rejected',
    pushTitle: 'Campaign Rejected',
    pushBody: 'Your campaign "{{campaign_name}}" was rejected',
    emailTemplate: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Campaign Rejected</h2>
        <p>Unfortunately, your campaign <strong>{{campaign_name}}</strong> was rejected.</p>
        <p>Reason: {{rejection_reason}}</p>
      </div>
    `,
    variables: { campaign_name: 'Campaign name', rejection_reason: 'Reason for rejection' },
    language: 'en',
    version: 1,
  },

  // System Notifications
  {
    name: 'Welcome Notification',
    type: NotificationType.ANNOUNCEMENT,
    emailSubject: 'Welcome to Wasaa!',
    pushTitle: 'Welcome to Wasaa!',
    pushBody: 'Welcome {{name}}! Thanks for joining us.',
    inAppTitle: 'Welcome to Wasaa!',
    inAppBody: 'Welcome {{name}}! Thanks for joining us. We're excited to have you here!',
    emailTemplate: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h1>Welcome to Wasaa, {{name}}!</h1>
        <p>We're thrilled to have you join our community!</p>
        <p>Get started by exploring our features and connecting with others.</p>
      </div>
    `,
    variables: { name: 'User name' },
    language: 'en',
    version: 1,
  },
  {
    name: 'System Maintenance',
    type: NotificationType.ANNOUNCEMENT,
    emailSubject: 'Scheduled Maintenance',
    pushTitle: 'Scheduled Maintenance',
    pushBody: 'System maintenance scheduled for {{date}} at {{time}}',
    inAppTitle: 'Scheduled Maintenance',
    inAppBody: 'We will be performing scheduled maintenance on {{date}} at {{time}}. Expected downtime: {{duration}}',
    emailTemplate: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Scheduled Maintenance Notice</h2>
        <p>We will be performing system maintenance on <strong>{{date}}</strong> at <strong>{{time}}</strong>.</p>
        <p>Expected downtime: {{duration}}</p>
        <p>We apologize for any inconvenience.</p>
      </div>
    `,
    variables: { date: 'Maintenance date', time: 'Maintenance time', duration: 'Expected duration' },
    language: 'en',
    version: 1,
  },
];

async function main() {
  console.log('Starting template seeding...');

  for (const template of templates) {
    await prisma.template.upsert({
      where: { name: template.name },
      update: {},
      create: template,
    });
    console.log(`✓ Created/Updated template: ${template.name}`);
  }

  console.log(`✓ Successfully seeded ${templates.length} templates`);
}

main()
  .catch((e) => {
    console.error('Error seeding templates:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
