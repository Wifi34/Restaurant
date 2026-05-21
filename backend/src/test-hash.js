import bcrypt from 'bcryptjs';

const mockHash = '$2a$10$wK1mB5qJ7a89qTq7Tq7Tq.rU8yTz6V3h4eR/h/nU0lD8Xo0P2C3N2';
const password = 'password123';

const run = async () => {
  try {
    const isMatch = await bcrypt.compare(password, mockHash);
    console.log(`\n===================================`);
    console.log(`Password: "${password}"`);
    console.log(`Hash: "${mockHash}"`);
    console.log(`Is Match: ${isMatch ? '✅ MATCHES' : '❌ DOES NOT MATCH'}`);
    
    // Generate a valid hash for 'password123'
    const salt = await bcrypt.genSalt(10);
    const validHash = await bcrypt.hash(password, salt);
    console.log(`Valid generated hash: "${validHash}"`);
    console.log(`===================================\n`);
  } catch (err) {
    console.error(err);
  }
};

run();
