// Test Kafka SMS with dynamically generated OTP
import { Kafka } from 'kafkajs';

const kafka = new Kafka({
  clientId: 'test-sms-producer',
  brokers: ['138.68.190.213:9092'],
});

async function sendSmsOtpViaKafka() {
  const producer = kafka.producer();

  try {
    await producer.connect();
    console.log('✅ Connected to Kafka broker\n');

    // Generate random 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000);
    console.log(`🔢 Generated OTP: ${otp}\n`);

    const event = {
      event: 'SMS_OTP',
      data: {
        user_id: '43c7843e-a02b-4286-9b40-b2cb67657361',
        user_email: 'michaelmagero2@gmail.com',
        user_phone: '254718573435',
        template_code: 'SMS_OTP',
        origin_service: 'TEST_SERVICE',
        entity_id: '43c7843e-a02b-4286-9b40-b2cb67657361',
        entity_type: 'USER',
        priority: 'high',
        payload: {
          otp: otp,
          app_id: 'wasaa_notification_service',
          expires_at: '10',
        },
      },
    };

    console.log('📤 Publishing SMS_OTP event to Kafka:');
    console.log(JSON.stringify(event, null, 2));
    console.log('\n');

    const result = await producer.send({
      topic: 'EVENT_STREAM',
      messages: [
        {
          value: JSON.stringify(event),
        },
      ],
    });

    console.log('✅ Event published successfully!');
    console.log(`Partition: ${result[0]?.partition}`);
    console.log(`Offset: ${result[0]?.baseOffset}`);
    console.log('\n📱 SMS should be delivered to: 254718573435');
    console.log(`💬 Message will contain OTP: ${otp}`);
    console.log('\n💡 Check the logs with:');
    console.log('   docker compose logs notification-service -f\n');

    await producer.disconnect();
    console.log('✅ Disconnected from Kafka');
  } catch (error) {
    console.error('\n❌ Error:', error);
    throw error;
  }
}

sendSmsOtpViaKafka();
