const https = require('https');

const apiKey = 'ls3Plr31aGMYbONqFYxTaRLuCVrToxHgtAb0SODZ2urz3zltaZ1udfHdO7vXFuz024limQbBXmGiJ0to';

const urls = [
  'https://www.fast2sms.com/dev/whatsapp/templates',
  'https://www.fast2sms.com/dev/whatsapp/v26.0/message_templates',
  'https://www.fast2sms.com/dev/whatsapp?list=1',
  'https://www.fast2sms.com/dev/whatsapp/api_excel',
];

urls.forEach(url => {
  const req = https.get(url, { headers: { authorization: apiKey, accept: 'application/json' } }, (res) => {
    let body = '';
    res.on('data', c => body += c);
    res.on('end', () => {
      console.log(`URL: ${url} -> Status: ${res.statusCode} -> Body: ${body.slice(0, 150)}`);
    });
  });
  req.on('error', e => console.error(url, e.message));
});
