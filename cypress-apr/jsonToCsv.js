const fs = require('fs');

const firms = require('./cypress/fixtures/scrapedData.json');
const csvFile = 'scrapedData.csv';

if (!Array.isArray(firms) || firms.length === 0) {
  console.log('Nema podataka za eksport.');
  process.exit(1);
}

const headers = Object.keys(firms[0]);
const rows = firms.map(firm =>
  headers.map(h => `"${(firm[h] || '').replace(/"/g, '""')}"`).join(',')
);

const csv = headers.join(',') + '\n' + rows.join('\n');

fs.writeFileSync(csvFile, csv, 'utf8');
console.log('CSV fajl je kreiran:', csvFile);