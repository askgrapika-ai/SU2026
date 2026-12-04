const https = require('https');

const apiKey = 'ls3Plr31aGMYbONqFYxTaRLuCVrToxHgtAb0SODZ2urz3zltaZ1udfHdO7vXFuz024limQbBXmGiJ0to';

[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].forEach(id => {
  const url = `https://www.fast2sms.com/dev/whatsapp?message_id=${id}&numbers=8976668495&variables_values=Test|Test|Test|Test`;
  https.get(url, { headers: { authorization: apiKey } }, (res) => {
    let body = '';
    res.on('data', c => body += c);
    res.on('end', () => {
      console.log(`message_id=${id} -> Status: ${res.statusCode} -> ${body}`);
    });
  });
});
