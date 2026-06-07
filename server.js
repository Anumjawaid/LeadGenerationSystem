require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`=================================================`);
  console.log(`🚀 Senior Architect Router System Active!`);
  console.log(`📡 Listening on Local Node Server: http://localhost:${PORT}`);
  console.log(`=================================================`);
});