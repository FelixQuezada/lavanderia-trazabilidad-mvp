/**
 * Script para generar hash de contraseña con bcryptjs
 * Uso: node BD/generar_password_hash.js [password]
 * 
 * Si no se proporciona password, usa 'password123' por defecto
 */

const bcrypt = require('bcryptjs');

const password = process.argv[2] || 'password123';

bcrypt.hash(password, 10)
    .then(hash => {
        console.log('\n========================================');
        console.log('HASH GENERADO PARA PASSWORD:');
        console.log('========================================');
        console.log(`Password: ${password}`);
        console.log(`Hash: ${hash}`);
        console.log('\nUsa este hash en el INSERT de usuarios:');
        console.log(`'${hash}'`);
        console.log('========================================\n');
    })
    .catch(err => {
        console.error('Error al generar hash:', err);
        process.exit(1);
    });

