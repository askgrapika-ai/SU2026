const https = require('https');

const apiKey = 'ls3Plr31aGMYbONqFYxTaRLuCVrToxHgtAb0SODZ2urz3zltaZ1udfHdO7vXFuz024limQbBXmGiJ0to';
const phone = '8976668495';
const varValues = 'A V K Kowtilya|1st Prize|Bhagavad Gita|Sub Juniors';

// Test endpoint 1
const url1 = `https://www.fast2sms.com/dev/whatsapp?numbers=${phone}&variables_values=${encodeURIComponent(varValues)}`;

console.log('Testing Fast2SMS WhatsApp API endpoint...');
https.get(url1, { headers: { authorization: apiKey } }, (res) => {
  let body = '';
  res.on('data', c => body += c);
  res.on('end', () => {
    console.log('Response Status:', res.statusCode);
    console.log('Response Body:', body);
  });
}).on('error', (e) => {
  console.error('Error:', e.message);
});
