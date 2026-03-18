const {parentPort, threadId, isMainThread} = require('worker_threads');
const crypto = require('crypto');
const util = require('util');

//console logs to show that the worker thread is running and to identify it
console.log('[worker started]', {isMainThread, threadId});

const scrypt = util.promisify(crypto.scrypt);
const randomBytes = util.promisify(crypto.randomBytes);

async function hashPassword(password) {
    const salt = (await randomBytes(16)).toString('hex');
    const derivedKey = (await scrypt(password, salt, 64)).toString('hex');

    return `${salt}:${derivedKey}`;
}

async function verifyPassword(password, storedHash) {
    if (!storedHash) {
        return false;
    }

    const [salt, key] = storedHash.split(':');
    if (!salt || !key) {
        return false;
    }

    const derivedKey = (await scrypt(password, salt, 64)).toString('hex');
    return key === derivedKey;
}

parentPort.on('message', async (message) => {
    //console log to show the received message and the thread ID
    console.log('[worker message]', {threadId, message});

    try {
        if (message.type === 'hash') {
            const result = await hashPassword(message.password);
            parentPort.postMessage({id: message.id, result});
        } else if (message.type === 'verify') {
            const result = await verifyPassword(message.password, message.storedHash);
            parentPort.postMessage({id: message.id, result});
        } else {
            parentPort.postMessage({id: message.id, error: 'Unknown message type'});
        }
    } catch (error) {
        parentPort.postMessage({id: message.id, error: error.message});
    }
});

