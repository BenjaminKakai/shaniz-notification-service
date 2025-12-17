import { PrismaClient, NotificationType, NotificationPriority } from '@prisma/client';

const prisma = new PrismaClient();

// Comprehensive template collection from wsns seeders + existing templates
const templates = [
  // ========================================
  // AUTHENTICATION & SECURITY TEMPLATES
  // ========================================
  {
    name: 'SMS OTP',
    code: 'SMS_OTP',
    type: NotificationType.SECURITY,
    smsTemplate: '#Your OTP is {{otp}}. It is valid for {{expires_at}} minutes.\nDo not share this OTP with anyone.\n\n{{app_id}}',
    variables: {
      otp: 'The OTP code for verification',
      app_id: 'The ID of the application sending the OTP',
      expires_at: 'The time when the OTP expires (optional, can be used in SMS templates)'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Email OTP',
    code: 'EMAIL_OTP',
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
    variables: { name: 'The name of the user', otp: 'The OTP code for verification', expires_at: 'The time when the OTP expires' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Push OTP',
    code: 'PUSH_OTP',
    type: NotificationType.SECURITY,
    pushTitle: 'OTP Verification',
    pushBody: 'Your OTP is {{otp}}. It is valid for {{expires_at}} minutes. Do not share this OTP with anyone.',
    variables: {
      title: 'OTP Verification',
      otp: 'The OTP code for verification',
      expires_at: 'The time when the OTP expires',
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Reset PIN',
    code: 'RESET_PIN',
    type: NotificationType.SECURITY,
    smsTemplate: 'Your PIN reset code is {{reset_pin}}. It is valid for {{expires_at}} minutes.\nDo not share this code with anyone.',
    variables: { reset_pin: 'The reset PIN code', expires_at: 'The expiration time of the reset PIN' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Password Reset',
    code: 'SET_PASSWORD_LINK',
    type: NotificationType.SECURITY,
    emailSubject: 'Password Reset Request',
    emailTemplate: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Hi {{name}},</h2>
        <p>Set your password using the following link: {{link}}</p>
        <p style="margin: 20px 0;">
          <a href="{{link}}" style="background-color: #3498db; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px;">Set Password</a>
        </p>
        <p style="color: #e74c3c;">If you didn't request this, please ignore this email.</p>
      </div>
    `,
    variables: { name: 'The name of the user', link: 'The link to set the password' },
    language: 'en',
    version: 1,
  },

  // ========================================
  // SOCIAL / BIRTHDAY TEMPLATES
  // ========================================
  {
    name: 'Wishee Birthday Wish',
    code: 'WISHEE_BIRTHDAY_WISH',
    type: NotificationType.SOCIAL,
    pushTitle: 'Happy Birthday! 🎂',
    pushBody: 'Happy Birthday {{name}}! We hope you have a great day!',
    inAppTitle: 'Happy Birthday! 🎂',
    inAppBody: 'Happy Birthday {{name}}! We hope you have a great day!',
    variables: { name: 'The name of the user' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Wishee Upcoming Birthday Reminder',
    code: 'WISHEE_UPCOMING_BIRTHDAY_REMINDER',
    type: NotificationType.SOCIAL,
    pushTitle: 'Upcoming Birthday 🎈',
    pushBody: 'Hi {{name}}, your birthday is coming up on {{date}}, {{days}} days to go. Get ready to celebrate!',
    inAppTitle: 'Upcoming Birthday 🎈',
    inAppBody: 'Hi {{name}}, your birthday is coming up on {{date}}, {{days}} days to go. Get ready to celebrate!',
    variables: {
      name: 'The name of the user',
      date: 'The date of the user\'s birthday',
      days: 'The number of days until the user\'s birthday'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Wishee Tomorrow Birthday Reminder',
    code: 'WISHEE_TOMORROW_BIRTHDAY_REMINDER',
    type: NotificationType.SOCIAL,
    pushTitle: 'Birthday Tomorrow! 🎉',
    pushBody: 'Hi {{name}}, tomorrow is your birthday! Get ready to celebrate!',
    inAppTitle: 'Birthday Tomorrow! 🎉',
    inAppBody: 'Hi {{name}}, tomorrow is your birthday! Get ready to celebrate!',
    variables: { name: 'The name of the user' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Wisher Birthday Wish',
    code: 'WISHER_BIRTHDAY_WISH',
    type: NotificationType.SOCIAL,
    pushTitle: 'Birthday Reminder 🎁',
    pushBody: "{{name}}'s birthday is today! Don't forget to wish them a happy birthday and send them a gift!",
    inAppTitle: 'Birthday Reminder 🎁',
    inAppBody: "{{name}}'s birthday is today! Don't forget to wish them a happy birthday and send them a gift!",
    variables: { name: 'The name of the user' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Wisher Upcoming Birthday Reminder',
    code: 'WISHER_UPCOMING_BIRTHDAY_REMINDER',
    type: NotificationType.SOCIAL,
    pushTitle: 'Birthday Reminder 🎁',
    pushBody: "Hi, {{name}}'s birthday is coming up on {{date}}, {{days}} days to go. Don't forget to wish them a happy birthday and send them a gift!",
    inAppTitle: 'Birthday Reminder 🎁',
    inAppBody: "Hi, {{name}}'s birthday is coming up on {{date}}, {{days}} days to go. Don't forget to wish them a happy birthday and send them a gift!",
    variables: {
      name: 'The name of the user',
      date: 'The date of the user\'s birthday',
      days: 'The number of days until the user\'s birthday'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Wisher Tomorrow Birthday Reminder',
    code: 'WISHER_TOMORROW_BIRTHDAY_REMINDER',
    type: NotificationType.SOCIAL,
    pushTitle: 'Birthday Reminder 🎁',
    pushBody: "Hi, tomorrow is {{name}}'s birthday! Don't forget to wish them a happy birthday and send them a gift!",
    inAppTitle: 'Birthday Reminder 🎁',
    inAppBody: "Hi, tomorrow is {{name}}'s birthday! Don't forget to wish them a happy birthday and send them a gift!",
    variables: { name: 'The name of the user' },
    language: 'en',
    version: 1,
  },

  // ========================================
  // SOCIAL / FRIEND TEMPLATES
  // ========================================
  {
    name: 'Friend Request',
    code: 'FRIEND_REQUEST',
    type: NotificationType.SOCIAL,
    pushTitle: 'New Friend Request',
    pushBody: '{{name}} sent you a friend request',
    inAppTitle: 'New Friend Request',
    inAppBody: '{{name}} sent you a friend request. Do you want to accept it?',
    variables: { name: 'The name of the user' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Friend Request Accepted',
    code: 'FRIEND_REQUEST_ACCEPTED',
    type: NotificationType.SOCIAL,
    pushTitle: 'Friend Request Accepted',
    pushBody: '{{name}} accepted your friend request',
    inAppTitle: 'Friend Request Accepted',
    inAppBody: '{{name}} accepted your friend request.',
    variables: { name: 'The name of the user' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Friend Request Rejected',
    code: 'FRIEND_REQUEST_REJECTED',
    type: NotificationType.SOCIAL,
    pushTitle: 'Friend Request Rejected',
    pushBody: '{{name}} rejected your friend request',
    inAppTitle: 'Friend Request Rejected',
    inAppBody: '{{name}} rejected your friend request.',
    variables: { name: 'The name of the user' },
    language: 'en',
    version: 1,
  },
  {
    name: 'Follow Notification',
    code: 'FOLLOW_NOTIFICATION',
    type: NotificationType.SOCIAL,
    pushTitle: 'New Follower',
    pushBody: '{{name}} started following you',
    inAppTitle: 'New Follower',
    inAppBody: '{{name}} started following you.',
    variables: { name: 'The name of the user who followed' },
    language: 'en',
    version: 1,
  },

  // ========================================
  // TRANSACTION / WALLET TEMPLATES
  // ========================================
  {
    name: 'Money Received',
    code: 'MONEY_RECEIVED',
    type: NotificationType.TRANSACTION,
    pushTitle: 'Money Received',
    pushBody: 'You have received {{amount}} from {{sender_name}}',
    inAppTitle: 'Money Received',
    inAppBody: 'You have received {{amount}} from {{sender_name}}',
    variables: {
      amount: 'The amount received in the wallet',
      sender_name: 'The name of the user who sent the money',
      transaction_id: 'The ID of the transaction'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Money Sent',
    code: 'MONEY_SENT',
    type: NotificationType.TRANSACTION,
    pushTitle: 'Money Sent',
    pushBody: 'You have sent {{amount}} to {{receiver_name}}',
    inAppTitle: 'Money Sent',
    inAppBody: 'You have sent {{amount}} to {{receiver_name}}',
    variables: {
      amount: 'The amount sent from the wallet',
      receiver_name: 'The name of the user who received the money',
      transaction_id: 'The ID of the transaction'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Donation Received',
    code: 'DONATION_RECEIVED',
    type: NotificationType.TRANSACTION,
    pushTitle: 'Donation Received',
    pushBody: '{{sender_name}} has sent you a donation of {{amount}}',
    inAppTitle: 'Donation Received',
    inAppBody: '{{sender_name}} has sent you a donation of {{amount}}.',
    variables: {
      sender_name: 'The name of the user who is donating',
      amount: 'The amount of the donation'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Donation Sent',
    code: 'DONATION_SENT',
    type: NotificationType.TRANSACTION,
    pushTitle: 'Donation Successful',
    pushBody: 'Your donation of {{amount}} was graciously received',
    inAppTitle: 'Donation Successful',
    inAppBody: '{{receiver_name}}: Your donation of {{amount}} was graciously received.',
    variables: {
      amount: 'The amount of the donation',
      receiver_name: 'The name of the user receiving the donation'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Withdrawal Request',
    code: 'WITHDRAWAL_REQUEST',
    type: NotificationType.TRANSACTION,
    pushTitle: 'Withdrawal Request',
    pushBody: '{{withdrawee_name}} has requested a withdrawal of {{amount}}',
    inAppTitle: 'Withdrawal Request',
    inAppBody: 'Hi {{approver_name}}, {{withdrawee_name}} has requested a withdrawal of {{amount}} on {{date}}. Please review and approve the request.',
    variables: {
      approver_name: 'The name of the user',
      withdrawee_name: 'The name of the user',
      amount: 'The amount of the withdrawal',
      date: 'The date of the withdrawal'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Withdrawal Approval',
    code: 'WITHDRAWAL_APPROVAL',
    type: NotificationType.TRANSACTION,
    pushTitle: 'Withdrawal {{action}}',
    pushBody: 'Your withdrawal request of {{amount}} has been {{action}}',
    inAppTitle: 'Withdrawal {{action}}',
    inAppBody: 'Hi {{name}}, your withdrawal request of {{amount}} has been {{action}}.',
    variables: {
      name: 'The name of the user',
      amount: 'The amount of the withdrawal',
      action: 'The action taken on the withdrawal request (approved/rejected)'
    },
    language: 'en',
    version: 1,
  },

  // ========================================
  // ESCROW TEMPLATES
  // ========================================
  {
    name: 'Escrow Initialized',
    code: 'ESCROW_INITIALIZED',
    type: NotificationType.TRANSACTION,
    pushTitle: 'Escrow Initialized',
    pushBody: '{{user_name}} initialized an escrow of {{currency}} {{amount}}',
    inAppTitle: 'Escrow Initialized',
    inAppBody: '{{user_name}} initialized an escrow of {{currency}} {{amount}}',
    variables: {
      user_name: 'The name of the user who created the escrow',
      amount: 'The amount of money involved in the escrow',
      currency: 'The currency of the escrow'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Escrow Topup',
    code: 'ESCROW_TOPUP',
    type: NotificationType.TRANSACTION,
    pushTitle: 'Escrow Topped Up',
    pushBody: '{{user_name}} topped up the escrow with {{currency}} {{amount}}',
    inAppTitle: 'Escrow Topped Up',
    inAppBody: '{{user_name}} topped up the escrow with {{currency}} {{amount}}',
    variables: {
      user_name: 'The name of the user who topped up the escrow',
      amount: 'The amount of money involved in the escrow',
      currency: 'The currency of the escrow'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Escrow Released',
    code: 'ESCROW_RELEASED',
    type: NotificationType.TRANSACTION,
    pushTitle: 'Escrow Released',
    pushBody: '{{user_name}} released the escrow of {{currency}} {{amount}}',
    inAppTitle: 'Escrow Released',
    inAppBody: '{{user_name}} released the escrow of {{currency}} {{amount}}',
    variables: {
      user_name: 'The name of the user who released the escrow',
      amount: 'The amount of money involved in the escrow',
      currency: 'The currency of the escrow'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Escrow Cancelled',
    code: 'ESCROW_CANCELLED',
    type: NotificationType.TRANSACTION,
    pushTitle: 'Escrow Cancelled',
    pushBody: '{{user_name}} cancelled the escrow of {{currency}} {{amount}}',
    inAppTitle: 'Escrow Cancelled',
    inAppBody: '{{user_name}} cancelled the escrow of {{currency}} {{amount}}',
    variables: {
      user_name: 'The name of the user who cancelled the escrow',
      amount: 'The amount of money involved in the escrow',
      currency: 'The currency of the escrow'
    },
    language: 'en',
    version: 1,
  },

  // ========================================
  // CHAT TEMPLATES
  // ========================================
  {
    name: 'Chat Notification',
    code: 'CHAT_NOTIFICATION',
    type: NotificationType.SOCIAL,
    pushTitle: '{{sender_name}}',
    pushBody: '{{message}}',
    inAppTitle: '{{sender_name}}',
    inAppBody: '{{message}}',
    variables: {
      sender_name: 'The name of the user who sent the message',
      message: 'The content of the message'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Group Chat Notification',
    code: 'GROUP_CHAT_NOTIFICATION',
    type: NotificationType.SOCIAL,
    pushTitle: '{{group_title}}',
    pushBody: '{{sender_name}}: {{message}}',
    inAppTitle: '{{group_title}}',
    inAppBody: '{{sender_name}}: {{message}}',
    variables: {
      sender_name: 'The name of the user who sent the message',
      message: 'The content of the message',
      group_title: 'The title of the group'
    },
    language: 'en',
    version: 1,
  },

  // ========================================
  // CALL TEMPLATES
  // ========================================
  {
    name: 'Incoming Call Alert',
    code: 'INCOMING_CALL_ALERT',
    type: NotificationType.ALERT,
    pushTitle: 'Incoming {{type}} Call',
    pushBody: '{{sender_name}}: You have an incoming {{type}} call.',
    variables: {
      sender_name: 'The name of the user who is calling',
      type: 'The type of the call (e.g., voice, video)'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Call Missed Notification',
    code: 'CALL_MISSED_NOTIFICATION',
    type: NotificationType.ALERT,
    pushTitle: 'Missed {{type}} Call',
    pushBody: '{{sender_name}}: You have missed an incoming {{type}} call.',
    variables: {
      sender_name: 'The name of the user who is calling',
      type: 'The type of the call (e.g., voice, video)'
    },
    language: 'en',
    version: 1,
  },

  // ========================================
  // CAMPAIGN TEMPLATES
  // ========================================
  {
    name: 'Campaign Approved',
    code: 'CAMPAIGN_APPROVED',
    type: NotificationType.ALERT,
    pushTitle: 'Campaign Approved',
    pushBody: 'Your campaign {{title}} has been approved',
    inAppTitle: 'Campaign Approved',
    inAppBody: 'Hi {{name}}, your campaign {{title}} has been approved.',
    variables: {
      name: 'The name of the user',
      title: 'The campaign title',
      id: 'The campaign id'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Campaign Rejected',
    code: 'CAMPAIGN_REJECTED',
    type: NotificationType.ALERT,
    pushTitle: 'Campaign Rejected',
    pushBody: 'Your campaign {{title}} has been rejected',
    inAppTitle: 'Campaign Rejected',
    inAppBody: 'Hi {{name}}, your campaign {{title}} has been rejected. Reason: {{reason}}',
    variables: {
      name: 'The name of the user',
      title: 'The campaign title',
      reason: 'The reason for rejection'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Approve Campaign',
    code: 'APPROVE_CAMPAIGN',
    type: NotificationType.ALERT,
    pushTitle: 'Campaign Approval Required',
    pushBody: 'Campaign {{title}} requires your approval',
    inAppTitle: 'Campaign Approval Required',
    inAppBody: 'Campaign {{title}} requires your approval. Campaign ID: {{id}}, Created by: {{name}} on {{created_at}}, Please review and take action.',
    variables: {
      title: 'The campaign title',
      id: 'The campaign id',
      name: 'The name of the user',
      created_at: 'The date the campaign was created'
    },
    language: 'en',
    version: 1,
  },

  // ========================================
  // FEED / SOCIAL TEMPLATES
  // ========================================
  {
    name: 'Status Reaction',
    code: 'STATUS_REACTION',
    type: NotificationType.SOCIAL,
    pushTitle: 'Status Reaction',
    pushBody: '{{user_name}} reacted {{reaction}} to your status',
    inAppTitle: 'Status Reaction',
    inAppBody: '{{user_name}} reacted {{reaction}} to your status',
    variables: {
      user_name: 'The name of the user who reacted',
      reaction: 'The type of reaction (like, love, etc.)'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Mentioned in Post',
    code: 'MENTIONED_TEMPLATE',
    type: NotificationType.SOCIAL,
    pushTitle: 'You were mentioned',
    pushBody: '{{user_name}} mentioned you in a post',
    inAppTitle: 'You were mentioned',
    inAppBody: '{{user_name}} mentioned you in a post. Post content: {{post_content}}',
    variables: {
      user_name: 'The name of the user who is mentioning',
      post_content: 'The content of the post'
    },
    language: 'en',
    version: 1,
  },

  // ========================================
  // EVENT TEMPLATES
  // ========================================
  {
    name: 'Event Action',
    code: 'EVENT_ACTION_TEMPLATE',
    type: NotificationType.ALERT,
    pushTitle: 'Event {{action}}',
    pushBody: '{{event_title}} has been {{action}}',
    inAppTitle: 'Event {{action}}',
    inAppBody: '{{event_title}} has been {{action}}',
    variables: {
      event_title: 'The title of the event',
      action: 'The action related to the event'
    },
    language: 'en',
    version: 1,
  },
  {
    name: 'Event Reminder',
    code: 'EVENT_REMINDER_TEMPLATE',
    type: NotificationType.ALERT,
    pushTitle: 'Event Reminder',
    pushBody: '{{event_title}} {{message}}',
    inAppTitle: 'Event Reminder',
    inAppBody: '{{event_title}} {{message}}',
    variables: {
      event_title: 'The title of the event',
      message: 'The message or description of the event'
    },
    language: 'en',
    version: 1,
  },

  // ========================================
  // SYSTEM TEMPLATES
  // ========================================
  {
    name: 'Welcome Notification',
    code: 'WELCOME_NOTIFICATION',
    type: NotificationType.ANNOUNCEMENT,
    emailSubject: 'Welcome to Wasaa!',
    pushTitle: 'Welcome to Wasaa!',
    pushBody: 'Welcome {{name}}! Thanks for joining us.',
    inAppTitle: 'Welcome to Wasaa!',
    inAppBody: "Welcome {{name}}! Thanks for joining us. We're excited to have you here!",
    emailTemplate: '<div style="font-family: Arial, sans-serif; padding: 20px;"><h1>Welcome to Wasaa, {{name}}!</h1><p>We\'re thrilled to have you join our community!</p><p>Get started by exploring our features and connecting with others.</p></div>',
    variables: { name: 'User name' },
    language: 'en',
    version: 1,
  },
];

async function main() {
  console.log('🌱 Starting comprehensive template seeding...\n');

  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const template of templates) {
    try {
      // Check if template exists by code or name
      const existing = await prisma.template.findFirst({
        where: {
          OR: [
            { code: template.code },
            { name: template.name }
          ]
        }
      });

      if (existing) {
        console.log(`⏭️  Skipped (exists): ${template.name} (${template.code})`);
        skipped++;
      } else {
        await prisma.template.create({
          data: template
        });
        console.log(`✅ Created: ${template.name} (${template.code})`);
        created++;
      }
    } catch (error) {
      console.error(`❌ Error processing template "${template.name}":`, error);
    }
  }

  console.log(`\n📊 Seeding Summary:`);
  console.log(`  ✅ Created: ${created}`);
  console.log(`  ⏭️  Skipped: ${skipped}`);
  console.log(`  📝 Total templates: ${templates.length}`);
  console.log(`\n✨ Template seeding complete!`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding templates:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
