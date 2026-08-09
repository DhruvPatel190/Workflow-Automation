const { Client } = require('pg');

const client = new Client({
  host: 'localhost',
  port: 5433,
  user: 'platform',
  password: 'platform_password',
  database: 'platform_db',
});

client.connect()
  .then(() => {
    console.log('Connected to PostgreSQL successfully!');
    return client.query('SELECT 1;');
  })
  .then(res => {
    console.log(res.rows);
    client.end();
  })
  .catch(err => {
    console.error('Connection error', err.stack);
    client.end();
  });
