const http = require('http');

const data = JSON.stringify({
  student_name: 'M. Harsha Vardhan',
  dob: '2012-04-10',
  gender: 'Male',
  class_name: '7th Class',
  institution_name: 'Delhi Public School, Amalapuram',
  city: 'Amalapuram',
  phone: '9876543210',
  category_name: 'Juniors - 1',
  competition_name: 'Bhagavad Gita',
  external_reference_id: 'AKONDI-ONLINE-5001',
});

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/registrations/webhook',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Webhook-Secret': 'BSU2026_AKONDI_SECURE_TOKEN',
    'Content-Length': Buffer.byteLength(data),
  },
};

const req = http.request(options, (res) => {
  let responseData = '';
  res.on('data', (chunk) => {
    responseData += chunk;
  });
  res.on('end', () => {
    console.log('Status Code:', res.statusCode);
    console.log('Response Body:', responseData);
  });
});

req.on('error', (e) => {
  console.error('Request Error:', e.message);
});

req.write(data);
req.end();
